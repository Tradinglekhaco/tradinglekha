import { prisma } from "@/lib/prisma";
import {
  computeRiskAmount,
  computePlannedReward,
  computePlannedRr,
  computeRealizedR,
} from "@/lib/trade-math";

/**
 * Retro-calculates Pro Risk/Reward metrics (riskAmount, plannedRr, rMultiple, riskReward)
 * for all existing trades of a user when they upgrade from Essential to Pro or Premium.
 */
export async function recalculateProMetricsForUser(userId: string): Promise<number> {
  const trades = await prisma.trade.findMany({
    where: { userId },
    select: {
      id: true,
      side: true,
      entryPrice: true,
      exitPrice: true,
      size: true,
      multiplier: true,
      stopLoss: true,
      target: true,
      riskAmount: true,
      plannedRr: true,
      rMultiple: true,
      riskReward: true,
      realizedPnl: true,
      pnl: true,
      assetClass: true,
      tradeMetadata: true,
    },
  });

  let updatedCount = 0;

  for (const t of trades) {
    const meta = (t.tradeMetadata as Record<string, any>) || {};
    const side: "LONG" | "SHORT" = String(t.side || "LONG").toUpperCase() === "SHORT" ? "SHORT" : "LONG";
    const entry = t.entryPrice !== null ? Number(t.entryPrice) : null;
    const sl = t.stopLoss !== null ? Number(t.stopLoss) : null;
    const tp = t.target !== null ? Number(t.target) : null;
    const sz = t.size !== null ? Number(t.size) : 1;
    const mult = t.multiplier !== null ? Number(t.multiplier) : 1;
    const netPnl = t.realizedPnl !== null ? Number(t.realizedPnl) : t.pnl !== null ? Number(t.pnl) : null;

    const isBinary =
      t.assetClass === "Binary" ||
      meta.tradeMode === "BINARY" ||
      Boolean(meta.payoutPercent);

    const existingRisk = t.riskAmount !== null ? Number(t.riskAmount) : null;
    const binaryStake = isBinary
      ? Number(meta.stake ?? meta.amount ?? existingRisk ?? 0) || null
      : null;

    const resolvedRisk = isBinary
      ? binaryStake
      : computeRiskAmount({
          side,
          entryPrice: entry,
          stopLoss: sl,
          size: sz,
          multiplier: mult,
          explicitRiskAmount: existingRisk,
        });

    const explicitPlannedReward =
      meta.plannedReward !== undefined && meta.plannedReward !== null
        ? Number(meta.plannedReward)
        : null;

    const resolvedPlannedReward = computePlannedReward({
      side,
      entryPrice: entry,
      target: tp,
      size: sz,
      multiplier: mult,
      explicitPlannedReward,
    });

    let resolvedPlannedRr: number | null = null;
    if (isBinary && meta.payoutPercent) {
      const pct = Number(meta.payoutPercent);
      if (Number.isFinite(pct) && pct > 0) resolvedPlannedRr = Number((pct / 100).toFixed(2));
    } else {
      resolvedPlannedRr = computePlannedRr(resolvedRisk, resolvedPlannedReward);
    }

    const resolvedRMultiple = computeRealizedR(netPnl, resolvedRisk);
    const resolvedRiskReward =
      resolvedPlannedRr !== null
        ? resolvedPlannedRr
        : resolvedRMultiple !== null
        ? resolvedRMultiple
        : t.riskReward !== null
        ? Number(t.riskReward)
        : null;

    const needsUpdate =
      resolvedRisk !== existingRisk ||
      resolvedPlannedRr !== (t.plannedRr !== null ? Number(t.plannedRr) : null) ||
      resolvedRMultiple !== (t.rMultiple !== null ? Number(t.rMultiple) : null) ||
      resolvedRiskReward !== (t.riskReward !== null ? Number(t.riskReward) : null);

    if (needsUpdate) {
      await prisma.trade.update({
        where: { id: t.id },
        data: {
          riskAmount: resolvedRisk,
          plannedRr: resolvedPlannedRr,
          rMultiple: resolvedRMultiple,
          riskReward: resolvedRiskReward,
          ...(resolvedPlannedReward !== null && meta.plannedReward === undefined
            ? { tradeMetadata: { ...meta, plannedReward: resolvedPlannedReward } }
            : {}),
        },
      });
      updatedCount++;
    }
  }

  return updatedCount;
}
