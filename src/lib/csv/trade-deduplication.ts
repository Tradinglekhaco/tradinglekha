/* eslint-disable @typescript-eslint/no-explicit-any */
import { safeParseDateToIso } from "@/lib/utils";

/**
 * Trade Deduplication Engine
 * 
 * Provides robust multi-layer duplicate detection:
 * 1. Intra-CSV Duplication: Detects identical trades or duplicate tickets repeated within the same CSV file.
 * 2. System Journal Duplication: Cross-checks uploaded trades against the user's database records to ensure zero redundant data.
 */

export interface CandidateTrade {
  id?: string;
  rowNumber?: number;
  brokerTradeId?: string | null;
  brokerName?: string | null;
  symbol: string;
  side: "LONG" | "SHORT" | string;
  entryPrice?: number | null;
  exitPrice?: number | null;
  size?: number | null;
  entryTime?: string | Date | null;
  openedAt?: string | Date | null;
  exitTime?: string | Date | null;
  closedAt?: string | Date | null;
  realizedPnl?: number | null;
  selected?: boolean;
  [key: string]: any;
}

export interface DuplicateStatus {
  isDuplicate: boolean;
  duplicateType?: "CSV_DUPLICATE" | "ALREADY_LOGGED";
  duplicateOfIndex?: number;
  duplicateOfRow?: number;
  duplicateOfTicket?: string;
  matchedTradeId?: string;
  message?: string;
}

/**
 * Generates an immutable fingerprint key for a trade.
 * If a native broker ticket/trade ID is available, that serves as the primary unique key.
 * Otherwise, a composite key (symbol + side + minute timestamp + entry price + size) is used.
 */
export function generateTradeFingerprint(trade: CandidateTrade): string {
  const ticket = (trade.brokerTradeId || "").trim().replace(/^[#\s]+/, "").toLowerCase();
  if (ticket.length > 0) {
    return `TICKET:${ticket}`;
  }

  const sym = (trade.symbol || "UNKNOWN").trim().toUpperCase();
  const side = (trade.side || "LONG").trim().toUpperCase() === "SHORT" ? "SHORT" : "LONG";
  const price = trade.entryPrice !== null && trade.entryPrice !== undefined ? Number(trade.entryPrice).toFixed(4) : "0";
  const size = trade.size !== null && trade.size !== undefined ? Number(trade.size).toFixed(4) : "1";

  const rawTime = trade.entryTime || trade.openedAt;
  let secondStamp = "0";
  if (rawTime) {
    const iso = safeParseDateToIso(rawTime);
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      secondStamp = String(Math.floor(d.getTime() / 1000));
    }
  }

  const exitRaw = trade.exitTime || trade.closedAt;
  let exitStamp = "0";
  if (exitRaw) {
    const iso = safeParseDateToIso(exitRaw);
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      exitStamp = String(Math.floor(d.getTime() / 1000));
    }
  }

  const pnl = trade.realizedPnl !== null && trade.realizedPnl !== undefined ? Number(trade.realizedPnl).toFixed(2) : "0";

  return `SIG:${sym}_${side}_${price}_${size}_${secondStamp}_${exitStamp}_${pnl}`;
}

/**
 * Scans an array of candidate trades and flags duplicates occurring within the same batch/CSV.
 * The first occurrence is preserved as unique. Subsequent identical trades are marked as CSV_DUPLICATE
 * with an informative message indicating which trade / row number it duplicates.
 */
export function detectIntraBatchDuplicates<T extends CandidateTrade>(trades: T[]): {
  trades: (T & { duplicateInfo?: DuplicateStatus })[];
  duplicateCount: number;
  uniqueCount: number;
} {
  const seenFingerprints = new Map<string, { index: number; rowNumber: number; ticket?: string }>();
  let duplicateCount = 0;

  const analyzed = trades.map((trade, idx) => {
    const fp = generateTradeFingerprint(trade);
    const rowNum = trade.rowNumber ?? (idx + 1);

    if (seenFingerprints.has(fp)) {
      duplicateCount++;
      const orig = seenFingerprints.get(fp)!;
      const dupInfo: DuplicateStatus = {
        isDuplicate: true,
        duplicateType: "CSV_DUPLICATE",
        duplicateOfIndex: orig.index,
        duplicateOfRow: orig.rowNumber,
        duplicateOfTicket: orig.ticket,
        message: orig.ticket
          ? `Duplicate of Trade #${orig.index + 1} (Row ${orig.rowNumber}) with Broker Ticket #${orig.ticket}`
          : `Duplicate of Trade #${orig.index + 1} (Row ${orig.rowNumber}) with identical execution parameters`,
      };

      return {
        ...trade,
        selected: false, // Automatically unselect duplicate trades by default
        duplicateInfo: dupInfo,
      };
    } else {
      seenFingerprints.set(fp, {
        index: idx,
        rowNumber: rowNum,
        ticket: trade.brokerTradeId || undefined,
      });

      return {
        ...trade,
        duplicateInfo: trade.duplicateInfo?.duplicateType === "ALREADY_LOGGED"
          ? trade.duplicateInfo
          : { isDuplicate: false },
      };
    }
  });

  return {
    trades: analyzed,
    duplicateCount,
    uniqueCount: trades.length - duplicateCount,
  };
}

/**
 * Queries the database to find which candidate trades have already been logged for this user.
 * Matches by brokerTradeId (indexed) or by composite symbol/side/price/time range.
 */
