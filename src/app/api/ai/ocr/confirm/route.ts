import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { logId, correctedData, tradeId } = await req.json();

    if (!logId || !correctedData) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const log = await prisma.aiExtractionLog.update({
      where: { id: logId },
      data: {
        correctedData,
        tradeId
      }
    });

    return NextResponse.json({ message: "Correction logged successfully", log });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
