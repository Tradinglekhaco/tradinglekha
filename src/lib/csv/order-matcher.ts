/**
 * FIFO Order Execution Matcher for Tradebooks & Execution Logs
 * 
 * Accurately pairs individual BUY and SELL order fills into complete round-trip trades.
 * Essential for Zerodha Tradebook, Upstox Intraday, Webull Orders, Binance Spot, Coinbase,
 * and all Indian stock / F&O brokers (Fyers, 5paisa, Paytm Money, Kotak Neo, Shoonya, etc.).
 * 
 * Formula:
 * - LONG: Realized P&L = (Sell Price - Buy Price) * Quantity - Fees
 * - SHORT: Realized P&L = (Buy Price - Sell Price) * Quantity - Fees
 */

import { ParsedCsvTrade } from "@/components/log-trade-modal";
import { normalizeTimeframe, deriveTimeframeFromTiming } from "@/lib/timeframe";
import { resolveFuturesMultiplier } from "@/lib/trade-math";

export interface RawExecutionFill {
  rowNumber: number;
  symbol: string;
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  timestamp: string; // Valid ISO string
  orderId?: string | null;
  tradeId?: string | null;
  fees?: number;
  reportedGrossPnl?: number | null;
  reportedNetPnl?: number | null;
  sideUnknown?: boolean;
  brokerName?: string | null;
  assetClass?: string;
  currency?: "USD" | "INR";
  accountTag?: string | null;
  timeframe?: string;
  segment?: string | null;
}

/**
 * Checks whether the CSV is an order execution log (individual buy/sell fills)
 * vs an already closed positions report (e.g. MT4/MT5, Prop firm closed trades, eToro, OKX, Sierra Chart).
 */
export function isExecutionLogCsv(
  colMap: {
    entryPrice: number;
    exitPrice: number;
    exitTime?: number;
    stake?: number;
    profitOrPnl: number;
    netPnl: number;
    side: number;
    size: number;
  },
  detectedBroker?: string
): boolean {
  // If the file already provides distinct exit price or exit time columns, it's already a closed trade export
  if (colMap.exitPrice !== -1 || (colMap.exitTime !== undefined && colMap.exitTime !== -1)) {
    return false;
  }

  // CoinSwitch / BitMEX WalletHistory style single-row P&L summaries have no execution fills to pair
  if (detectedBroker && (detectedBroker.includes("CoinSwitch") || detectedBroker.includes("BitMEX"))) {
    return false;
  }

  const hasSide = colMap.side !== -1;
  const hasPrice = colMap.entryPrice !== -1 || (colMap.stake !== undefined && colMap.stake !== -1 && hasSide);
  const hasSize = colMap.size !== -1;

  // Execution logs with realized P&L column on closing rows (e.g. Binance Futures, MEXC, Bitget, IBKR, Oanda, Deribit)
  // have entryPrice + size, and NO exitPrice / exitTime.
  if (hasPrice && hasSize && (hasSide || detectedBroker?.includes("Interactive Brokers"))) {
    return true;
  }

  if (colMap.profitOrPnl !== -1 || colMap.netPnl !== -1) {
    return false;
  }

  // Must have order side (buy/sell), price, and size/quantity
  if (hasSide && hasPrice && hasSize && colMap.exitPrice === -1) {
    return true;
  }

  // Explicit known tradebook brokers
  const executionBrokers = [
    "Zerodha",
    "Upstox",
    "Webull",
    "Binance",
    "Coinbase",
    "Angel One",
    "Groww",
    "Fyers",
    "Kotak Neo",
    "Shoonya",
    "5paisa",
    "Alice Blue",
    "Flattrade",
    "Motilal Oswal",
    "ICICI Direct",
    "HDFC Securities",
    "Axis Direct",
    "SBI Securities",
    "Sharekhan",
    "IIFL Securities",
    "Edelweiss",
    "Geojit",
    "Anand Rathi",
    "Nuvama",
    "Indian Exchange Broker",
  ];

  if (detectedBroker && executionBrokers.some((b) => detectedBroker.includes(b)) && colMap.exitPrice === -1) {
    return true;
  }

  return false;
}

interface OpenInventoryItem {
  side: "BUY" | "SELL";
  remainingQty: number;
  price: number;
  timestamp: string;
  orderId?: string | null;
  tradeId?: string | null;
  fees: number;
  rowNumber: number;
  brokerName?: string | null;
  assetClass?: string;
  currency?: "USD" | "INR";
  accountTag?: string | null;
  timeframe?: string;
}

/**
 * Matches raw execution fills into closed trades using First-In-First-Out (FIFO) accounting.
 */
