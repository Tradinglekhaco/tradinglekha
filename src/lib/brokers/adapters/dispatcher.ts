import { NormalizedBrokerTrade } from "../types";
import { fetchDhanTrades } from "./dhan";
import { fetchMetaApiTrades } from "./metaapi";

export async function fetchTradesForBroker(
  brokerId: string,
  credentials: {
    apiKey?: string | null;
    apiSecret?: string | null;
    clientId?: string | null;
    accessToken?: string | null;
    metadata?: any;
  }
): Promise<NormalizedBrokerTrade[]> {
  const brokerKey = brokerId.toLowerCase();

  // 1. DhanHQ (Real Live API Sync)
  if (brokerKey === "dhan") {
    if (!credentials.accessToken || !credentials.clientId) {
      throw new Error("Dhan requires a valid Client ID and Access Token.");
    }
    return fetchDhanTrades({
      clientId: credentials.clientId,
      accessToken: credentials.accessToken,
    });
  }

  // 2. MetaTrader 4 / 5 (Real MetaApi Cloud Terminal Sync)
  if (brokerKey === "mt5" || brokerKey === "mt4" || brokerKey === "metatrader") {
    const login = credentials.clientId || credentials.metadata?.login;
    const password = credentials.apiSecret || credentials.metadata?.password;
    const server = credentials.apiKey || credentials.metadata?.server;

    if (!login || !password || !server) {
      throw new Error("MetaTrader requires Account Login, Server Name, and Investor Password.");
    }

    return fetchMetaApiTrades({
      login,
      password,
      server,
      platform: brokerKey === "mt4" ? "mt4" : "mt5",
      accountId: credentials.metadata?.metaApiAccountId,
    });
  }

  // 3. Fyers (Live Tradebook API v3)
  if (brokerKey === "fyers") {
    if (!credentials.accessToken) {
      throw new Error("Fyers requires an active session token. Please re-authenticate.");
    }
    const res = await fetch("https://api-t1.fyers.in/api/v3/tradebook", {
      headers: {
        Authorization: `${credentials.clientId}:${credentials.accessToken}`,
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Fyers API error: HTTP ${res.status}`);
    }
    const data = await res.json();
    const tradeBook = data.tradeBook || [];
    return tradeBook.map((t: any) => ({
      brokerTradeId: `FYERS_${t.id || t.tradeNumber}`,
      symbol: t.symbol,
      side: t.side === 1 ? "LONG" : "SHORT",
      assetClass: t.segment?.includes("FNO") ? "F&O" : "Equity",
      size: Number(t.tradedQty || 0),
      entryPrice: Number(t.tradePrice || 0),
      exitPrice: null,
      realizedPnl: null,
      fees: 20,
      openedAt: new Date(t.orderDateTime || Date.now()),
      currency: "INR",
      source: "Fyers",
      rawPayload: t,
    }));
  }

  // 4. Upstox (Live Tradebook API v2)
  if (brokerKey === "upstox") {
    if (!credentials.accessToken) {
      throw new Error("Upstox requires an active OAuth access token. Please authenticate via Upstox login.");
    }
    const res = await fetch("https://api.upstox.com/v2/order/trades/get-trades-for-day", {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${credentials.accessToken}`,
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Upstox API error: HTTP ${res.status}`);
    }
    const data = await res.json();
    const trades = data.data || [];
    return trades.map((t: any) => ({
      brokerTradeId: `UPSTOX_${t.trade_id}`,
      symbol: t.trading_symbol,
      side: t.transaction_type?.toUpperCase() === "BUY" ? "LONG" : "SHORT",
      assetClass: t.exchange?.includes("NSE_FO") || t.exchange?.includes("MCX") ? "F&O" : "Equity",
      size: Number(t.quantity || 0),
      entryPrice: Number(t.average_price || 0),
      exitPrice: null,
      realizedPnl: null,
      fees: 20,
      openedAt: new Date(t.exchange_timestamp || Date.now()),
      currency: "INR",
      source: "Upstox",
      rawPayload: t,
    }));
  }

  // 5. Zerodha Kite Connect
  if (brokerKey === "zerodha") {
    if (!credentials.apiKey || !credentials.accessToken) {
      throw new Error("Zerodha Kite Connect requires both an API Key and an active daily session token.");
    }
    const res = await fetch("https://api.kite.trade/trades", {
      headers: {
        "X-Kite-Version": "3",
        Authorization: `token ${credentials.apiKey}:${credentials.accessToken}`,
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Zerodha Kite error: HTTP ${res.status}`);
    }
    const data = await res.json();
    const trades = data.data || [];
    return trades.map((t: any) => ({
      brokerTradeId: `KITE_${t.trade_id}`,
      symbol: t.tradingsymbol,
      side: t.transaction_type?.toUpperCase() === "BUY" ? "LONG" : "SHORT",
      assetClass: t.exchange?.includes("NFO") || t.exchange?.includes("MCX") ? "F&O" : "Equity",
      size: Number(t.quantity || 0),
      entryPrice: Number(t.average_price || 0),
      exitPrice: null,
      realizedPnl: null,
      fees: 20,
      openedAt: new Date(t.fill_timestamp || Date.now()),
      currency: "INR",
      source: "Zerodha Kite",
      rawPayload: t,
    }));
  }

  // Default: strictly reject unauthenticated / unsupported mock requests
  throw new Error(`Real-time API sync for ${brokerId.toUpperCase()} is not authenticated or requires valid developer API credentials.`);
}
