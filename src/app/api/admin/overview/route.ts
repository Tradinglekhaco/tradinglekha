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
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - dbStart;

    const [
      totalUsers,
      newUsers7d,
      newUsers30d,
      verifiedUsers,
      bannedUsers,
      totalTrades,
      tradesToday,
      tradesLast30d,
      activeSubscriptions,
      capturedTransactions,
      pendingRefunds,
      openTickets,
      flaggedUsersCount,
      waitlistCount,
      brokerConnectionsCount,
      recentUsers,
      recentPayments,
      recentTickets,
      recentTradesForChart,
      recentUsersForChart,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.user.count({ where: { isVerifiedTrader: true } }),
      prisma.user.count({ where: { isBanned: true } }),
      prisma.trade.count(),
      prisma.trade.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.trade.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.userSubscription.findMany({
        where: { status: "active" },
        select: { userId: true, planType: true },
      }),
      prisma.paymentTransaction.findMany({
        where: { status: "captured" },
        select: { amount: true, currency: true, plan: true, createdAt: true },
      }),
      prisma.refundRequest.count({ where: { status: "under_review" } }),
      prisma.supportTicket.count({ where: { status: "OPEN" } }),
      prisma.leaderboardFlaggedUser.count(),
      prisma.waitlist.count(),
      prisma.brokerConnection.count({ where: { status: "CONNECTED" } }),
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
    ]);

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
        const dayKey = tx.createdAt.toISOString().slice(0, 10);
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
      const dayKey = t.createdAt.toISOString().slice(0, 10);
      tradesByDay.set(dayKey, (tradesByDay.get(dayKey) || 0) + 1);

      const src = (t.source || "manual").toLowerCase();
      if (src.includes("csv")) sourceCounts.csv++;
      else if (src.includes("ocr") || src.includes("ai")) sourceCounts.ocr++;
      else if (src.includes("broker") || src.includes("webhook") || src.includes("sync")) sourceCounts.broker++;
      else sourceCounts.manual++;
    }

    const usersByDay = new Map<string, number>();
    for (const u of recentUsersForChart) {
      const dayKey = u.createdAt.toISOString().slice(0, 10);
      usersByDay.set(dayKey, (usersByDay.get(dayKey) || 0) + 1);
    }

    // Build continuous 30-day chart array
    const dailySeries = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      dailySeries.push({
        date: key,
        label,
        users: usersByDay.get(key) || 0,
        trades: tradesByDay.get(key) || 0,
        revenue: Math.round(revenueByDay.get(key) || 0),
      });
    }

    // Merge recent activity stream
    const activityStream = [
      ...recentPayments.map((p) => ({
        id: `pay-${p.id}`,
        user: p.user?.fullName || p.user?.email || "Trader",
        email: p.user?.email || "",
        event: `Captured ${p.plan.toUpperCase()} (${p.billingCycle}) payment — ${p.currency === "USD" ? "$" : "₹"}${Number(p.amount).toLocaleString("en-IN")}`,
        createdAt: p.createdAt.toISOString(),
        type: "success" as const,
      })),
      ...recentUsers.map((u) => ({
        id: `usr-${u.id}`,
        user: u.fullName || u.email.split("@")[0],
        email: u.email,
        event: u.isVerifiedTrader ? "Registered & verified trader" : "New account registered",
        createdAt: u.createdAt.toISOString(),
        type: "info" as const,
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
      .slice(0, 8);

    const cloudinary = getCloudinaryConfig();

    return NextResponse.json({
      kpis: {
        totalUsers,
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
