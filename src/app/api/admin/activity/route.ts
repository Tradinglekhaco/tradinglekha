import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function toIstDayKey(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function istDayStartUtc(dayKey: string): Date {
  const [y, m, d] = dayKey.split("-").map((n) => parseInt(n, 10));
  return new Date(Date.UTC(y, m - 1, d) - IST_OFFSET_MS);
}

function istDayEndUtc(dayKey: string): Date {
  return new Date(istDayStartUtc(dayKey).getTime() + 86400000 - 1);
}

function formatDayLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatShortLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function addDaysToKey(dayKey: string, delta: number): string {
  const [y, m, d] = dayKey.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d) + delta * 86400000);
  return dt.toISOString().slice(0, 10);
}

export async function GET(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const sp = req.nextUrl.searchParams;
    const rangeParam = (sp.get("range") || "30d").toLowerCase();
    const typeFilter = (sp.get("type") || "all").toLowerCase();
    const search = (sp.get("search") || "").trim().toLowerCase();
    const selectedDateParam = sp.get("date") || "";
    const customStartParam = sp.get("start") || "";
    const customEndParam = sp.get("end") || "";

    const now = new Date();
    const todayKey = toIstDayKey(now);

    let startKey = addDaysToKey(todayKey, -29);
    let endKey = todayKey;

    if (rangeParam === "today") {
      startKey = todayKey;
      endKey = todayKey;
    } else if (rangeParam === "7d") {
      startKey = addDaysToKey(todayKey, -6);
    } else if (rangeParam === "30d") {
      startKey = addDaysToKey(todayKey, -29);
    } else if (rangeParam === "90d") {
      startKey = addDaysToKey(todayKey, -89);
    } else if (rangeParam === "all") {
      startKey = addDaysToKey(todayKey, -364);
    } else if (rangeParam === "custom") {
      if (/^\d{4}-\d{2}-\d{2}$/.test(customStartParam)) startKey = customStartParam;
      if (/^\d{4}-\d{2}-\d{2}$/.test(customEndParam)) endKey = customEndParam;
      if (startKey > endKey) {
        const tmp = startKey;
        startKey = endKey;
        endKey = tmp;
      }
    }

    const rangeStartUtc = istDayStartUtc(startKey);
    const rangeEndUtc = istDayEndUtc(endKey);

    // Selected day for the detailed activity table (defaults to null = full range when not clicked)
    const activeDayKey = /^\d{4}-\d{2}-\d{2}$/.test(selectedDateParam) ? selectedDateParam : null;
    const tableStartUtc = activeDayKey ? istDayStartUtc(activeDayKey) : rangeStartUtc;
    const tableEndUtc = activeDayKey ? istDayEndUtc(activeDayKey) : rangeEndUtc;

    // 1. Fetch range rollup data for daily historic table & chart
    const [
      rangeUsers,
      rangeTrades,
      rangePayments,
      rangeJournals,
      visitorRows,
      // 2. Fetch detailed rows for the selected day/range activity table
      tableTrades,
      tablePayments,
      tableUsers,
      tableTickets,
      tableFeedback,
      tableJournals,
    ] = await Promise.all([
      prisma.user.findMany({
        where: { createdAt: { gte: rangeStartUtc, lte: rangeEndUtc } },
        select: { id: true, createdAt: true },
      }),
      prisma.trade.findMany({
        where: { createdAt: { gte: rangeStartUtc, lte: rangeEndUtc } },
        select: { userId: true, createdAt: true },
      }),
      prisma.paymentTransaction.findMany({
        where: { status: "captured", createdAt: { gte: rangeStartUtc, lte: rangeEndUtc } },
        select: { userId: true, amount: true, currency: true, createdAt: true },
      }),
      prisma.dailyJournal.findMany({
        where: { updatedAt: { gte: rangeStartUtc, lte: rangeEndUtc } },
        select: { userId: true, updatedAt: true },
      }),
      prisma.$queryRaw<Array<{ day_key: string; cnt: number }>>`
        SELECT day_key, COUNT(*)::int AS cnt
        FROM daily_unique_visitors
        WHERE day_key >= ${startKey} AND day_key <= ${endKey}
        GROUP BY day_key
      `.catch(() => [] as Array<{ day_key: string; cnt: number }>),

      // Activity table rows
      prisma.trade.findMany({
        where: { createdAt: { gte: tableStartUtc, lte: tableEndUtc } },
        orderBy: { createdAt: "desc" },
        take: 500,
        select: {
          id: true,
          symbol: true,
          side: true,
          realizedPnl: true,
          currency: true,
          source: true,
          createdAt: true,
          user: { select: { fullName: true, email: true } },
        },
      }),
      prisma.paymentTransaction.findMany({
        where: { createdAt: { gte: tableStartUtc, lte: tableEndUtc } },
        orderBy: { createdAt: "desc" },
        take: 150,
        select: {
          id: true,
          amount: true,
          currency: true,
          plan: true,
          billingCycle: true,
          status: true,
          createdAt: true,
          user: { select: { fullName: true, email: true } },
        },
      }),
      prisma.user.findMany({
        where: { createdAt: { gte: tableStartUtc, lte: tableEndUtc } },
        orderBy: { createdAt: "desc" },
        take: 150,
        select: {
          id: true,
          fullName: true,
          email: true,
          isVerifiedTrader: true,
          createdAt: true,
        },
      }),
      prisma.supportTicket.findMany({
        where: { createdAt: { gte: tableStartUtc, lte: tableEndUtc } },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          subject: true,
          status: true,
          userId: true,
          createdAt: true,
        },
      }),
      prisma.userFeedback.findMany({
        where: { createdAt: { gte: tableStartUtc, lte: tableEndUtc } },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          type: true,
          title: true,
          status: true,
          userName: true,
          userEmail: true,
          createdAt: true,
        },
      }),
      prisma.dailyJournal.findMany({
        where: { updatedAt: { gte: tableStartUtc, lte: tableEndUtc } },
        orderBy: { updatedAt: "desc" },
        take: 100,
        select: {
          id: true,
          userId: true,
          date: true,
          updatedAt: true,
        },
      }),
    ]);

    // Build daily buckets
    const visitorMap = new Map<string, number>();
    for (const r of visitorRows) {
      visitorMap.set(r.day_key, Number(r.cnt || 0));
    }

    const signupMap = new Map<string, number>();
    const activeUserSets = new Map<string, Set<string>>();
    const ensureSet = (k: string) => {
      if (!activeUserSets.has(k)) activeUserSets.set(k, new Set());
      return activeUserSets.get(k)!;
    };

    for (const u of rangeUsers) {
      const k = toIstDayKey(u.createdAt);
      signupMap.set(k, (signupMap.get(k) || 0) + 1);
      ensureSet(k).add(u.id);
    }

    const tradeMap = new Map<string, number>();
    for (const t of rangeTrades) {
      const k = toIstDayKey(t.createdAt);
      tradeMap.set(k, (tradeMap.get(k) || 0) + 1);
      ensureSet(k).add(t.userId);
    }

    for (const j of rangeJournals) {
      const k = toIstDayKey(j.updatedAt);
      ensureSet(k).add(j.userId);
    }

    const paymentCountMap = new Map<string, number>();
    const revenueMap = new Map<string, number>();
    for (const p of rangePayments) {
      const k = toIstDayKey(p.createdAt);
      const amt = Number(p.amount || 0);
      const inr = (p.currency || "INR").toUpperCase() === "USD" ? amt * 86 : amt;
      paymentCountMap.set(k, (paymentCountMap.get(k) || 0) + 1);
      revenueMap.set(k, (revenueMap.get(k) || 0) + inr);
    }

    // Build continuous day list (capped at 366 days for safety)
    const dailySummary: Array<{
      date: string;
      label: string;
      fullDate: string;
      uniqueVisitors: number;
      newSignups: number;
      activeUsers: number;
      trades: number;
      paymentsCount: number;
      revenueInr: number;
    }> = [];

    let cursor = startKey;
    let safety = 0;
    while (cursor <= endKey && safety < 366) {
      const activeCount = activeUserSets.get(cursor)?.size || 0;
      const trackedVisitors = visitorMap.get(cursor) || 0;
      const newSignups = signupMap.get(cursor) || 0;
      dailySummary.push({
        date: cursor,
        label: formatShortLabel(cursor),
        fullDate: formatDayLabel(cursor),
        // Never report fewer unique visitors than distinct active/new users on that day
        uniqueVisitors: Math.max(trackedVisitors, activeCount, newSignups),
        newSignups,
        activeUsers: activeCount,
        trades: tradeMap.get(cursor) || 0,
        paymentsCount: paymentCountMap.get(cursor) || 0,
        revenueInr: Math.round(revenueMap.get(cursor) || 0),
      });
      cursor = addDaysToKey(cursor, 1);
      safety++;
    }

    const totals = dailySummary.reduce(
      (acc, d) => {
        acc.visitors += d.uniqueVisitors;
        acc.signups += d.newSignups;
        acc.trades += d.trades;
        acc.paymentsCount += d.paymentsCount;
        acc.revenueInr += d.revenueInr;
        if (d.activeUsers > 0 || d.uniqueVisitors > 0) acc.activeDays += 1;
        return acc;
      },
      { visitors: 0, signups: 0, trades: 0, paymentsCount: 0, revenueInr: 0, activeDays: 0 }
    );

    const journalUserIds = Array.from(new Set(tableJournals.map((j) => j.userId).filter(Boolean)));
    const journalUsers =
      journalUserIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: journalUserIds } },
            select: { id: true, fullName: true, email: true },
          })
        : [];
    const journalUserMap = new Map(journalUsers.map((u) => [u.id, u]));

    // Group concurrent trade logs (same user, IST day, source, currency, 10-min window)
    const groupedTradeActivities = (() => {
      const buckets = new Map<
        string,
        {
          id: string;
          user: string;
          email: string;
          source: string;
          currency: string;
          count: number;
          totalPnl: number;
          latestAt: Date;
          firstSymbol: string;
          firstSide: string;
        }
      >();
      for (const t of tableTrades) {
        const email = t.user?.email || "";
        const user = t.user?.fullName || email.split("@")[0] || "Trader";
        const source = (t.source || "manual").toUpperCase();
        const currency = (t.currency || "INR").toUpperCase() === "USD" ? "USD" : "INR";
        const dayKey = toIstDayKey(t.createdAt);
        const tenMinBucket = Math.floor(t.createdAt.getTime() / (10 * 60 * 1000));
        const key = `${email || user}|${dayKey}|${source}|${currency}|${tenMinBucket}`;
        const pnl = Number(t.realizedPnl || 0);
        const existing = buckets.get(key);
        if (existing) {
          existing.count += 1;
          existing.totalPnl += pnl;
          if (t.createdAt > existing.latestAt) existing.latestAt = t.createdAt;
        } else {
          buckets.set(key, {
            id: `trd-grp-${t.id}`,
            user,
            email,
            source,
            currency,
            count: 1,
            totalPnl: pnl,
            latestAt: t.createdAt,
            firstSymbol: t.symbol || "",
            firstSide: t.side || "TRADE",
          });
        }
      }
      return Array.from(buckets.values()).map((g) => {
        const sym = g.currency === "USD" ? "$" : "₹";
        const pnlText =
          g.totalPnl === 0
            ? "Breakeven"
            : `${g.totalPnl > 0 ? "+" : "-"}${sym}${Math.abs(g.totalPnl).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
        return {
          id: g.id,
          kind: "trades" as const,
          user: g.user,
          email: g.email,
          action: g.count === 1 ? `Logged ${g.firstSide} ${g.firstSymbol}` : `Logged ${g.count} trades`,
          detail: g.count === 1 ? pnlText : `Total P&L: ${pnlText}`,
          meta: g.count === 1 ? g.source : `${g.source} · ${g.count}`,
          status: g.totalPnl >= 0 ? ("positive" as const) : ("negative" as const),
          createdAt: g.latestAt.toISOString(),
        };
      });
    })();

    // Build unified activity log
    let activities = [
      ...groupedTradeActivities,
      ...tablePayments.map((p) => {
        const sym = (p.currency || "INR").toUpperCase() === "USD" ? "$" : "₹";
        return {
          id: `pay-${p.id}`,
          kind: "payments" as const,
          user: p.user?.fullName || p.user?.email?.split("@")[0] || "Trader",
          email: p.user?.email || "",
          action: `${p.plan.toUpperCase()} (${p.billingCycle}) payment`,
          detail: `${sym}${Number(p.amount || 0).toLocaleString("en-IN")}`,
          meta: (p.status || "pending").toUpperCase(),
          status: p.status === "captured" ? ("positive" as const) : ("warn" as const),
          createdAt: p.createdAt.toISOString(),
        };
      }),
      ...tableUsers.map((u) => ({
        id: `usr-${u.id}`,
        kind: "signups" as const,
        user: u.fullName || u.email.split("@")[0],
        email: u.email,
        action: u.isVerifiedTrader ? "New signup (verified)" : "New user signup",
        detail: "Account created",
        meta: "SIGNUP",
        status: "info" as const,
        createdAt: u.createdAt.toISOString(),
      })),
      ...tableFeedback.map((f) => ({
        id: `fb-${f.id}`,
        kind: "feedback" as const,
        user: f.userName || f.userEmail?.split("@")[0] || "User",
        email: f.userEmail || "",
        action: `${f.type} feedback`,
        detail: f.title || "",
        meta: (f.status || "open").toUpperCase(),
        status: "neutral" as const,
        createdAt: f.createdAt.toISOString(),
      })),
      ...tableTickets.map((t) => ({
        id: `tkt-${t.id}`,
        kind: "tickets" as const,
        user: "Support Ticket",
        email: t.userId.slice(0, 10),
        action: t.subject,
        detail: `Status: ${t.status}`,
        meta: (t.status || "OPEN").toUpperCase(),
        status: t.status === "OPEN" ? ("warn" as const) : ("neutral" as const),
        createdAt: t.createdAt.toISOString(),
      })),
      ...tableJournals.map((j) => {
        const ju = journalUserMap.get(j.userId);
        const rawIsoDay = j.date.toISOString().slice(0, 10);
        const isNotesSentinel = rawIsoDay === "1970-01-01";
        const isScreenshotsSentinel = rawIsoDay === "1970-01-02";
        return {
          id: `jrn-${j.id}`,
          kind: "journals" as const,
          user: ju?.fullName || ju?.email?.split("@")[0] || "Trader",
          email: ju?.email || "",
          action: isNotesSentinel
            ? "Updated notebook notes"
            : isScreenshotsSentinel
            ? "Updated study screenshots"
            : "Updated daily journal / plan",
          detail: isNotesSentinel || isScreenshotsSentinel
            ? `Date: ${toIstDayKey(j.updatedAt)}`
            : `Date: ${toIstDayKey(j.date)}`,
          meta: isNotesSentinel ? "NOTES" : isScreenshotsSentinel ? "SCREENSHOTS" : "JOURNAL",
          status: "info" as const,
          createdAt: j.updatedAt.toISOString(),
        };
      }),
    ];

    if (typeFilter !== "all") {
      activities = activities.filter((a) => a.kind === typeFilter);
    }

    if (search) {
      activities = activities.filter((a) =>
        `${a.user} ${a.email} ${a.action} ${a.detail} ${a.meta}`
          .toLowerCase()
          .includes(search)
      );
    }

    activities.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return NextResponse.json({
      range: { startKey, endKey, rangeParam },
      selectedDay: activeDayKey ? { date: activeDayKey, label: formatDayLabel(activeDayKey) } : null,
      totals,
      dailySummary,
      dailySummaryDesc: [...dailySummary].reverse(),
      activities: activities.slice(0, 300),
      totalActivityMatches: activities.length,
    });
  } catch (error: any) {
    console.error("Admin Activity History Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to load activity history" },
      { status: 500 }
    );
  }
}
