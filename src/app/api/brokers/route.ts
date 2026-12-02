import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { SUPPORTED_BROKERS } from "@/lib/brokers/types";
import { randomBytes } from "crypto";
import { encryptBrokerSecret, maskIdentifier } from "@/lib/security/broker-crypto";

export async function GET(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch user's isolated accounts
    const accounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      include: {
        brokerConnections: true,
      },
    });

    // Enterprise Security: Sanitize sensitive credentials before returning to browser
    const sanitizedAccounts = accounts.map((acc) => ({
      id: acc.id,
      name: acc.name,
      accountType: acc.accountType,
      currency: acc.currency,
      balance: acc.balance,
      createdAt: acc.createdAt,
      brokerConnections: acc.brokerConnections.map((conn) => ({
        id: conn.id,
        brokerId: conn.brokerId,
        brokerName: conn.brokerName,
        clientId: maskIdentifier(conn.clientId),
        status: conn.status,
        lastSyncedAt: conn.lastSyncedAt,
        errorMessage: conn.errorMessage,
        autoSync: conn.autoSync,
        syncFrequency: conn.syncFrequency,
        createdAt: conn.createdAt,
      })),
    }));

    return NextResponse.json({
      success: true,
      accounts: sanitizedAccounts,
      supportedBrokers: SUPPORTED_BROKERS,
    });
  } catch (error: any) {
    console.error("Fetch Brokers Error:", error);
    return NextResponse.json({ error: "Failed to fetch broker connections" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      accountId,
      accountSlot, // 'primary' | 'secondary' | 'additional'
      brokerId,
      apiKey,
      apiSecret,
      clientId,
      accessToken,
      autoSync = true,
      syncFrequency = "eod",
      metadata,
    } = body;

    const brokerDef = SUPPORTED_BROKERS.find((b) => b.id === brokerId);
    if (!brokerDef) {
      return NextResponse.json({ error: "Invalid broker selected" }, { status: 400 });
    }

    // Resolve target account
    let targetAccountId = accountId;

    if (!targetAccountId) {
      const existingAccounts = await prisma.account.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
      });

      const slotIndex = accountSlot === "additional" ? 2 : accountSlot === "secondary" ? 1 : 0;

      if (existingAccounts[slotIndex]) {
        targetAccountId = existingAccounts[slotIndex].id;
      } else {
        const slotName =
          accountSlot === "additional"
            ? "Additional Profile (Crypto/Exp)"
            : accountSlot === "secondary"
            ? "Secondary Profile (Forex/Gold)"
            : "Primary Profile (Indian Equities)";

        const createdAcc = await prisma.account.create({
          data: {
            userId: user.id,
            name: slotName,
            accountType: accountSlot === "additional" ? "Crypto" : accountSlot === "secondary" ? "Forex" : "Indian F&O",
            currency: accountSlot === "additional" || accountSlot === "secondary" ? "USD" : "INR",
          },
        });
        targetAccountId = createdAcc.id;
      }
    }

    // Generate dedicated webhook token for this connection
    const webhookToken = `tl_${brokerId}_${randomBytes(16).toString("hex")}`;

    // Security: Encrypt secrets at rest before database insertion
    const encryptedApiKey = encryptBrokerSecret(apiKey);
    const encryptedApiSecret = encryptBrokerSecret(apiSecret);
    const encryptedAccessToken = encryptBrokerSecret(accessToken);

    const existingConn = await prisma.brokerConnection.findFirst({
      where: {
        userId: user.id,
        accountId: targetAccountId,
      },
    });

    let connection;
    if (existingConn) {
      connection = await prisma.brokerConnection.update({
        where: { id: existingConn.id },
        data: {
          brokerId: brokerDef.id,
          brokerName: brokerDef.name,
          apiKey: encryptedApiKey || existingConn.apiKey,
          apiSecret: encryptedApiSecret || existingConn.apiSecret,
          clientId: clientId || existingConn.clientId,
          accessToken: encryptedAccessToken || existingConn.accessToken,
          autoSync: Boolean(autoSync),
          syncFrequency,
          status: "CONNECTED",
          errorMessage: null,
          metadata: metadata || existingConn.metadata,
        },
      });
    } else {
      const tier = String((user as any).tier || ((user as any).isPremium ? "premium" : (user as any).isPro ? "pro" : "basic")).toLowerCase();
      const maxBrokers = tier === "premium" ? 3 : tier === "pro" ? 2 : 1;
      const currentBrokerCount = await prisma.brokerConnection.count({ where: { userId: user.id } });
      if (currentBrokerCount >= maxBrokers) {
        return NextResponse.json(
          {
            error:
              tier === "pro"
                ? "Pro plan allows up to 2 broker sync connections."
                : "Essential plan allows 1 broker sync connection. Upgrade to Pro for 2 broker syncs.",
          },
          { status: 403 }
        );
      }

      connection = await prisma.brokerConnection.create({
        data: {
          userId: user.id,
          accountId: targetAccountId,
          brokerId: brokerDef.id,
          brokerName: brokerDef.name,
          apiKey: encryptedApiKey,
          apiSecret: encryptedApiSecret,
          clientId,
          accessToken: encryptedAccessToken,
          autoSync: Boolean(autoSync),
          syncFrequency,
          status: "CONNECTED",
          webhookToken,
          metadata,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: `Successfully connected ${brokerDef.name}`,
      connection: {
        id: connection.id,
        brokerId: connection.brokerId,
        brokerName: connection.brokerName,
        clientId: maskIdentifier(connection.clientId),
        status: connection.status,
        lastSyncedAt: connection.lastSyncedAt,
      },
    });
  } catch (error: any) {
    console.error("Save Broker Connection Error:", error);
    return NextResponse.json({ error: error.message || "Failed to connect broker" }, { status: 500 });
  }
}
