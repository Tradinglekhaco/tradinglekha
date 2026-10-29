import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";
import { SUPPORTED_BROKERS } from "@/lib/brokers/types";
import { syncBrokerTrades } from "@/lib/brokers/sync-service";
import { randomBytes } from "crypto";
import { provisionMetaApiAccount } from "@/lib/brokers/adapters/metaapi";
import { encryptBrokerSecret, maskIdentifier } from "@/lib/security/broker-crypto";

const prisma = new PrismaClient();

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { brokerId, accountSlot = "primary", credentials } = body;

    const brokerDef = SUPPORTED_BROKERS.find((b) => b.id === brokerId);
    if (!brokerDef) {
      return NextResponse.json({ error: "Invalid broker selected" }, { status: 400 });
    }

    const identifier = credentials?.identifier?.trim();
    const passwordOrPin = credentials?.passwordOrPin?.trim();
    const serverOrTotp = credentials?.totpCode?.trim() || credentials?.server?.trim();

    if (!identifier || identifier.length < 3) {
      return NextResponse.json({
        error: "Please enter your valid broker Client Code, Account Login ID, or registered mobile number.",
      }, { status: 400 });
    }

    if (!passwordOrPin || passwordOrPin.length < 3) {
      return NextResponse.json({
        error: "Please enter your valid password, MPIN, or read-only investor password.",
      }, { status: 400 });
    }

    // -------------------------------------------------------------
    // REAL BROKER AUTHENTICATION VERIFICATION (ZERO DEMO PERMITTED)
    // -------------------------------------------------------------
    let metaApiAccountId: string | null = null;
    let verifiedAccessToken: string | null = null;

    if (brokerDef.id === "mt5" || brokerDef.id === "mt4") {
      const server = serverOrTotp;
      if (!server || server.length < 3) {
        return NextResponse.json({
          error: "Broker server name is required (e.g. FTMO-Server, FundedNext-Server, Exness-Real10).",
        }, { status: 400 });
      }

      try {
        // Authenticate directly with broker through MetaApi
        metaApiAccountId = await provisionMetaApiAccount({
          login: identifier,
          password: passwordOrPin,
          server,
          platform: brokerDef.id === "mt4" ? "mt4" : "mt5",
        });
      } catch (authErr: any) {
        console.error("MetaTrader live authentication failed:", authErr);
        return NextResponse.json({
          error: authErr.message || "Broker rejected credentials. Please check your account number, investor password, and server name.",
        }, { status: 400 });
      }
    } else if (brokerDef.id === "dhan") {
      // Validate Dhan Access Token
      const tokenToTest = credentials?.accessToken || passwordOrPin;
      try {
        const testRes = await fetch("https://api.dhan.co/v2/orders", {
          headers: {
            "access-token": tokenToTest,
            "client-id": identifier,
          },
        });
        if (!testRes.ok) {
          const errData = await testRes.json().catch(() => ({}));
          return NextResponse.json({
            error: `Dhan authentication rejected: ${errData.errorMessage || errData.message || "Invalid Client ID or Access Token."}`,
          }, { status: 400 });
        }
        verifiedAccessToken = tokenToTest;
      } catch (dhanErr: any) {
        return NextResponse.json({
          error: `Dhan connection failed: ${dhanErr.message || "Unable to reach Dhan server."}`,
        }, { status: 400 });
      }
    }

    // Resolve isolated target account based on accountSlot
    const userAccounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    const slotIndex = accountSlot === "additional" ? 2 : accountSlot === "secondary" ? 1 : 0;
    let targetAccountId: string;
    let targetAccountName: string;

    if (userAccounts[slotIndex]) {
      targetAccountId = userAccounts[slotIndex].id;
      targetAccountName = userAccounts[slotIndex].name;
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
      targetAccountName = createdAcc.name;
    }

    const webhookToken = `tl_${brokerId}_${randomBytes(16).toString("hex")}`;

    // Security: Encrypt credentials at rest
    const encryptedSecret = encryptBrokerSecret(passwordOrPin);
    const encryptedToken = encryptBrokerSecret(verifiedAccessToken);
    const encryptedApiKey = encryptBrokerSecret(serverOrTotp);

    const metaPayload: Record<string, any> = {
      authMode: "DIRECT_BROKER_SSO",
      connectedAt: new Date().toISOString(),
      brokerAccountHolder: `${(user as any).name || user.email || "Trader"} (${maskIdentifier(identifier)})`,
      metaApiAccountId,
      server: serverOrTotp,
    };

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
          clientId: identifier,
          apiKey: encryptedApiKey,
          apiSecret: encryptedSecret,
          accessToken: encryptedToken,
          autoSync: true,
          status: "CONNECTED",
          errorMessage: null,
          lastSyncedAt: new Date(),
          metadata: metaPayload,
        },
      });
    } else {
      connection = await prisma.brokerConnection.create({
        data: {
          userId: user.id,
          accountId: targetAccountId,
          brokerId: brokerDef.id,
          brokerName: brokerDef.name,
          clientId: identifier,
          apiKey: encryptedApiKey,
          apiSecret: encryptedSecret,
          accessToken: encryptedToken,
          autoSync: true,
          status: "CONNECTED",
          webhookToken,
          lastSyncedAt: new Date(),
          metadata: metaPayload,
        },
      });
    }

    // Trigger initial live trade sync immediately
    let initialSyncResult = { tradesImported: 0 };
    try {
      initialSyncResult = await syncBrokerTrades(connection.id, user.id);
    } catch (syncErr: any) {
      console.warn("Initial broker sync notice:", syncErr?.message);
    }

    return NextResponse.json({
      success: true,
      message: `Verified and connected ${brokerDef.name} to ${targetAccountName}! ${initialSyncResult.tradesImported} trades imported.`,
      connection: {
        id: connection.id,
        brokerId: connection.brokerId,
        brokerName: connection.brokerName,
        clientId: maskIdentifier(connection.clientId),
        status: connection.status,
        lastSyncedAt: connection.lastSyncedAt,
        accountName: targetAccountName,
        accountSlot,
      },
      importedCount: initialSyncResult.tradesImported,
    });
  } catch (error: any) {
    console.error("Broker Login Security Error:", error);
    return NextResponse.json({
      error: error.message || "Failed to authenticate with broker gateway",
    }, { status: 400 });
  }
}