export function matchOrderExecutions(fills: RawExecutionFill[]): ParsedCsvTrade[] {
  if (fills.length === 0) return [];

  // Group fills by account + broker + currency + instrument symbol so separate accounts never cross-match
  const symbolGroups = new Map<string, RawExecutionFill[]>();
  for (const fill of fills) {
    const sym = fill.symbol.toUpperCase().trim();
    const acct = (fill.accountTag || "").trim();
    const ccy = (fill.currency || "").trim();
    const brk = (fill.brokerName || "").trim();
    const key = `${acct}|${brk}|${ccy}|${sym}`;
    if (!symbolGroups.has(key)) {
      symbolGroups.set(key, []);
    }
    symbolGroups.get(key)!.push(fill);
  }

  const resultTrades: ParsedCsvTrade[] = [];
  let tradeIndex = 1;

  // Process each isolated inventory group independently
  for (const [, groupFills] of symbolGroups.entries()) {
    const symbol = groupFills[0].symbol.toUpperCase().trim();
    // Sort chronologically by timestamp, then by original row order
    const sorted = [...groupFills].sort((a, b) => {
      const tA = new Date(a.timestamp || 0).getTime();
      const tB = new Date(b.timestamp || 0).getTime();
      if (tA !== tB) return tA - tB;
      return a.rowNumber - b.rowNumber;
    });

    // Infer side for brokers without a Side column and unsigned Quantity (e.g. IBKR Activity Statement)
    // by checking price direction vs reported Realized P/L between consecutive open (pnl=0) and close (pnl!=0) fills.
    if (sorted.some((f) => f.sideUnknown)) {
      let pendingOpen: RawExecutionFill | null = null;
      for (const f of sorted) {
        if (!f.sideUnknown) continue;
        const rpnl = f.reportedGrossPnl ?? f.reportedNetPnl ?? 0;
        if (!pendingOpen && rpnl === 0) {
          pendingOpen = f;
        } else if (pendingOpen && rpnl !== 0) {
          const priceDiff = f.price - pendingOpen.price;
          const isLongTrade = priceDiff * rpnl >= 0;
          pendingOpen.side = isLongTrade ? "BUY" : "SELL";
          f.side = isLongTrade ? "SELL" : "BUY";
          pendingOpen = null;
        }
      }
    }

    const openQueue: OpenInventoryItem[] = [];

    for (const fill of sorted) {
      if (fill.quantity <= 0 || fill.price <= 0) continue;

      let fillRemaining = fill.quantity;
      let fillRemainingFees = fill.fees || 0;
      let reportedGrossRemaining = fill.reportedGrossPnl ?? null;
      let reportedNetRemaining = fill.reportedNetPnl ?? null;
      const fillSide = fill.side;

      // If queue is empty or inventory is on the same side, accumulate position
      if (openQueue.length === 0 || openQueue[0].side === fillSide) {
        openQueue.push({
          side: fillSide,
          remainingQty: fillRemaining,
          price: fill.price,
          timestamp: fill.timestamp,
          orderId: fill.orderId,
          tradeId: fill.tradeId,
          fees: fillRemainingFees,
          rowNumber: fill.rowNumber,
          brokerName: fill.brokerName,
          assetClass: fill.assetClass,
          currency: fill.currency,
          accountTag: fill.accountTag,
          timeframe: fill.timeframe,
        });
        continue;
      }

      // Opposite side: match against FIFO inventory queue
      while (fillRemaining > 0 && openQueue.length > 0) {
        const head = openQueue[0];
        const matchQty = Math.min(head.remainingQty, fillRemaining);

        const isLong = head.side === "BUY";
        const entryPrice = head.price;
        const exitPrice = fill.price;
        const entryTime = head.timestamp;
        const exitTime = fill.timestamp;

        // Apply contract multiplier for CME/US futures (e.g. ESZ6=50, ES=50, MES=5, NQ=20, MNQ=2, GC=100, MGC=10, CL=1000, MCL=100)
        const futuresMult = resolveFuturesMultiplier(symbol, {
          assetClass: fill.assetClass || head.assetClass,
          brokerName: fill.brokerName || head.brokerName,
          price: entryPrice,
        });
        const mult = futuresMult ?? 1;

        // Formula: LONG = (Sell - Buy) * Qty * Mult, SHORT = (Buy - Sell) * Qty * Mult
        const calcGrossPnl = isLong
          ? Number(((exitPrice - entryPrice) * matchQty * mult).toFixed(2))
          : Number(((entryPrice - exitPrice) * matchQty * mult).toFixed(2));

        // Allocate reported P&L and fees proportionally over remaining quantity (never overcharge on partial closes)
        const fillShareRatio = fillRemaining > 0 ? matchQty / fillRemaining : 0;
        const headFeeRatio = head.remainingQty > 0 ? matchQty / head.remainingQty : 0;

        let reportedGross: number | null = null;
        if (reportedGrossRemaining != null && reportedGrossRemaining !== 0) {
          const share = reportedGrossRemaining * fillShareRatio;
          reportedGross = Number(share.toFixed(2));
          reportedGrossRemaining -= share;
        }
        const grossPnl = reportedGross !== null ? reportedGross : calcGrossPnl;

        const headFeeShare = head.fees * headFeeRatio;
        const fillFeeShare = fillRemainingFees * fillShareRatio;
        let matchFees = Number((headFeeShare + fillFeeShare).toFixed(2));
        let netPnl = Number((grossPnl - matchFees).toFixed(2));

        if (reportedNetRemaining != null && reportedNetRemaining !== 0) {
          const netShare = reportedNetRemaining * fillShareRatio;
          reportedNetRemaining -= netShare;
          // If broker already gives an explicit Net P&L (e.g. Bitget NetProfits or Deribit Cash Flow), use it directly
          netPnl = Number(netShare.toFixed(2));
          if (matchFees === 0 && grossPnl > netPnl) {
            matchFees = Number((grossPnl - netPnl).toFixed(2));
          }
        }

        const combinedId = (head.tradeId || head.orderId) && (fill.tradeId || fill.orderId)
          ? `${head.tradeId || head.orderId}-${fill.tradeId || fill.orderId}`
          : fill.tradeId || fill.orderId || head.tradeId || head.orderId || null;

        resultTrades.push({
          id: `fifo-trade-${head.rowNumber}-${fill.rowNumber}-${tradeIndex++}`,
          rowNumber: head.rowNumber,
          symbol,
          side: isLong ? "LONG" : "SHORT",
          size: matchQty,
          multiplier: mult,
          entryPrice,
          exitPrice,
          entryTime,
          exitTime,
          fees: matchFees,
          commission: matchFees,
          grossPnl,
          realizedPnl: netPnl,
          brokerTradeId: combinedId,
          brokerName: fill.brokerName || head.brokerName || "Broker Execution Log",
          currency: futuresMult ? "USD" : (fill.currency || head.currency || "INR"),
          assetClass: futuresMult
            ? "Futures"
            : fill.assetClass && fill.assetClass !== "Indian Equities"
            ? fill.assetClass
            : head.assetClass && head.assetClass !== "Indian Equities"
            ? head.assetClass
            : (fill.currency || head.currency) === "INR"
            ? "Indian Equities"
            : "Stocks",
          accountTag: fill.accountTag || head.accountTag || null,
          stopLoss: null,
          target: null,
          riskAmount: Number((entryPrice * matchQty * mult).toFixed(2)),
          riskReward: null,
          timeframe:
            normalizeTimeframe(fill.timeframe) ||
            normalizeTimeframe(head.timeframe) ||
            deriveTimeframeFromTiming(entryTime, exitTime) ||
            "",
          selected: true,
        });

        head.remainingQty -= matchQty;
        head.fees = Math.max(0, head.fees - headFeeShare);
        fillRemaining -= matchQty;
        fillRemainingFees = Math.max(0, fillRemainingFees - fillFeeShare);

        if (head.remainingQty <= 0.000001) {
          openQueue.shift();
        }
      }

      // If the closing order was larger than open inventory (position reversed)
      if (fillRemaining > 0.000001) {
        openQueue.push({
          side: fillSide,
          remainingQty: fillRemaining,
          price: fill.price,
          timestamp: fill.timestamp,
          orderId: fill.orderId,
          tradeId: fill.tradeId,
          fees: fillRemainingFees,
          rowNumber: fill.rowNumber,
          brokerName: fill.brokerName,
          assetClass: fill.assetClass,
          currency: fill.currency,
          accountTag: fill.accountTag,
          timeframe: fill.timeframe,
        });
      }
    }

    // Remaining open inventory at end of file (overnight/swing open positions)
    for (const openItem of openQueue) {
      if (openItem.remainingQty <= 0.000001) continue;
      const isLong = openItem.side === "BUY";
      resultTrades.push({
        id: `fifo-open-${openItem.rowNumber}-${tradeIndex++}`,
        rowNumber: openItem.rowNumber,
        symbol,
        side: isLong ? "LONG" : "SHORT",
        size: openItem.remainingQty,
        entryPrice: openItem.price,
        exitPrice: null,
        entryTime: openItem.timestamp,
        exitTime: "",
        fees: openItem.fees,
        commission: openItem.fees,
        grossPnl: null,
        realizedPnl: null,
        brokerTradeId: openItem.tradeId || openItem.orderId || null,
        brokerName: openItem.brokerName || "Broker Execution Log",
        currency: openItem.currency || "INR",
        assetClass: openItem.assetClass || "Indian Equities",
        accountTag: openItem.accountTag || null,
        stopLoss: null,
        target: null,
        riskAmount: Number((openItem.price * openItem.remainingQty).toFixed(2)),
        riskReward: null,
        timeframe: normalizeTimeframe(openItem.timeframe) || "",
        selected: true,
      });
    }
  }

  // Final sort by entry time
  return resultTrades.sort((a, b) => {
    const tA = new Date(a.entryTime || 0).getTime();
    const tB = new Date(b.entryTime || 0).getTime();
    return tA - tB;
  });
}
