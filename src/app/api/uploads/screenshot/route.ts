import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { uploadTradeScreenshot, getCloudinaryConfig } from "@/lib/screenshots/upload-service";
import {
  countUserMonthlyScreenshots,
  ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT,
  getMonthKey,
} from "@/lib/screenshots/quota";

export async function GET(req: NextRequest) {
  const config = getCloudinaryConfig();
  const checkQuota = req.nextUrl.searchParams.get("check") === "1";

  if (!checkQuota) {
    return NextResponse.json({
      cloudinaryConfigured: config.isConfigured,
      cloudName: config.cloudName ? `${config.cloudName.slice(0, 3)}***` : null,
    });
  }

  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tier = String((user as any).tier || "basic").toLowerCase();
  const monthKey = getMonthKey(req.nextUrl.searchParams.get("month"));
  if (tier === "basic") {
    const { total, tradeScreenshots, studyScreenshots } = await countUserMonthlyScreenshots(
      user.id,
      monthKey
    );
    return NextResponse.json({
      tier,
      monthKey,
      limit: ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT,
      used: total,
      tradeScreenshots,
      studyScreenshots,
      remaining: Math.max(0, ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT - total),
      exceeded: total >= ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT,
    });
  }

  return NextResponse.json({
    tier,
    monthKey,
    limit: null,
    used: 0,
    remaining: null,
    exceeded: false,
  });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tier = String((user as any).tier || "basic").toLowerCase();
    const contentType = req.headers.get("content-type") || "";

    let imageBase64OrUri = "";
    let monthInput: string | null = null;

    if (contentType.includes("application/json")) {
      const body = await req.json();
      imageBase64OrUri = body.imageBase64 || body.image || body.dataUri || "";
      monthInput = body.month || body.entryDate || null;
    } else if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      monthInput = (formData.get("month") as string | null) || null;
      if (file) {
        const buffer = await file.arrayBuffer();
        const base64 = Buffer.from(buffer).toString("base64");
        const mime = file.type || "image/png";
        imageBase64OrUri = `data:${mime};base64,${base64}`;
      }
    }

    if (tier === "basic") {
      const monthKey = getMonthKey(monthInput);
      const { total } = await countUserMonthlyScreenshots(user.id, monthKey);
      if (total >= ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT) {
        const errorMsg =
          total > ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT
            ? `You have exceeded your Essential monthly limit of ${ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT} screenshots (${total}/${ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT} used across trades & study). Upgrade to Pro to unlock more.`
            : `Essential plan allows up to ${ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT} screenshots per month (${total}/${ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT} used across trades & study). Upgrade to Pro to unlock more.`;
        return NextResponse.json(
          {
            error: errorMsg,
            code: "SCREENSHOT_LIMIT_REACHED",
            used: total,
            limit: ESSENTIAL_MONTHLY_SCREENSHOT_LIMIT,
          },
          { status: 403 }
        );
      }
    }

    if (!imageBase64OrUri) {
      return NextResponse.json({ error: "No image payload provided" }, { status: 400 });
    }

    const result = await uploadTradeScreenshot(imageBase64OrUri, {
      folder: `tradinglekha/user_${user.id}/trades`,
      tags: ["user_upload", "trade_screenshot"],
    });

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Screenshot upload route error:", err);
    return NextResponse.json(
      { error: "Failed to upload screenshot: " + (err?.message || "Unknown error") },
      { status: 500 }
    );
  }
}
