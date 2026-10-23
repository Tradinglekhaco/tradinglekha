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
