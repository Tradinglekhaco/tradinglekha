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
  matchedAccountId?: string | null;
  matchedAccountName?: string | null;
  isOtherAccount?: boolean;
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
  prismaClient: any,
  targetAccountId?: string | null
): Promise<Map<number, DuplicateStatus>> {
  const duplicateMap = new Map<number, DuplicateStatus>();
  if (!candidates || candidates.length === 0) return duplicateMap;

  const accountFilter = targetAccountId ? { accountId: targetAccountId } : {};

  // 1. Check by brokerTradeId strictly within this user (never cross-user / different email)
  //    Flags both same-account duplicates AND trades already logged in another of this user's accounts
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
        ...accountFilter,
        OR: [
          { brokerTradeId: { in: ticketKeys, mode: "insensitive" } },
          { brokerTradeId: { in: ticketKeys.map((k) => `#${k}`), mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        accountId: true,
        account: { select: { name: true } },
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
      const isOtherAccount = Boolean(targetAccountId && match.accountId && match.accountId !== targetAccountId);
      const accountName = match.account?.name || (isOtherAccount ? "Another Account" : "this account");
      const brokerSuffix = match.brokerName ? ` • ${match.brokerName}` : "";

      for (const idx of indices) {
        // Prefer same-account match if we already have an other-account match
        const existing = duplicateMap.get(idx);
        if (existing && !existing.isOtherAccount && isOtherAccount) continue;
        duplicateMap.set(idx, {
          isDuplicate: true,
          duplicateType: "ALREADY_LOGGED",
          matchedTradeId: match.id,
          matchedAccountId: match.accountId || null,
          matchedAccountName: match.account?.name || null,
          isOtherAccount,
          message: isOtherAccount
            ? `Already logged in your other account (${accountName}) on ${formattedDate} (Trade ID: #${match.brokerTradeId}${brokerSuffix})`
            : `Already logged in this account on ${formattedDate} (Trade ID: #${match.brokerTradeId}${brokerSuffix})`,
        });
      }
    }
  }

  // 2. Strictly for candidates WITHOUT brokerTradeId, check by composite fields
  const remainingCandidates: { candidate: CandidateTrade; index: number }[] = [];
  candidates.forEach((c, idx) => {
    if (!duplicateMap.has(idx) && cleanTicket(c.brokerTradeId).length === 0) {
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
          ...accountFilter,
          symbol: { in: symbols, mode: "insensitive" },
          openedAt: { gte: windowStart, lte: windowEnd },
        },
        select: {
          id: true,
          symbol: true,
          side: true,
          size: true,
          entryPrice: true,
          realizedPnl: true,
          openedAt: true,
          closedAt: true,
          brokerTradeId: true,
        },
      });

      for (const { candidate, index } of remainingCandidates) {
        const cSym = candidate.symbol.toUpperCase().trim();
        const cSide = (candidate.side || "LONG").toUpperCase() === "SHORT" ? "SHORT" : "LONG";
        const cPrice = Number(candidate.entryPrice || 0);
        const cSize = candidate.size !== null && candidate.size !== undefined ? Number(candidate.size) : null;
        const cPnl = candidate.realizedPnl !== null && candidate.realizedPnl !== undefined ? Number(candidate.realizedPnl) : null;
        const rawT = candidate.entryTime || candidate.openedAt;
        const cIso = rawT ? safeParseDateToIso(rawT) : null;
        const cTime = cIso ? new Date(cIso).getTime() : null;
        const rawExitT = candidate.exitTime || candidate.closedAt;
        const cExitIso = rawExitT ? safeParseDateToIso(rawExitT) : null;
        const cExitTime = cExitIso ? new Date(cExitIso).getTime() : null;

        const match = dbCandidates.find((dbT: any) => {
          // Never fuzzy-match against a DB trade that has its own distinct broker ticket ID
          if (cleanTicket(dbT.brokerTradeId).length > 0) return false;
          if (dbT.symbol.toUpperCase().trim() !== cSym) return false;
          if (dbT.side !== cSide) return false;
          // Exact second-level open time match (within 2s) so rapid re-entries are preserved
          if (cTime && dbT.openedAt) {
            const timeDiff = Math.abs(new Date(dbT.openedAt).getTime() - cTime);
            if (timeDiff > 2 * 1000) return false;
          }
          // Close time must also align when both are present
          if (cExitTime && dbT.closedAt) {
            const exitDiff = Math.abs(new Date(dbT.closedAt).getTime() - cExitTime);
            if (exitDiff > 2 * 1000) return false;
          }
          // Entry price must match closely (no wide 0.5% fuzzy collisions)
          if (cPrice > 0 && dbT.entryPrice !== null && dbT.entryPrice !== undefined) {
            const dbPrice = Number(dbT.entryPrice);
            if (Math.abs(dbPrice - cPrice) > 0.0001) return false;
          }
          // Size must match when both are present
          if (cSize !== null && dbT.size !== null && dbT.size !== undefined) {
            if (Math.abs(Number(dbT.size) - cSize) > 0.0001) return false;
          }
          // Realized P&L must match when both are present
          if (cPnl !== null && dbT.realizedPnl !== null && dbT.realizedPnl !== undefined) {
            if (Math.abs(Number(dbT.realizedPnl) - cPnl) > 0.01) return false;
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