export async function findExistingDbTrades(
  userId: string,
  candidates: CandidateTrade[],
  prismaClient: any
): Promise<Map<number, DuplicateStatus>> {
  const duplicateMap = new Map<number, DuplicateStatus>();
  if (!candidates || candidates.length === 0) return duplicateMap;

  // 1. Check by brokerTradeId (Ultra-fast index scan)
  const cleanTicket = (raw?: string | null) => (raw || "").trim().replace(/^[#\s]+/, "").toLowerCase();
  const ticketsToCandidateIndices = new Map<string, number[]>();
  candidates.forEach((c, idx) => {
    const t = cleanTicket(c.brokerTradeId);
    if (t.length > 0) {
      const arr = ticketsToCandidateIndices.get(t) || [];
      arr.push(idx);
      ticketsToCandidateIndices.set(t, arr);
    }
  });

  const ticketKeys = Array.from(ticketsToCandidateIndices.keys());
  if (ticketKeys.length > 0) {
    const existingByTicket = await prismaClient.trade.findMany({
      where: {
        userId,
        OR: [
          { brokerTradeId: { in: ticketKeys, mode: "insensitive" } },
          { brokerTradeId: { in: ticketKeys.map((k) => `#${k}`), mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        brokerTradeId: true,
        brokerName: true,
        symbol: true,
        openedAt: true,
      },
    });

    for (const match of existingByTicket) {
      const matchTicket = cleanTicket(match.brokerTradeId);
      const indices = ticketsToCandidateIndices.get(matchTicket) || [];
      const formattedDate = match.openedAt ? new Date(match.openedAt).toLocaleDateString() : "";

      const brokerSuffix = match.brokerName ? ` • ${match.brokerName}` : "";
      for (const idx of indices) {
        duplicateMap.set(idx, {
          isDuplicate: true,
          duplicateType: "ALREADY_LOGGED",
          matchedTradeId: match.id,
          message: `Already logged in Journal on ${formattedDate} (Trade ID: #${match.brokerTradeId}${brokerSuffix})`,
        });
      }
    }
  }

  // 2. For candidates without brokerTradeId, check by symbol + side + openedAt window (+/- 5 mins)
  const remainingCandidates: { candidate: CandidateTrade; index: number }[] = [];
  candidates.forEach((c, idx) => {
    if (!duplicateMap.has(idx)) {
      remainingCandidates.push({ candidate: c, index: idx });
    }
  });

  if (remainingCandidates.length > 0) {
    const symbols = Array.from(new Set(remainingCandidates.map((r) => r.candidate.symbol.toUpperCase().trim())));
    
    // Find time boundaries to bound the query safely using ISO normalization
    let minTime: Date | null = null;
    let maxTime: Date | null = null;

    for (const { candidate } of remainingCandidates) {
      const t = candidate.entryTime || candidate.openedAt;
      if (t) {
        const iso = safeParseDateToIso(t);
        const d = new Date(iso);
        if (!isNaN(d.getTime())) {
          if (!minTime || d < minTime) minTime = d;
          if (!maxTime || d > maxTime) maxTime = d;
        }
      }
    }

    if (minTime && maxTime) {
      const windowStart = new Date(minTime.getTime() - 10 * 60 * 1000);
      const windowEnd = new Date(maxTime.getTime() + 10 * 60 * 1000);

      const dbCandidates = await prismaClient.trade.findMany({
        where: {
          userId,
          symbol: { in: symbols, mode: "insensitive" },
          openedAt: { gte: windowStart, lte: windowEnd },
        },
        select: {
          id: true,
          symbol: true,
          side: true,
          entryPrice: true,
          openedAt: true,
          brokerTradeId: true,
        },
      });

      for (const { candidate, index } of remainingCandidates) {
        const cSym = candidate.symbol.toUpperCase().trim();
        const cSide = (candidate.side || "LONG").toUpperCase() === "SHORT" ? "SHORT" : "LONG";
        const cPrice = Number(candidate.entryPrice || 0);
        const rawT = candidate.entryTime || candidate.openedAt;
        const cIso = rawT ? safeParseDateToIso(rawT) : null;
        const cTime = cIso ? new Date(cIso).getTime() : null;

        const match = dbCandidates.find((dbT: any) => {
          if (dbT.symbol.toUpperCase().trim() !== cSym) return false;
          if (dbT.side !== cSide) return false;
          if (cTime && dbT.openedAt) {
            const timeDiff = Math.abs(new Date(dbT.openedAt).getTime() - cTime);
            if (timeDiff > 5 * 60 * 1000) return false;
          }
          if (cPrice > 0 && dbT.entryPrice) {
            const dbPrice = Number(dbT.entryPrice);
            const diff = Math.abs(dbPrice - cPrice);
            if (diff > Math.max(0.05, cPrice * 0.005)) return false;
          }
          return true;
        });

        if (match) {
          const formattedDate = match.openedAt ? new Date(match.openedAt).toLocaleDateString() : "";
          duplicateMap.set(index, {
            isDuplicate: true,
            duplicateType: "ALREADY_LOGGED",
            matchedTradeId: match.id,
            message: `Already logged in Journal as ${match.symbol} (${match.side}) on ${formattedDate}`,
          });
        }
      }
    }
  }

  return duplicateMap;
}
