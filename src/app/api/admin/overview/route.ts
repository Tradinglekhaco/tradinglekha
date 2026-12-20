import { NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { getCloudinaryConfig } from "@/lib/screenshots/upload-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const now = new Date();
    const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
    const toIstDayKey = (date: Date) =>
      new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
    const istNow = new Date(now.getTime() + IST_OFFSET_MS);
    const todayIstKey = toIstDayKey(now);
    const startOfToday = new Date(
      Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()) - IST_OFFSET_MS
    );
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgoIstKey = toIstDayKey(thirtyDaysAgo);

    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - dbStart;

    const [
      countsRows,
      activeSubscriptions,
      capturedTransactions,
      recentUsers,
      recentPayments,
      recentTradesForActivity,
      recentFeedback,
      recentTickets,
      recentTradesForChart,
      recentUsersForChart,
      visitorRows,
    ] = await Promise.all([
      prisma.$queryRaw<
        Array<{
          total_users: number;
          new_users_today: number;
          new_users_7d: number;
          new_users_30d: number;
          verified_users: number;
          banned_users: number;
          total_trades: number;
          trades_today: number;
          trades_last_30d: number;
          pending_refunds: number;
          open_tickets: number;
          flagged_users_count: number;
          waitlist_count: number;
          broker_connections_count: number;
          dau: number;
          mau: number;
        }>
      >`
        SELECT
          (SELECT COUNT(*)::int FROM users) AS total_users,
          (SELECT COUNT(*)::int FROM users WHERE created_at >= ${startOfToday}) AS new_users_today,
          (SELECT COUNT(*)::int FROM users WHERE created_at >= ${sevenDaysAgo}) AS new_users_7d,
          (SELECT COUNT(*)::int FROM users WHERE created_at >= ${thirtyDaysAgo}) AS new_users_30d,
          (SELECT COUNT(*)::int FROM users WHERE is_verified_trader = true) AS verified_users,
          (SELECT COUNT(*)::int FROM users WHERE is_banned = true) AS banned_users,
          (SELECT COUNT(*)::int FROM trades) AS total_trades,
          (SELECT COUNT(*)::int FROM trades WHERE created_at >= ${startOfToday}) AS trades_today,
          (SELECT COUNT(*)::int FROM trades WHERE created_at >= ${thirtyDaysAgo}) AS trades_last_30d,
          (SELECT COUNT(*)::int FROM refund_requests WHERE status = 'under_review') AS pending_refunds,
          (SELECT COUNT(*)::int FROM support_tickets WHERE status = 'OPEN') AS open_tickets,
          (SELECT COUNT(*)::int FROM leaderboard_flagged_users) AS flagged_users_count,
          (SELECT COUNT(*)::int FROM waitlist) AS waitlist_count,
          (SELECT COUNT(*)::int FROM broker_connections WHERE status = 'CONNECTED') AS broker_connections_count,
          (
            SELECT COUNT(DISTINCT uid)::int FROM (
              SELECT user_id AS uid FROM trades WHERE created_at >= ${startOfToday}
              UNION
              SELECT user_id AS uid FROM daily_journals WHERE updated_at >= ${startOfToday}
              UNION
              SELECT user_id AS uid FROM discipline_rules WHERE created_at >= ${startOfToday}
              UNION
              SELECT user_id AS uid FROM support_tickets WHERE created_at >= ${startOfToday} AND user_id IS NOT NULL
              UNION
              SELECT user_id AS uid FROM user_feedback WHERE created_at >= ${startOfToday} AND user_id IS NOT NULL
              UNION
              SELECT id AS uid FROM users WHERE created_at >= ${startOfToday}
            ) d
          ) AS dau,
          (
            SELECT COUNT(DISTINCT uid)::int FROM (
              SELECT user_id AS uid FROM trades WHERE created_at >= ${thirtyDaysAgo}
              UNION
              SELECT user_id AS uid FROM daily_journals WHERE updated_at >= ${thirtyDaysAgo}
              UNION
              SELECT user_id AS uid FROM discipline_rules WHERE created_at >= ${thirtyDaysAgo}
              UNION
              SELECT user_id AS uid FROM support_tickets WHERE created_at >= ${thirtyDaysAgo} AND user_id IS NOT NULL
              UNION
              SELECT user_id AS uid FROM user_feedback WHERE created_at >= ${thirtyDaysAgo} AND user_id IS NOT NULL
              UNION
              SELECT id AS uid FROM users WHERE created_at >= ${thirtyDaysAgo}
            ) m
          ) AS mau
      `,
      prisma.userSubscription.findMany({
        where: { status: "active" },
        select: { userId: true, planType: true },
      }),
      prisma.paymentTransaction.findMany({
        where: { status: "captured" },
        select: { amount: true, currency: true, plan: true, createdAt: true },
      }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, fullName: true, email: true, createdAt: true, isVerifiedTrader: true },
      }),
      prisma.paymentTransaction.findMany({
        where: { status: "captured" },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          amount: true,
          currency: true,
          plan: true,
          billingCycle: true,
          createdAt: true,
          user: { select: { fullName: true, email: true } },
        },
      }),
      prisma.trade.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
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
      prisma.userFeedback.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          type: true,
          title: true,
          createdAt: true,
          userEmail: true,
          userName: true,
        },
      }),
      prisma.supportTicket.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, subject: true, status: true, createdAt: true, userId: true },
      }),
      prisma.trade.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true, source: true },
      }),
      prisma.user.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true },
      }),
      prisma.$queryRaw<Array<{ day_key: string; cnt: number }>>`
        SELECT day_key, COUNT(*)::int AS cnt
        FROM daily_unique_visitors
        WHERE day_key >= ${thirtyDaysAgoIstKey}
        GROUP BY day_key
      `.catch(() => [] as Array<{ day_key: string; cnt: number }>),
    ]);

    const c = countsRows[0];
    const totalUsers = c?.total_users ?? 0;
    const newUsersToday = c?.new_users_today ?? 0;
    const newUsers7d = c?.new_users_7d ?? 0;
    const newUsers30d = c?.new_users_30d ?? 0;
    const verifiedUsers = c?.verified_users ?? 0;
    const bannedUsers = c?.banned_users ?? 0;
    const totalTrades = c?.total_trades ?? 0;
    const tradesToday = c?.trades_today ?? 0;
    const tradesLast30d = c?.trades_last_30d ?? 0;
    const pendingRefunds = c?.pending_refunds ?? 0;
    const openTickets = c?.open_tickets ?? 0;
    const flaggedUsersCount = c?.flagged_users_count ?? 0;
    const waitlistCount = c?.waitlist_count ?? 0;
    const brokerConnectionsCount = c?.broker_connections_count ?? 0;
    const dau = c?.dau ?? 0;
    const mau = c?.mau ?? 0;

    // Tier distribution (unique active paid users)
    const userTierMap = new Map<string, "pro" | "premium">();
    for (const sub of activeSubscriptions) {
      const raw = (sub.planType || "").toLowerCase().trim();
      const mapped = raw === "premium" || raw === "yearly" ? "premium" : raw === "pro" || raw === "monthly" ? "pro" : null;
      if (mapped) {
        if (mapped === "premium" || !userTierMap.has(sub.userId)) {
          userTierMap.set(sub.userId, mapped);
        }
      }
    }

    let proUsers = 0;
    let premiumUsers = 0;
    userTierMap.forEach((tier) => {
      if (tier === "premium") premiumUsers++;
      else proUsers++;
    });
    const basicUsers = Math.max(0, totalUsers - proUsers - premiumUsers);

    // Revenue metrics (INR base)
    let totalRevenueInr = 0;
    let revenue30dInr = 0;
    let revenue7dInr = 0;
    const revenueByDay = new Map<string, number>();

    for (const tx of capturedTransactions) {
      const amt = Number(tx.amount || 0);
      const inrAmt = (tx.currency || "INR").toUpperCase() === "USD" ? amt * 86 : amt;
      totalRevenueInr += inrAmt;
      if (tx.createdAt >= thirtyDaysAgo) {
        revenue30dInr += inrAmt;
        const dayKey = toIstDayKey(tx.createdAt);
        revenueByDay.set(dayKey, (revenueByDay.get(dayKey) || 0) + inrAmt);
      }
      if (tx.createdAt >= sevenDaysAgo) {
        revenue7dInr += inrAmt;
      }
    }

    // Trade ingestion source breakdown (30d)
    const sourceCounts = { manual: 0, csv: 0, ocr: 0, broker: 0 };
    const tradesByDay = new Map<string, number>();
    for (const t of recentTradesForChart) {
      const dayKey = toIstDayKey(t.createdAt);
      tradesByDay.set(dayKey, (tradesByDay.get(dayKey) || 0) + 1);

      const src = (t.source || "manual").toLowerCase();
      if (src.includes("csv")) sourceCounts.csv++;
      else if (src.includes("ocr") || src.includes("ai")) sourceCounts.ocr++;
      else if (src.includes("broker") || src.includes("webhook") || src.includes("sync")) sourceCounts.broker++;
      else sourceCounts.manual++;
    }

    const usersByDay = new Map<string, number>();
    for (const u of recentUsersForChart) {
      const dayKey = toIstDayKey(u.createdAt);
      usersByDay.set(dayKey, (usersByDay.get(dayKey) || 0) + 1);
    }

    const visitorsByDay = new Map<string, number>();
    for (const row of visitorRows) {
      visitorsByDay.set(row.day_key, Number(row.cnt || 0));
    }

    // Build continuous 30-day chart array (IST calendar days)
    // Unique visitors can never be lower than distinct signups/active users on that day
    // (historic days prior to visitor-tracker deployment fall back to that lower bound).
    let uniqueVisitors30d = 0;
    const dailySeries = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = toIstDayKey(d);
      const istDisplay = new Date(d.getTime() + IST_OFFSET_MS);
      const label = istDisplay.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      });
      const dayUsers = usersByDay.get(key) || 0;
      const dayTracked = visitorsByDay.get(key) || 0;
      const dayVisitors = Math.max(dayTracked, dayUsers);
      uniqueVisitors30d += dayVisitors;
      dailySeries.push({
        date: key,
        label,
        users: dayUsers,
        visitors: dayVisitors,
        trades: tradesByDay.get(key) || 0,
        revenue: Math.round(revenueByDay.get(key) || 0),
      });
    }
    const uniqueVisitorsToday = Math.max(visitorsByDay.get(todayIstKey) || 0, dau, newUsersToday);

    // Merge live recent activity stream (payments, logged trades, signups, feedback, support tickets)
    const activityStream = [
      ...recentPayments.map((p) => ({
        id: `pay-${p.id}`,
        user: p.user?.fullName || p.user?.email || "Trader",
        email: p.user?.email || "",
        event: `Paid ${p.plan.toUpperCase()} (${p.billingCycle}) — ${p.currency === "USD" ? "$" : "₹"}${Number(p.amount).toLocaleString("en-IN")}`,
        createdAt: p.createdAt.toISOString(),
        type: "success" as const,
      })),
      ...(() => {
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
        for (const t of recentTradesForActivity) {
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
          const pnlStr =
            g.totalPnl === 0
              ? "Breakeven"
              : `${g.totalPnl > 0 ? "+" : "-"}${sym}${Math.abs(g.totalPnl).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
          return {
            id: g.id,
            user: g.user,
            email: g.email,
            event:
              g.count === 1
                ? `Logged ${g.firstSide} ${g.firstSymbol} (${pnlStr} · ${g.source})`
                : `Logged ${g.count} trades (Total P&L: ${pnlStr} · ${g.source})`,
            createdAt: g.latestAt.toISOString(),
            type: g.totalPnl >= 0 ? ("success" as const) : ("warn" as const),
          };
        });
      })(),
      ...recentUsers.map((u) => ({
        id: `usr-${u.id}`,
        user: u.fullName || u.email.split("@")[0],
        email: u.email,
        event: u.isVerifiedTrader ? "Signed up & verified trader" : "New user signup",
        createdAt: u.createdAt.toISOString(),
        type: "info" as const,
      })),
      ...recentFeedback.map((f) => ({
        id: `fb-${f.id}`,
        user: f.userName || f.userEmail?.split("@")[0] || "User",
        email: f.userEmail || "",
        event: `Feedback (${f.type}): ${(f.title || "").slice(0, 60)}`,
        createdAt: f.createdAt.toISOString(),
        type: "neutral" as const,
      })),
      ...recentTickets.map((t) => ({
        id: `tkt-${t.id}`,
        user: `Support Ticket (${t.status})`,
        email: t.userId.slice(0, 8),
        event: t.subject,
        createdAt: t.createdAt.toISOString(),
        type: t.status === "OPEN" ? ("warn" as const) : ("neutral" as const),
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 15);

    const cloudinary = getCloudinaryConfig();

    return NextResponse.json({
      kpis: {
        totalUsers,
        newUsersToday,
        newUsers7d,
        newUsers30d,
        verifiedUsers,
        bannedUsers,
        totalTrades,
        tradesToday,
        tradesLast30d,
        paidUsers: proUsers + premiumUsers,
        proUsers,
        premiumUsers,
        basicUsers,
        totalRevenueInr: Math.round(totalRevenueInr),
        revenue30dInr: Math.round(revenue30dInr),
        revenue7dInr: Math.round(revenue7dInr),
        pendingActions: pendingRefunds + openTickets + flaggedUsersCount,
        pendingRefunds,
        openTickets,
        flaggedUsersCount,
        waitlistCount,
        brokerConnectionsCount,
        dau,
        mau,
        uniqueVisitorsToday,
        uniqueVisitors30d,
      },
      dailySeries,
      tierDistribution: [
        { name: "Basic (Free)", value: basicUsers, color: "#71717a" },
        { name: "Pro", value: proUsers, color: "#3b82f6" },
        { name: "Premium", value: premiumUsers, color: "#10b981" },
      ],
      ingestionBreakdown: [
        { name: "Manual", value: sourceCounts.manual, color: "#10b981" },
        { name: "CSV Import", value: sourceCounts.csv, color: "#3b82f6" },
        { name: "AI OCR", value: sourceCounts.ocr, color: "#a855f7" },
        { name: "Broker Sync", value: sourceCounts.broker, color: "#f59e0b" },
      ],
      activityStream,
      systemHealth: {
        dbLatencyMs,
        services: [
          { name: "PostgreSQL Database Pool", configured: true, detail: `${dbLatencyMs}ms ping` },
          { name: "Supabase Auth & OTP", configured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY), detail: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ? "Connected" : "Anon key missing" },
          { name: "Cloudinary Screenshot CDN", configured: cloudinary.isConfigured, detail: cloudinary.isConfigured ? "Active CDN" : "Data-URI fallback" },
          { name: "Razorpay Billing Gateway", configured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET), detail: Boolean(process.env.RAZORPAY_KEY_ID) ? "Live keys set" : "Missing keys" },
          { name: "Gemini Vision AI (OCR)", configured: Boolean(process.env.GEMINI_API_KEY), detail: Boolean(process.env.GEMINI_API_KEY) ? "Active" : "Missing key" },
        ],
      },
    });
  } catch (error: any) {
    console.error("Admin Overview Error:", error);
    return NextResponse.json({ error: error?.message || "Failed to load admin overview" }, { status: 500 });
  }
}
