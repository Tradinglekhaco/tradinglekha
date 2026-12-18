import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rules = await prisma.disciplineRule.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(rules);
  } catch (err: any) {
    console.error("GET /api/user/rules error:", err);
    return NextResponse.json({ error: "Failed to load discipline rules" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { text } = body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }
    const cleanText = text.trim();
    if (cleanText.length > 160) {
      return NextResponse.json({ error: "Discipline rules are limited to 160 characters." }, { status: 400 });
    }

    const rule = await prisma.disciplineRule.create({
      data: {
        userId: user.id,
        text: cleanText,
      },
    });

    return NextResponse.json(rule);
  } catch (err: any) {
    console.error("POST /api/user/rules error:", err);
    return NextResponse.json({ error: "Failed to create discipline rule" }, { status: 500 });
  }
}
