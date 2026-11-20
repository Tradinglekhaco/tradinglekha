import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const tier = searchParams.get("tier")?.trim().toLowerCase() || "all";
    const status = searchParams.get("status")?.trim().toLowerCase() || "all";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    if (status === "banned" || status === "suspended") {
      where.isBanned = true;
    } else if (status === "active") {
      where.isBanned = false;
    } else if (status === "verified") {
      where.isVerifiedTrader = true;
    } else if (status === "unverified") {
      where.isVerifiedTrader = false;
    }

    if (tier !== "all") {
      if (tier === "pro") {
        where.subscriptions = {
          some: {
            status: "active",
            planType: { in: ["pro", "monthly"] },
          },
        };
      } else if (tier === "premium") {
        where.subscriptions = {
          some: {
            status: "active",
            planType: { in: ["premium", "yearly"] },
          },
        };
      } else if (tier === "basic" || tier === "free") {
        where.subscriptions = {
          none: {
            status: "active",
            planType: { in: ["pro", "premium", "monthly", "yearly"] },
          },
        };
      }
    }

    const [total, dbUsers] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          disciplineScore: true,
          defaultCurrency: true,
          isVerifiedTrader: true,
          isBanned: true,
          banReason: true,
          createdAt: true,
          subscriptions: {
            where: { status: "active" },
            orderBy: { createdAt: "desc" },
            select: { planType: true },
            take: 1,
          },
          _count: {
            select: { trades: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    const formattedUsers = dbUsers.map((u) => {
      const activeSub = u.subscriptions?.[0];
      const rawPlan = (activeSub?.planType || "").toLowerCase().trim();
      const userTier: "basic" | "pro" | "premium" =
        rawPlan === "premium" || rawPlan === "yearly"
          ? "premium"
          : rawPlan === "pro" || rawPlan === "monthly"
          ? "pro"
          : "basic";

      return {
        id: u.id,
        name: u.fullName || u.email.split("@")[0] || "Trader",
        email: u.email,
        role: u.role || "trader",
        tier: userTier,
        isVerifiedTrader: Boolean(u.isVerifiedTrader),
        isBanned: Boolean(u.isBanned),
        banReason: u.banReason || null,
        totalTrades: (u as any)._count?.trades ?? (Array.isArray((u as any).trades) ? (u as any).trades.length : 0),
        disciplineScore: u.disciplineScore ?? 50,
        currency: u.defaultCurrency || "USD",
        createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : (u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString()),
      };
    });

    return NextResponse.json({
      success: true,
      users: formattedUsers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: any) {
    console.error("Admin Users GET Error:", err);
    return NextResponse.json({ error: "Failed to fetch users", details: err?.message }, { status: 500 });
  }
}
