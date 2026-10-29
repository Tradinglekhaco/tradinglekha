import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { uploadTradeScreenshot, getCloudinaryConfig } from "@/lib/screenshots/upload-service";

export async function GET() {
  const config = getCloudinaryConfig();
  return NextResponse.json({
    cloudinaryConfigured: config.isConfigured,
    cloudName: config.cloudName ? `${config.cloudName.slice(0, 3)}***` : null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") || "";

    let imageBase64OrUri = "";

    if (contentType.includes("application/json")) {
      const body = await req.json();
      imageBase64OrUri = body.imageBase64 || body.image || body.dataUri || "";
    } else if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      if (file) {
        const buffer = await file.arrayBuffer();
        const base64 = Buffer.from(buffer).toString("base64");
        const mime = file.type || "image/png";
        imageBase64OrUri = `data:${mime};base64,${base64}`;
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
