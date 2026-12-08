import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { uploadTradeScreenshot, getCloudinaryConfig } from "@/lib/screenshots/upload-service";

export async function POST(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const config = getCloudinaryConfig();
    if (!config.isConfigured) {
      return NextResponse.json(
        { error: "Cloudinary is not configured in environment variables." },
        { status: 500 }
      );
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
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    const result = await uploadTradeScreenshot(imageBase64OrUri, {
      folder: "tradinglekha/collage",
      tags: ["admin_collage", "landing_showcase"],
      preserveOriginalQuality: true,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Admin collage upload error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to upload to Cloudinary" },
      { status: 500 }
    );
  }
}
