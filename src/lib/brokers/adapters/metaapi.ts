import { NormalizedBrokerTrade } from "../types";

const METAAPI_TOKEN = process.env.METAAPI_API_TOKEN || "";
const PROVISIONING_URL = "https://mt-provisioning-api-v1.agiliumtrade.agiliumtrade.ai";
const CLIENT_URL = "https://mt-client-api-v1.agiliumtrade.agiliumtrade.ai";

export interface MetaApiCredentials {
  login: string;
  password: string; // Read-only investor password
  server: string;   // e.g. "FTMO-Server", "Exness-Real10"
  platform: "mt4" | "mt5";
  accountId?: string;
}

/**
 * Validates and provisions a cloud MetaTrader account via MetaApi.
 * Throws a descriptive error if the broker rejects the credentials.
 */
export async function provisionMetaApiAccount(creds: MetaApiCredentials): Promise<string> {
  if (!METAAPI_TOKEN) {
    throw new Error("MetaApi service token is not configured on the server. Please contact support.");
  }

  const { login, password, server, platform = "mt5" } = creds;

  if (!login || !password || !server) {
    throw new Error("Missing required credentials: Login number, server name, and password are required.");
  }

  // 1. Check if account already registered on MetaApi
  const listRes = await fetch(`${PROVISIONING_URL}/users/current/accounts`, {
    headers: { "auth-token": METAAPI_TOKEN },
  });

  if (listRes.ok) {
    const accounts = await listRes.json();
    const existing = accounts.find(
      (a: any) => String(a.login) === String(login) && a.server?.toLowerCase() === server.toLowerCase()
    );

    if (existing) {
      // Ensure it is deployed
      if (existing.state !== "DEPLOYED") {
        await fetch(`${PROVISIONING_URL}/users/current/accounts/${existing.id}/deploy`, {
          method: "POST",
          headers: { "auth-token": METAAPI_TOKEN },
        });
      }
      return existing.id;
    }
  }

  // 2. Register account with MetaApi
  const createRes = await fetch(`${PROVISIONING_URL}/users/current/accounts`, {
    method: "POST",
    headers: {
      "auth-token": METAAPI_TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: `Tradinglekha_${login}`,
      type: "cloud",
      login: String(login),
      platform: platform.toLowerCase(),
      password,
      server,
      magic: 0,
      manualTrades: true,
    }),
  });

  if (!createRes.ok) {
    const err = await createRes.json().catch(() => ({}));
    let msg = err.message || "Failed to connect to broker server.";
    if (msg.includes("server") || msg.includes("not found")) {
      msg = `Broker server "${server}" was not recognized. Please check the exact server name on your MT4/MT5 login window.`;
    } else if (msg.includes("password") || msg.includes("auth")) {
      msg = "Broker rejected authorization. Please verify your account number and read-only investor password.";
    }
    throw new Error(msg);
  }

  const created = await createRes.json();

  // 3. Deploy the terminal
  const deployRes = await fetch(`${PROVISIONING_URL}/users/current/accounts/${created.id}/deploy`, {
    method: "POST",
    headers: { "auth-token": METAAPI_TOKEN },
  });

  if (!deployRes.ok) {
    const deployErr = await deployRes.json().catch(() => ({}));
    throw new Error(deployErr.message || "Failed to deploy cloud terminal for this account.");
  }

  return created.id;
}

/**
 * Fetches real closed trades from MetaTrader via MetaApi.
 * Zero demo data: returns actual broker fills or empty array if no trades exist.
 */
export async function fetchMetaApiTrades(creds: MetaApiCredentials): Promise<NormalizedBrokerTrade[]> {
  const { login, server } = creds;
  let accountId = creds.accountId;

  if (!METAAPI_TOKEN) {
    throw new Error("MetaApi token is not configured on server.");
  }

  if (!accountId) {
    accountId = await provisionMetaApiAccount(creds);
  }

  // Fetch deals for the last 90 days
  const startTime = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const endTime = new Date().toISOString();

  const res = await fetch(
    `${CLIENT_URL}/users/current/accounts/${accountId}/history-deals/time/${startTime}/${endTime}`,
    {
      headers: { "auth-token": METAAPI_TOKEN },
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `MetaTrader broker sync failed (HTTP ${res.status}). Verify investor password.`);
  }

  const data = await res.json();
  const deals = data.deals || (Array.isArray(data) ? data : []);

  if (!deals || deals.length === 0) {
    return [];
  }

  // Map real closed deals
  return deals
    .filter(
      (deal: any) =>
        deal.entryType === "DEAL_ENTRY_OUT" ||
        deal.entryType === "DEAL_ENTRY_OUT_BY" ||
        Number(deal.profit || 0) !== 0
    )
    .map((deal: any) => ({
      brokerTradeId: `MT_${deal.id || deal.ticket || Math.random().toString(36).substring(7)}`,
      symbol: deal.symbol || "UNKNOWN",
      side: deal.type?.includes("BUY") ? "LONG" : "SHORT",
      assetClass: "Forex",
      size: Number(deal.volume || 0),
      entryPrice: Number(deal.price || 0),
      exitPrice: Number(deal.price || 0),
      realizedPnl: Number(deal.profit || 0),
      fees: Math.abs(Number(deal.commission || 0)) + Math.abs(Number(deal.swap || 0)),
      openedAt: deal.time ? new Date(deal.time) : new Date(),
      closedAt: deal.time ? new Date(deal.time) : new Date(),
      currency: "USD",
      source: `MetaTrader (${server || "Prop Firm"})`,
      rawPayload: deal,
    }));
}
