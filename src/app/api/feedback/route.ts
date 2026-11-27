import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set(["SUGGESTION", "REPORT"]);

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const rawType = typeof body.type === "string" ? body.type.trim().toUpperCase() : "SUGGESTION";
    const type = ALLOWED_TYPES.has(rawType) ? rawType : "SUGGESTION";
    const category =
      typeof body.category === "string" && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : type === "REPORT"
        ? "Bug"
        : "Feature";
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 200) : "";
    const description =
      typeof body.description === "string" ? body.description.trim().slice(0, 4000) : "";
    const secondaryText =
      typeof body.secondaryText === "string" && body.secondaryText.trim()
        ? body.secondaryText.trim().slice(0, 2000)
        : null;
    const screenshotUrls = Array.isArray(body.screenshotUrls)
      ? body.screenshotUrls
          .filter((u: unknown) => typeof u === "string" && u.length > 0 && u.length < 1_500_000)
          .slice(0, 4)
      : [];
    const pageUrl =
      typeof body.pageUrl === "string" && body.pageUrl.trim()
        ? body.pageUrl.trim().slice(0, 500)
        : null;

    if (!title || !description) {
      return NextResponse.json(
        { error: "Title and details are required." },
        { status: 400 }
      );
    }

    const created = await prisma.userFeedback.create({
      data: {
        userId: user.id,
        userEmail: user.email || null,
        userName: user.fullName || user.username || null,
        type,
        category,
        title,
        description,
        secondaryText,
        screenshotUrls,
        pageUrl,
        status: "OPEN",
      },
    });

    return NextResponse.json({ success: true, feedback: created }, { status: 201 });
  } catch (err) {
    console.error("Feedback POST error:", err);
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const items = await prisma.userFeedback.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    return NextResponse.json({ feedback: items });
  } catch (err) {
    console.error("Feedback GET error:", err);
    return NextResponse.json({ error: "Failed to load feedback" }, { status: 500 });
  }
}
