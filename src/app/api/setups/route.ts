import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const setups = await prisma.setup.findMany({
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
          },
          orderBy: { openedAt: "desc" },
          take: 20,
        },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(setups);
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
