import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const accountParam = req.nextUrl.searchParams.get("account")?.trim() || "";
  const hasAccountFilter =
    Boolean(accountParam) &&
    accountParam.toLowerCase() !== "all" &&
    accountParam.toLowerCase() !== "consolidated";

  try {
    const [setups, userAccounts] = await Promise.all([
      prisma.setup.findMany({
        where: { userId: user.id },
        include: {
          trades: {
            select: {
              id: true,
              symbol: true,
              side: true,
              realizedPnl: true,
              openedAt: true,
              status: true,
              accountId: true,
              tradeMetadata: true,
              account: { select: { id: true, name: true } },
            },
            orderBy: { openedAt: "desc" },
            ...(hasAccountFilter ? {} : { take: 20 }),
          },
        },
        orderBy: { name: "asc" },
      }),
      hasAccountFilter
        ? prisma.account.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: "asc" },
            select: { id: true, name: true },
          })
        : Promise.resolve([]),
    ]);

    if (!hasAccountFilter) {
      return NextResponse.json(setups);
    }

    const resolveTradeAccountCategory = (t: any): string => {
      if (userAccounts[0] && t.accountId === userAccounts[0].id) return "profile_1";
      if (userAccounts[1] && t.accountId === userAccounts[1].id) return "profile_2";
      if (userAccounts[2] && t.accountId === userAccounts[2].id) return "profile_3";

      const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;
      const rawMeta = String(meta.accountCategory || meta.accountId || "").toLowerCase();
      if (rawMeta === "profile_2" || rawMeta === "secondary") return "profile_2";
      if (rawMeta === "profile_3" || rawMeta === "additional" || rawMeta === "other") return "profile_3";
      if (rawMeta === "profile_1" || rawMeta === "primary") return "profile_1";

      const accName = String(t.account?.name || "").toLowerCase();
      if (accName.includes("secondary")) return "profile_2";
      if (accName.includes("gold") || accName.includes("additional") || accName.includes("commodity")) return "profile_3";
      return "profile_1";
    };

    const targetNorm = accountParam.toLowerCase();
    const filteredSetups = setups
      .map((setup) => {
        const matchingTrades = setup.trades.filter((t) => {
          const cat = resolveTradeAccountCategory(t);
          return cat === targetNorm || (t.accountId && t.accountId.toLowerCase() === targetNorm);
        });
        return {
          ...setup,
          trades: matchingTrades.slice(0, 20),
        };
      })
      .filter((setup) => setup.trades.length > 0);

    return NextResponse.json(filteredSetups);
  } catch (error) {
    console.error("GET /api/setups error:", error);
    return NextResponse.json({ error: "Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { name, description } = body;
    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Setup name is required" }, { status: 400 });
    }

    const nameTrimmed = name.trim();
    if (nameTrimmed.length > 60) {
      return NextResponse.json({ error: "Setup name is limited to 60 characters." }, { status: 400 });
    }
    const nameNormalized = nameTrimmed.toLowerCase();

    // Check if exists
    let existing = await prisma.setup.findFirst({
      where: { userId: user.id, nameNormalized },
    });

    if (existing) {
      return NextResponse.json(existing);
    }

    const tier = String((user as any).tier || ((user as any).isPremium ? "premium" : (user as any).isPro ? "pro" : "basic")).toLowerCase();
    const maxSetups = tier === "premium" ? 40 : tier === "pro" ? 10 : 1;
    const currentCount = await prisma.setup.count({ where: { userId: user.id } });
    if (currentCount >= maxSetups) {
      const msg =
        tier === "premium"
          ? "Fair-use cap of 40 playbook setups reached on Premium."
          : tier === "pro"
          ? "Pro plan allows up to 10 playbook setups. Upgrade to Premium for unlimited* setups."
          : "Essential plan allows up to 1 playbook setup. Upgrade to Pro (10 setups) or Premium (Unlimited*).";
      return NextResponse.json({ error: msg }, { status: 403 });
    }

    const created = await prisma.setup.create({
      data: {
        userId: user.id,
        name: nameTrimmed,
        nameNormalized,
        description: description || null,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST /api/setups error:", error);
    return NextResponse.json({ error: "Failed to create setup" }, { status: 500 });
  }
}
