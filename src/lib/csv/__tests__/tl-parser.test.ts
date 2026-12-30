import assert from "node:assert/strict";
import {
  decodeBuffer,
  detectDelim,
  parseCSV,
  num,
  add,
  sub,
  mul,
  within,
  TOL,
  fmtD,
  detectOrder,
  parseDT,
  parseTlBuffer,
  isExactDecimal,
  isBadNum,
} from "../tl-parser";
import { deriveTimeframeFromTiming } from "../../timeframe";
import { classifyCsvHeaders } from "../header-intelligence";
import { isExecutionLogCsv, matchOrderExecutions } from "../order-matcher";
import { safeParseDateToIso } from "../../utils";
import {
  normalizeMarketType,
  computeRiskAmount,
  computePlannedReward,
  computePlannedRr,
  computeRealizedR,
  computeAutoTradeGrade,
} from "../../trade-math";

function run() {
  // 1. Exact BigInt decimal parsing & arithmetic (no float drift)
  const a = num("0.1");
  const b = num("0.2");
  assert(isExactDecimal(a) && isExactDecimal(b));
  assert.equal(add(a, b).s, "0.3");

  // European decimal comma & thousands dot
  const eu = num("1.234,56");
  assert(isExactDecimal(eu));
  assert.equal(eu.s, "1234.56");
  assert.equal(eu.v, 1234.56);

  // Parentheses negative, trailing minus, Unicode minus, currency & percentage
  const negParen = num("(1,250.50)");
  assert(isExactDecimal(negParen));
  assert.equal(negParen.s, "-1250.50");

  const trailingMinus = num("₹450.25-");
  assert(isExactDecimal(trailingMinus));
  assert.equal(trailingMinus.s, "-450.25");

  const pct = num("85%");
  assert(isExactDecimal(pct));
  assert.equal(pct.s, "0.85");

  const bad = num("not-a-number");
  assert(isBadNum(bad));

  assert.equal(fmtD(eu, "INR"), "1,234.56");
  assert.equal(fmtD(num("123456.78") as any, "INR"), "1,23,456.78");

  // 2. Buffer decoding (UTF-8 BOM & UTF-16LE BOM)
  const utf8Bom = new Uint8Array([0xef, 0xbb, 0xbf, ...Buffer.from("symbol,side\nNIFTY,BUY", "utf8")]);
  assert.equal(decodeBuffer(utf8Bom), "symbol,side\nNIFTY,BUY");

  const utf16Body = Buffer.from("symbol,side\nXAUUSD,SELL", "utf16le");
  const utf16Le = new Uint8Array(2 + utf16Body.length);
  utf16Le[0] = 0xff;
  utf16Le[1] = 0xfe;
  utf16Le.set(utf16Body, 2);
  assert.equal(decodeBuffer(utf16Le), "symbol,side\nXAUUSD,SELL");

  // 3. Delimiter detection & multi-line quoted RFC-4180 CSV
  const semiCsv = 'Symbol;Side;Open Time;Qty;Net PnL\n"EURUSD";"BUY";"25/04/2026 09:30:00";1,50;"1.234,56"\n"GBPUSD\nM15";"SELL";"26/04/2026 10:00:00";1,00;"-200,00"';
  assert.equal(detectDelim(semiCsv), ";");
  const parsedRows = parseCSV(semiCsv, ";");
  assert.equal(parsedRows.length, 3);
  assert.equal(parsedRows[2][0], "GBPUSD\nM15");

  // 4. Whole-file DMY vs MDY detection & wall-clock date preservation
  const dmyOrder = detectOrder(["25/04/2026", "04/05/2026"]);
  assert.equal(dmyOrder.order, "dmy");
  const mdyOrder = detectOrder(["04/25/2026", "04/05/2026"]);
  assert.equal(mdyOrder.order, "mdy");
  const ambigOrder = detectOrder(["04/05/2026", "06/07/2026"]);
  assert.equal(ambigOrder.order, null);

  const dtMdy = parseDT("04/25/2026 02:15:30 PM", "mdy");
  assert.equal(dtMdy.ok, true);
  assert.equal(dtMdy.s, "2026-04-25 14:15:30");

  // Excel serial date (45000 = 2023-03-15)
  const dtExcel = parseDT("45000", "dmy");
  assert.equal(dtExcel.ok, true);
  assert.equal(dtExcel.s?.slice(0, 10), "2023-03-15");

  // 5. Full parseTlBuffer with financial cross-checks & warnings
  const brokerCsv = [
    "Account Statement - MetaTrader",
    "Generated 2026-04-25",
    "Ticket,Symbol,Type,Open Time,Close Time,Volume,Open Price,Close Price,Commission,Profit,Currency",
    '="1001",XAUUSD,Buy,25/04/2026 09:30:00,25/04/2026 10:15:00,1,2300.50,2310.50,5.00,1000.00,USD',
    '="1002",EURUSD,Sell,26/04/2026 11:00:00,26/04/2026 11:30:00,1,1.1000,1.1020,2.00,-200.00,USD',
    "Total,,,,,,,,,,800.00",
  ].join("\n");

  const res = parseTlBuffer("exness_trades.csv", brokerCsv);
  assert.equal(res.headerRow, 3);
  assert.equal(res.rows.length, 2);
  assert.equal(res.skipped.length, 1); // Total row skipped
  assert.equal(res.rows[0].id, "1001");
  assert.equal(res.rows[0].entry, "2026-04-25 09:30:00");
  assert.equal(res.rows[0].gross_pnl?.s, "1000.00");
  assert.equal(res.rows[0].net_pnl?.s, "995.00"); // derived exact 1000.00 - 5.00
  assert.equal(res.rows[0].result, "WIN");
  assert.equal(res.rows[1].result, "LOSS");
  assert(within(sub(res.rows[0].gross_pnl!, res.rows[0].fees!), res.rows[0].net_pnl!, TOL));
  assert(mul(res.rows[0].quantity!, res.rows[0].entry_price!).s === "2300.50");

  // 6. Exact individual timeframe derivation down to the second
  assert.equal(deriveTimeframeFromTiming("2026-10-01T09:00:00Z", "2026-10-01T09:00:45Z"), "45s");
  assert.equal(deriveTimeframeFromTiming("2026-10-01T09:00:00Z", "2026-10-01T09:04:12Z"), "4m 12s");
  assert.equal(deriveTimeframeFromTiming("2026-10-01T09:00:00Z", "2026-10-01T10:25:10Z"), "1h 25m 10s");

  // 7. MT5 HTML table statement with duplicate Time & Price columns + Position ID
  const mt5Html = `<!doctype html><html><body><table>
    <tr><td>Account:</td><td>70123456 (USD, Exness-MT5Real, real, Hedge)</td></tr>
    <tr><td>Positions</td></tr>
    <tr><th>Time</th><th>Position</th><th>Symbol</th><th>Type</th><th></th><th>Volume</th><th>Price</th><th>S / L</th><th>T / P</th><th>Time</th><th>Price</th><th>Commission</th><th>Swap</th><th>Profit</th></tr>
    <tr><td>2026.10.01 09:52:00</td><td>63900633</td><td>EURUSD</td><td>sell</td><td></td><td>0.01</td><td>1.08980</td><td>1.09414</td><td>1.08329</td><td>2026.10.01 11:05:00</td><td>1.08894</td><td>-0.06</td><td>0.00</td><td>0.86</td></tr>
    <tr><td></td><td>-0.06</td><td>0.00</td><td>0.86</td></tr>
    <tr><td>Results</td></tr>
  </table></body></html>`;
  const mt5Res = parseTlBuffer("MT5_Report.html", mt5Html);
  assert.equal(mt5Res.blocked, false);
  assert.equal(mt5Res.rows.length, 1);
  assert.equal(mt5Res.rows[0].id, "63900633");
  assert.equal(mt5Res.rows[0].side, "SELL");
  assert.equal(mt5Res.rows[0].entry_price?.s, "1.08980");
  assert.equal(mt5Res.rows[0].exit_price?.s, "1.08894");
  assert.equal(mt5Res.rows[0].entry, "2026-10-01 09:52:00");
  assert.equal(mt5Res.rows[0].exit, "2026-10-01 11:05:00");
  assert.equal(mt5Res.rows[0].currency, "USD");

  // 7b. MT5 HTML report with Positions + Orders + Deals sections (must extract ONLY Positions)
  const mt5MultiTableHtml = `<!doctype html><html><body><table>
    <tr><td>Account:</td><td>70123456 (USD, Exness-MT5Real, real, Hedge)</td></tr>
    <tr><td>Positions</td></tr>
    <tr><th>Time</th><th>Position</th><th>Symbol</th><th>Type</th><th>Volume</th><th>Price</th><th>S / L</th><th>T / P</th><th>Time</th><th>Price</th><th>Commission</th><th>Swap</th><th>Profit</th></tr>
    <tr><td>2026.10.01 09:52:00</td><td>63900633</td><td>EURUSD</td><td>sell</td><td>0.01</td><td>1.08980</td><td>1.09414</td><td>1.08329</td><td>2026.10.01 11:05:00</td><td>1.08894</td><td>-0.06</td><td>0.00</td><td>0.86</td></tr>
    <tr><td>Orders</td></tr>
    <tr><th>Open Time</th><th>Order</th><th>Symbol</th><th>Type</th><th>Volume</th><th>Price</th><th>S / L</th><th>T / P</th><th>Time</th><th>State</th><th>Comment</th></tr>
    <tr><td>2026.10.01 09:52:00</td><td>90001</td><td>EURUSD</td><td>sell</td><td>0.01 / 0.01</td><td>market</td><td>1.09414</td><td>1.08329</td><td>2026.10.01 09:52:00</td><td>filled</td><td></td></tr>
    <tr><td>2026.10.01 11:05:00</td><td>90002</td><td>EURUSD</td><td>buy</td><td>0.01 / 0.01</td><td>market</td><td></td><td></td><td>2026.10.01 11:05:00</td><td>filled</td><td></td></tr>
    <tr><td>Deals</td></tr>
    <tr><th>Time</th><th>Deal</th><th>Symbol</th><th>Type</th><th>Direction</th><th>Volume</th><th>Price</th><th>Order</th><th>Commission</th><th>Fee</th><th>Swap</th><th>Profit</th><th>Balance</th><th>Comment</th></tr>
    <tr><td>2026.10.01 09:52:00</td><td>50001</td><td>EURUSD</td><td>sell</td><td>in</td><td>0.01</td><td>1.08980</td><td>90001</td><td>-0.03</td><td>0.00</td><td>0.00</td><td>0.00</td><td>1000.00</td><td></td></tr>
    <tr><td>2026.10.01 11:05:00</td><td>50002</td><td>EURUSD</td><td>buy</td><td>out</td><td>0.01</td><td>1.08894</td><td>90002</td><td>-0.03</td><td>0.00</td><td>0.00</td><td>0.86</td><td>1000.80</td><td></td></tr>
    <tr><td>Results</td></tr>
  </table></body></html>`;
  const mt5MultiRes = parseTlBuffer("MT5_Full_Report.html", mt5MultiTableHtml);
  assert.equal(mt5MultiRes.blocked, false);
  assert.equal(mt5MultiRes.rows.length, 1);
  assert.equal(mt5MultiRes.rows[0].id, "63900633");
  assert.equal(mt5MultiRes.rows[0].symbol, "EURUSD");
  assert.equal(mt5MultiRes.rows[0].side, "SELL");

  // 8. 18-column multi-broker CSV schema disambiguation (symbol vs market, entry_datetime, exit_datetime, multiplier, payout_rate, broker)
  const multiHeaders = [
    "trade_id", "market", "symbol", "side", "entry_datetime", "exit_datetime",
    "entry_price", "exit_price", "quantity", "multiplier", "fees", "gross_pnl",
    "net_pnl", "currency", "result", "stake", "payout_rate", "broker",
  ];
  const sampleMultiRows = [
    [
      "ZER-0001", "Options", "NIFTY 2026-12-29 26000 CE", "BUY",
      "2026-11-16 09:25:00", "2026-11-16 10:15:00", "150.00", "195.00",
      "2", "65", "65.00", "5850.00", "5785.00", "INR", "WIN", "", "", "Zerodha",
    ],
  ];
  const classified = classifyCsvHeaders(multiHeaders, sampleMultiRows);
  assert.equal(classified.colMap.brokerTradeId, 0);
  assert.equal(classified.colMap.assetClass, 1); // market -> assetClass
  assert.equal(classified.colMap.symbol, 2); // symbol -> symbol (NEVER market!)
  assert.equal(classified.colMap.side, 3);
  assert.equal(classified.colMap.entryTime, 4); // entry_datetime
  assert.equal(classified.colMap.exitTime, 5); // exit_datetime
  assert.equal(classified.colMap.entryPrice, 6);
  assert.equal(classified.colMap.exitPrice, 7);
  assert.equal(classified.colMap.size, 8);
  assert.equal(classified.colMap.multiplier, 9);
  assert.equal(classified.colMap.fees, 10);
  assert.equal(classified.colMap.profitOrPnl, 11);
  assert.equal(classified.colMap.netPnl, 12);
  assert.equal(classified.colMap.currency, 13);
  assert.equal(classified.colMap.result, 14);
  assert.equal(classified.colMap.stake, 15);
  assert.equal(classified.colMap.payoutRate, 16);
  assert.equal(classified.colMap.broker, 17);

  // 9. Timezone-safe ISO round-trip (zero double-timezone shift)
  const firstIso = safeParseDateToIso("2026-11-16 09:25:00");
  const secondIso = safeParseDateToIso(firstIso);
  assert.equal(secondIso, firstIso);
  const roundTripDate = new Date(secondIso);
  assert.equal(roundTripDate.getFullYear(), 2026);
  assert.equal(roundTripDate.getMonth(), 10); // November (0-indexed)
  assert.equal(roundTripDate.getDate(), 16);
  assert.equal(roundTripDate.getHours(), 9);
  assert.equal(roundTripDate.getMinutes(), 25);
  assert.equal(roundTripDate.getSeconds(), 0);

  // 10. Multiplier-aware Planned R & Automatic Trade Grade Engine
  const fxRisk = computeRiskAmount({
    side: "LONG",
    entryPrice: 1.085,
    stopLoss: 1.082,
    size: 0.1,
    multiplier: 100000,
  });
  const fxReward = computePlannedReward({
    side: "LONG",
    entryPrice: 1.085,
    target: 1.0925,
    size: 0.1,
    multiplier: 100000,
  });
  assert.equal(fxRisk, 30);
  assert.equal(fxReward, 75);
  assert.equal(computePlannedRr(fxRisk, fxReward), 2.5);
  assert.equal(computeRealizedR(66, fxRisk), 2.2);

  // A+: 2.2R winner following plan
  assert.equal(
    computeAutoTradeGrade({
      realizedPnl: 66,
      riskAmount: 30,
      plannedRr: 2.5,
      realizedR: 2.2,
      followedPlan: true,
      marketType: normalizeMarketType("Forex (FX)"),
    }),
    "A+"
  );
  // B: Disciplined -1R stop-out following plan with 1:2.5 setup
  assert.equal(
    computeAutoTradeGrade({
      realizedPnl: -30,
      riskAmount: 30,
      plannedRr: 2.5,
      realizedR: -1.0,
      followedPlan: true,
      marketType: "Forex",
    }),
    "B"
  );
  // C: Lucky +2R winner that broke the trading plan
  assert.equal(
    computeAutoTradeGrade({
      realizedPnl: 60,
      riskAmount: 30,
      plannedRr: 2.0,
      realizedR: 2.0,
      followedPlan: false,
      marketType: "Forex",
    }),
    "C"
  );
  // F: Revenge/FOMO rule-breaking loss
  assert.equal(
    computeAutoTradeGrade({
      realizedPnl: -60,
      riskAmount: 30,
      realizedR: -2.0,
      followedPlan: false,
      emotion: "Angry/Revenge",
      marketType: "Forex",
    }),
    "F"
  );

  // 8. Zerodha Tradebook execution-log detection & FIFO matching (batched sells)
  const zerodhaHeaders = [
    "symbol",
    "isin",
    "trade_date",
    "exchange",
    "segment",
    "series",
    "trade_type",
    "auction",
    "quantity",
    "price",
    "trade_id",
    "order_id",
    "order_execution_time",
  ];
  const zerodhaSample = [
    ["RELIANCE", "INE002A01018", "2026-11-23", "NSE", "EQ", "EQ", "buy", "false", "10", "1300", "1001", "2001", "2026-11-23T09:30:00"],
    ["RELIANCE", "INE002A01018", "2026-11-23", "NSE", "EQ", "EQ", "sell", "false", "4", "1320", "1002", "2002", "2026-11-23T10:15:00"],
    ["RELIANCE", "INE002A01018", "2026-11-23", "NSE", "EQ", "EQ", "sell", "false", "6", "1330", "1003", "2003", "2026-11-23T11:00:00"],
  ];
  const zMap = classifyCsvHeaders(zerodhaHeaders, zerodhaSample).colMap;
  assert.equal(isExecutionLogCsv(zMap, "Zerodha"), true);
  const matchedZerodha = matchOrderExecutions([
    { rowNumber: 1, symbol: "RELIANCE", side: "BUY", quantity: 10, price: 1300, timestamp: "2026-11-23T09:30:00.000Z", orderId: "2001", tradeId: "1001", brokerName: "Zerodha" },
    { rowNumber: 2, symbol: "RELIANCE", side: "SELL", quantity: 4, price: 1320, timestamp: "2026-11-23T10:15:00.000Z", orderId: "2002", tradeId: "1002", brokerName: "Zerodha" },
    { rowNumber: 3, symbol: "RELIANCE", side: "SELL", quantity: 6, price: 1330, timestamp: "2026-11-23T11:00:00.000Z", orderId: "2003", tradeId: "1003", brokerName: "Zerodha" },
  ]);
  assert.equal(matchedZerodha.length, 2);
  assert.equal(matchedZerodha[0].size, 4);
  assert.equal(matchedZerodha[0].entryPrice, 1300);
  assert.equal(matchedZerodha[0].exitPrice, 1320);
  assert.equal(matchedZerodha[0].realizedPnl, 80);
  assert.equal(matchedZerodha[1].size, 6);
  assert.equal(matchedZerodha[1].exitPrice, 1330);
  assert.equal(matchedZerodha[1].realizedPnl, 180);

  // 9. Quotex CSV header mapping & payout percentage parsing
  const quotexHeaders = ["Info", "Profit", "ID", "Open time", "Open Price", "Close Time", "Close Price", "Type", "Amount", "Income"];
  const quotexSample = [["Silver (OTC)", "88%", "28088da9-811f-4887-a46b-55e831a31e88", "2026-11-23 10:22:50", "41.1686", "2026-11-23 10:26:00", "41.1605", "Up", "500", "0"]];
  const qMap = classifyCsvHeaders(quotexHeaders, quotexSample).colMap;
  assert.notEqual(qMap.stake, -1);
  assert.notEqual(qMap.income, -1);
  assert.notEqual(qMap.profitOrPnl, -1);
  const qPct = num("88%");
  assert(isExactDecimal(qPct));
  assert.equal(Number((qPct.v * 100).toFixed(2)), 88);

  // 10. Generalizable header variants (1,000+ broker pattern coverage) & all 11 market categories
  const variantHeaders = ["scrip_name", "direction", "open_rate", "close_rate", "qty", "trade_pnl", "profit_pct", "order_exec_time"];
  const vMap = classifyCsvHeaders(variantHeaders, [["RELIANCE", "BUY", "1300", "1320", "10", "200", "85%", "2026-11-23 09:30:00"]]).colMap;
  assert.equal(vMap.symbol, 0);
  assert.equal(vMap.side, 1);
  assert.equal(vMap.entryPrice, 2);
  assert.equal(vMap.exitPrice, 3);
  assert.equal(vMap.size, 4);
  assert.equal(vMap.profitOrPnl, 5);
  assert.equal(vMap.payoutRate, 6);

  const expectedMarkets: Array<[string, string]> = [
    ["Stocks / ETFs", "Stocks"],
    ["Forex (FX)", "Forex"],
    ["Gold (XAU)", "Gold"],
    ["Silver (XAG)", "Silver"],
    ["Cryptocurrency", "Crypto"],
    ["Futures", "Futures"],
    ["Options", "Options"],
    ["Commodities", "Commodities"],
    ["Index", "Index"],
    ["Binary Options", "Binary"],
    ["Others / Custom", "Others"],
  ];
  for (const [rawM, normM] of expectedMarkets) {
    assert.equal(normalizeMarketType(rawM), normM);
  }

  // 11. CSV Batch Draft round-trip (JSON serialization preserves all CSV trades & metadata)
  const sampleCsvDraft = {
    id: "draft-csv-test",
    savedAt: Date.now(),
    targetAccount: "primary",
    tradeMode: "NORMAL" as const,
    tradeCurrency: "INR" as const,
    symbol: "RELIANCE",
    timeframe: "15m",
    setup: "",
    notes: "",
    positiveNotes: "",
    negativeNotes: "",
    selectedPositiveTags: [],
    selectedNegativeTags: [],
    activeNoteTab: "POSITIVE" as const,
    entryTime: "2026-11-16T10:37",
    exitTime: "2026-11-16T11:31",
    fees: "18.6",
    emotion: "Disciplined",
    grade: "A",
    followedPlan: true,
    multiplier: "1",
    expiryDuration: "",
    side: "LONG" as const,
    entryPrice: "1448.9",
    exitPrice: "1453.55",
    size: "20",
    stopLoss: "",
    target: "",
    riskAmount: "",
    plannedReward: "",
    riskReward: "",
    marketType: "Stocks",
    othersPnlMode: "linear" as const,
    manualGrossPnl: "",
    manualNetPnl: "",
    ingestionTab: "CSV" as const,
    csvFileName: "Trading_Lekha_All_55_Broker_CSVs.zip",
    selectedCsvIndex: 1,
    csvTrades: [
      { id: "csv-1", symbol: "RELIANCE", side: "LONG", realizedPnl: 74.4, selected: true },
      { id: "csv-2", symbol: "Silver (OTC)", side: "LONG", realizedPnl: -500, tradeMode: "BINARY", payoutPercent: 88, selected: true },
    ],
  };
  const restoredDraft = JSON.parse(JSON.stringify(sampleCsvDraft));
  assert.equal(restoredDraft.ingestionTab, "CSV");
  assert.equal(restoredDraft.csvFileName, "Trading_Lekha_All_55_Broker_CSVs.zip");
  assert.equal(restoredDraft.csvTrades.length, 2);
  assert.equal(restoredDraft.csvTrades[1].realizedPnl, -500);
  assert.equal(restoredDraft.csvTrades[1].payoutPercent, 88);

  // 12. 43-broker expansion: Binance Futures (Realized Profit on execution log), Bitget, eToro, Sterling headerless, IBKR unsigned, Oanda PL
  const binanceHeaders = ["Date(UTC)", "Pair", "Side", "Price", "Quantity", "Amount", "Fee", "Realized Profit"];
  const binanceSample = [
    ["2026-11-02 03:19:53", "DOGEUSDT", "Sell", "0.32095", "2000", "641.90", "0.2903", "0.00"],
    ["2026-11-02 03:30:53", "DOGEUSDT", "Buy", "0.32405", "2000", "648.10", "0.2903", "-6.20"],
  ];
  const binMap = classifyCsvHeaders(binanceHeaders, binanceSample).colMap;
  assert.equal(isExecutionLogCsv(binMap, "Binance"), true);

  const bitgetHeaders = ["Date", "Order ID", "Direction", "Coin", "Futures", "order source", "Transaction type", "Price", "Average Price", "Order amount", "Executed", "Trading volume", "Realized P/L", "NetProfits", "Status"];
  const bitgetMap = classifyCsvHeaders(bitgetHeaders, [["2026-11-04", "883941119", "Long", "BNB", "BNBUSDT", "Web", "Buy", "692.27", "692.27", "2.5", "2.5", "1730.67", "0.00", "0.00", "Filled"]]).colMap;
  assert.equal(bitgetMap.side, 6); // Transaction type (Buy/Sell) beats Direction (Long/Short)
  assert.equal(isExecutionLogCsv(bitgetMap, "Bitget"), true);

  const etoroHeaders = ["Position ID", "Action", "Long / Short", "Amount", "Units / Contracts", "Open Date", "Close Date", "Leverage", "Spread Fees (USD)", "Market Spread (USD)", "Profit(USD)", "FX rate at open (USD)", "FX rate at close (USD)", "Open Rate", "Close Rate"];
  const etoroMap = classifyCsvHeaders(etoroHeaders, [["880123230", "Buy TSLA", "Long", "1677.00", "5", "11/02/2026", "11/02/2026", "10", "1.83", "0.00", "-12.23", "1.00", "1.00", "335.40", "333.32"]]).colMap;
  assert.equal(etoroMap.entryPrice, 13); // Open Rate, NOT FX rate at open
  assert.equal(etoroMap.exitPrice, 14); // Close Rate, NOT FX rate at close
  assert.equal(isExecutionLogCsv(etoroMap, "eToro"), false);

  const sterlingRaw = "11/02/2026,13:12:00,AAPL,25,234.15,Sell\n11/02/2026,13:36:00,AAPL,25,232.58,Buy";
  const sterlingRes = parseTlBuffer("078_Sterling-Trader-Pro_TradeHistory.txt", sterlingRaw);
  assert.equal(sterlingRes.rows.length, 2);
  assert.equal(sterlingRes.rows[0].symbol, "AAPL");
  assert.equal(sterlingRes.rows[0].side, "SELL");

  const ibkrMatched = matchOrderExecutions([
    { rowNumber: 1, symbol: "TSLA", side: "BUY", quantity: 25, price: 342.94, timestamp: "2026-11-16 11:52:41", fees: 0.79, reportedGrossPnl: 0, sideUnknown: true, brokerName: "Interactive Brokers" },
    { rowNumber: 2, symbol: "TSLA", side: "BUY", quantity: 25, price: 345.16, timestamp: "2026-11-16 12:09:41", fees: 0.79, reportedGrossPnl: -55.50, sideUnknown: true, brokerName: "Interactive Brokers" },
  ]);
  assert.equal(ibkrMatched.length, 1);
  assert.equal(ibkrMatched[0].side, "SHORT");
  assert.equal(ibkrMatched[0].grossPnl, -55.5);

  const oandaMatched = matchOrderExecutions([
    { rowNumber: 1, symbol: "GBPUSD", side: "SELL", quantity: 0.1, price: 1.26873, timestamp: "2026-11-09 00:00:00", fees: 0.34, reportedGrossPnl: 0, brokerName: "Oanda" },
    { rowNumber: 2, symbol: "GBPUSD", side: "BUY", quantity: 0.1, price: 1.26334, timestamp: "2026-11-09 00:00:00", fees: 0.34, reportedGrossPnl: 53.21, brokerName: "Oanda" },
  ]);
  assert.equal(oandaMatched.length, 1);
  assert.equal(oandaMatched[0].grossPnl, 53.21);
  assert.equal(oandaMatched[0].realizedPnl, 52.53);

  // 13. Partial-closure fee allocation (two 1-unit entries closed by one 2-unit fill with fee=2 -> total fees MUST be 2, not 3)
  const partialCloseMatched = matchOrderExecutions([
    { rowNumber: 1, symbol: "AAPL", side: "BUY", quantity: 1, price: 100, timestamp: "2026-11-01 10:00:00", fees: 0, accountTag: "A1" },
    { rowNumber: 2, symbol: "AAPL", side: "BUY", quantity: 1, price: 102, timestamp: "2026-11-01 10:05:00", fees: 0, accountTag: "A1" },
    { rowNumber: 3, symbol: "AAPL", side: "SELL", quantity: 2, price: 105, timestamp: "2026-11-01 10:10:00", fees: 2, accountTag: "A1" },
  ]);
  assert.equal(partialCloseMatched.length, 2);
  assert.equal(partialCloseMatched[0].fees! + partialCloseMatched[1].fees!, 2);

  // 14. Account isolation (same symbol on two different accounts never cross-matches)
  const isoMatched = matchOrderExecutions([
    { rowNumber: 1, symbol: "BTCUSDT", side: "BUY", quantity: 1, price: 90000, timestamp: "2026-11-01 10:00:00", accountTag: "ACCT-1" },
    { rowNumber: 2, symbol: "BTCUSDT", side: "SELL", quantity: 1, price: 91000, timestamp: "2026-11-01 10:05:00", accountTag: "ACCT-2" },
  ]);
  assert.equal(isoMatched.length, 2);
  assert.equal(isoMatched[0].exitPrice, null);
  assert.equal(isoMatched[1].exitPrice, null);

  console.log("All TLParser tests passed!");
}

run();
