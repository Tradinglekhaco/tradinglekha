import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token") || req.headers.get("x-webhook-token");

    if (!token) {
      return NextResponse.json({ error: "Missing webhook authorization token" }, { status: 401 });
    }

    // Find broker connection matching this webhook token
    const connection = await prisma.brokerConnection.findFirst({
      where: { webhookToken: token },
      include: { account: true },
    });

    if (!connection) {
      return NextResponse.json({ error: "Invalid webhook token" }, { status: 403 });
    }

    const payload = await req.json();

    // Normalize webhook trade data (MT5 EA or TradingView JSON alert format)
    const symbol = payload.symbol || payload.ticker || "UNKNOWN";
    const side = payload.side?.toUpperCase() === "SELL" || payload.action?.toUpperCase() === "SELL" ? "SHORT" : "LONG";
    const size = Number(payload.size || payload.quantity || payload.volume || 1);
    const price = Number(payload.price || payload.entryPrice || payload.close || 0);
    const pnl = payload.pnl !== undefined ? Number(payload.pnl) : null;
    const fees = Number(payload.fees || payload.commission || 0);
    const tradeId = payload.ticket || payload.orderId || payload.tradeId || `WH_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    const newTrade = await prisma.trade.create({
      data: {
        userId: connection.userId,
        accountId: connection.accountId,
        symbol,
        side,
        assetClass: connection.account.accountType.includes("Forex") ? "Forex" : "Equity",
        currency: connection.account.currency || "USD",
        status: payload.isClose ? "CLOSED" : "OPEN",
        size,
        entryPrice: price,
        exitPrice: payload.exitPrice ? Number(payload.exitPrice) : null,
        realizedPnl: pnl,
        fees,
        openedAt: payload.time ? new Date(payload.time) : new Date(),
        closedAt: payload.isClose ? new Date() : null,
        source: `webhook_${connection.brokerId}`,
        brokerName: connection.brokerName,
        brokerTradeId: String(tradeId),
        syncedAt: new Date(),
        tradeMetadata: payload,
      },
    });

    await prisma.brokerConnection.update({
      where: { id: connection.id },
      data: {
        lastSyncedAt: new Date(),
        status: "CONNECTED",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Trade successfully ingested via webhook",
      tradeId: newTrade.id,
    });
  } catch (error: any) {
    console.error("Webhook Ingestion Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process webhook trade" },
      { status: 500 }
    );
  }
}
