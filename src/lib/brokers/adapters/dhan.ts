import { NormalizedBrokerTrade } from "../types";

/**
 * Fetches real trades from DhanHQ API (https://api.dhan.co/v2/trades).
 * Strictly authenticates with Dhan servers. Throws if unauthorized or invalid token.
 */
export async function fetchDhanTrades(credentials: {
  clientId: string;
  accessToken: string;
}): Promise<NormalizedBrokerTrade[]> {
  const { clientId, accessToken } = credentials;

  if (!clientId || !accessToken) {
    throw new Error("Dhan Client ID and Access Token are required.");
  }

  const res = await fetch("https://api.dhan.co/v2/trades", {
    method: "GET",
    headers: {
      "access-token": accessToken,
      "client-id": clientId,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const errorMsg =
      errData.errorMessage ||
      errData.remarks ||
      errData.message ||
      (res.status === 401
        ? "Unauthorized: Invalid or expired Dhan Access Token."
        : `Dhan API returned HTTP ${res.status}`);
    throw new Error(errorMsg);
  }

  const data = await res.json();
  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item: any) => ({
    brokerTradeId: `DHAN_${item.tradeId || item.exchangeOrderId || item.orderId}`,
    symbol: item.tradingSymbol || item.customSymbol || "EQUITY",
    side: item.transactionType?.toUpperCase() === "BUY" ? "LONG" : "SHORT",
    assetClass: item.exchangeSegment?.includes("FNO") || item.exchangeSegment?.includes("COMM") ? "F&O" : "Equity",
    size: Number(item.tradedQuantity || item.quantity || 1),
    entryPrice: Number(item.tradedPrice || item.price || 0),
    exitPrice: item.exitPrice ? Number(item.exitPrice) : null,
    realizedPnl: item.realizedProfit !== undefined ? Number(item.realizedProfit) : null,
    fees: Number(item.brokerage || item.taxes || 20),
    openedAt: item.exchangeTime ? new Date(item.exchangeTime) : new Date(),
    closedAt: item.exchangeTime ? new Date(item.exchangeTime) : null,
    currency: "INR",
    source: "DhanHQ",
    rawPayload: item,
  }));
}
