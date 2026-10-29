import crypto from "crypto";
import { PrismaClient } from "@prisma/client";
import { checkBhavcopyRange, checkMarketHours } from "../verification/integrity-service";

const prisma = new PrismaClient();

export interface CsvSecurityCheckResult {
  passed: boolean;
  rejectReason?: string;
  flaggedReasons: string[];
  isDemoSuspect: boolean;
  detectedBroker?: string;
  fileHash: string;
}

const KNOWN_BROKERS: Record<string, string[]> = {
  Zerodha: ["tradingsymbol", "trade_type", "price", "order_id", "execution_time"],
  "Angel One": ["symbol", "buy_sell", "trade_price", "trade_value"],
  Groww: ["stock_name", "type", "quantity", "price", "order_date"],
  "MetaTrader (MT4/MT5)": ["ticket", "open time", "type", "size", "item", "price", "s / l", "t / p", "close time", "profit"],
  Binance: ["date(utc)", "market", "type", "price", "amount", "total", "fee"],
  Kotak: ["exchange", "segment", "security description", "buy/sell", "trade qty", "trade price"],
  "Interactive Brokers": ["trades", "header", "datadiscriminator", "asset class", "currency", "symbol", "date/time", "quantity", "t. price"],
  Generic: ["symbol", "entry", "exit", "pnl", "date"],
};

export async function validateCsvForLeaderboard(
  fileContent: string,
  fileName: string,
  userId: string
): Promise<CsvSecurityCheckResult> {
  const flaggedReasons: string[] = [];
  const lowerContent = fileContent.toLowerCase();

  // Check 1: Demo / Virtual / Paper keywords -> Immediate Rejection
  const demoKeywords = ["demo account", "practice account", "paper trading", "virtual balance", "contest demo", "simulation mode"];
  for (const keyword of demoKeywords) {
    if (lowerContent.includes(keyword)) {
      return {
        passed: false,
        rejectReason: `Rejected: File contains demo/simulation indicators ("${keyword}"). Only real accounts may be submitted.`,
        flaggedReasons: [`Demo account detected: ${keyword}`],
        isDemoSuspect: true,
        fileHash: "",
      };
    }
  }

  // Calculate file hash (SHA-256)
  const fileHash = crypto.createHash("sha256").update(fileContent.trim()).digest("hex");

  // Check 2: Duplicate file check (Same file uploaded by another user)
  const existingAudit = await prisma.uploadedFileAudit.findFirst({
    where: {
      fileHash,
      userId: { not: userId },
    },
  });

  if (existingAudit) {
    flaggedReasons.push(`Duplicate file detected: Exactly identical CSV was already submitted by another user.`);
  }

  // Check 3: Suspicious round starting balance (10,000 or 100,000 demo default)
  const roundBalanceRegex = /(?:balance|starting|capital|equity)[\s,:;="]*(\$|₹|inr|usd)?\s*(10[,.]?000(\.00)?|100[,.]?000(\.00)?)\b/i;
  if (roundBalanceRegex.test(lowerContent)) {
    flaggedReasons.push(`Suspicious starting capital: Exact 10,000 / 100,000 round figure detected (typical demo account default).`);
  }

  // Check 4: Known broker format detection
  const firstLines = lowerContent.split("\n").slice(0, 5).join(" ");
  let detectedBroker: string | undefined = undefined;

  for (const [broker, keywords] of Object.entries(KNOWN_BROKERS)) {
    const matches = keywords.filter((k) => firstLines.includes(k));
    if (matches.length >= Math.min(3, keywords.length)) {
      detectedBroker = broker;
      break;
    }
  }

  if (!detectedBroker) {
    flaggedReasons.push("Unknown file format: Header columns do not match recognized broker schemas.");
  }

  // Check 5: Anti-Fraud Row-by-Row Bhavcopy Corridor Check
  const lines = fileContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length > 1) {
    const headerCols = lines[0].toLowerCase().split(",").map((c) => c.trim().replace(/["']/g, ""));
    const symbolIdx = headerCols.findIndex((c) => c.includes("symbol") || c.includes("item") || c.includes("stock"));
    const priceIdx = headerCols.findIndex((c) => c === "price" || c.includes("trade_price") || c.includes("rate") || c.includes("t. price"));

    if (symbolIdx !== -1 && priceIdx !== -1) {
      let inspectedCount = 0;
      for (let i = 1; i < lines.length && inspectedCount < 50; i++) {
        const cols = lines[i].split(",").map((c) => c.trim().replace(/["']/g, ""));
        const rowSymbol = cols[symbolIdx];
        const rowPrice = parseFloat(cols[priceIdx]);

        if (rowSymbol && !isNaN(rowPrice) && rowPrice > 0) {
          const check = checkBhavcopyRange(rowSymbol, rowPrice, rowPrice);
          if (!check.passed) {
            flaggedReasons.push(`Row ${i} price anomaly: ${rowSymbol} reported at ₹${rowPrice} deviates from NSE Bhavcopy historical boundaries.`);
            break; // Stop after first flag to keep error clean
          }
          inspectedCount++;
        }
      }
    }
  }

  const isDemoSuspect = flaggedReasons.some((r) => r.includes("demo") || r.includes("Duplicate"));

  // Record audit trail in database
  await prisma.uploadedFileAudit.create({
    data: {
      userId,
      fileHash,
      fileName,
      isDemoSuspect,
      brokerDetected: detectedBroker || "Custom/Unknown",
    },
  });

  // If flagged, register in LeaderboardFlaggedUser for admin review
  if (flaggedReasons.length > 0) {
    await prisma.leaderboardFlaggedUser.create({
      data: {
        userId,
        period: "allTime",
        reason: `CSV Security Flag: ${flaggedReasons.join(" | ")} (File: ${fileName})`,
        fileHash,
        status: "PENDING",
      },
    });
  }

  return {
    passed: true,
    flaggedReasons,
    isDemoSuspect,
    detectedBroker,
    fileHash,
  };
}
