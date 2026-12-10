import crypto from "crypto";

export interface ScreenshotUploadResult {
  url: string;
  publicId?: string;
  provider: "cloudinary" | "data_uri";
  format?: string;
  width?: number;
  height?: number;
}

/**
 * Resolves Cloudinary credentials from either individual environment variables
 * or standard CLOUDINARY_URL (e.g. cloudinary://API_KEY:API_SECRET@CLOUD_NAME)
 */
export function getCloudinaryConfig(): {
  isConfigured: boolean;
  cloudName?: string;
  apiKey?: string;
  apiSecret?: string;
} {
  let cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  let apiKey = process.env.CLOUDINARY_API_KEY;
  let apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (process.env.CLOUDINARY_URL) {
    try {
      const parsed = new URL(process.env.CLOUDINARY_URL);
      apiKey = parsed.username || apiKey;
      apiSecret = parsed.password || apiSecret;
      cloudName = parsed.hostname || cloudName;
    } catch {
      const match = process.env.CLOUDINARY_URL.match(/cloudinary:\/\/([^:]+):([^@]+)@(.+)/);
      if (match) {
        apiKey = match[1] || apiKey;
        apiSecret = match[2] || apiSecret;
        cloudName = match[3] || cloudName;
      }
    }
  }

  const isConfigured = Boolean(cloudName && apiKey && apiSecret);
  return { isConfigured, cloudName, apiKey, apiSecret };
}

/**
 * Uploads a trade screenshot image. If Cloudinary credentials are configured,
 * it uploads to Cloudinary via its official signed REST endpoint and returns the secure CDN URL.
 * If Cloudinary is not configured yet, it gracefully returns the compressed image data URI.
 */
export async function uploadTradeScreenshot(
  imageBase64OrDataUri: string,
  options: { folder?: string; tags?: string[]; preserveOriginalQuality?: boolean } = {}
): Promise<ScreenshotUploadResult> {
  const { isConfigured, cloudName, apiKey, apiSecret } = getCloudinaryConfig();

  // If Cloudinary is not yet configured, return data URI fallback safely
  if (!isConfigured || !cloudName || !apiKey || !apiSecret) {
    return {
      url: imageBase64OrDataUri,
      provider: "data_uri",
    };
  }

  try {
    const timestamp = Math.round(Date.now() / 1000);
    const folder = options.folder || "tradinglekha/trade_screenshots";
    const tags = options.tags?.join(",") || "tradinglekha,trade_screenshot";

    // Build signature string (parameters must be sorted alphabetically by key)
    const paramsToSign = `folder=${folder}&tags=${tags}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const formData = new FormData();
    formData.append("file", imageBase64OrDataUri);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", signature);
    formData.append("folder", folder);
    formData.append("tags", tags);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    let uploadResponse: Response;
    try {
      uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!uploadResponse.ok) {
      const errText = await uploadResponse.text().catch(() => "");
      console.warn("Cloudinary upload failed, falling back to data URI:", errText);
      return {
        url: imageBase64OrDataUri,
        provider: "data_uri",
      };
    }

    const data = await uploadResponse.json();
    const rawUrl: string = data.secure_url || data.url;
    const finalUrl = options.preserveOriginalQuality
      ? rawUrl
      : rawUrl.includes("/upload/") && !rawUrl.includes("/upload/f_auto")
        ? rawUrl.replace("/upload/", "/upload/f_auto,q_auto/")
        : rawUrl;
    return {
      url: finalUrl,
      publicId: data.public_id,
      provider: "cloudinary",
      format: data.format,
      width: data.width,
      height: data.height,
    };
  } catch (err) {
    console.warn("Error uploading to Cloudinary, falling back to data URI:", err);
    return {
      url: imageBase64OrDataUri,
      provider: "data_uri",
    };
  }
}

/**
 * Ensures any `data:image/...` URI is uploaded to Cloudinary under the user's own folder
 * before persisting to PostgreSQL. Non-data URLs are returned unchanged.
 */
export async function resolveUserImageUrl(
  userId: string,
  url: string | null | undefined,
  subFolder: "trades" | "study_screenshots" = "trades"
): Promise<string | null> {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("data:image/")) return trimmed;

  const res = await uploadTradeScreenshot(trimmed, {
    folder: `tradinglekha/user_${userId}/${subFolder}`,
    tags: ["user_upload", subFolder === "trades" ? "trade_screenshot" : "study_screenshot"],
  });
  return res.url;
}

/**
 * Resolves a trade's primary `screenshotUrl` and optional `screenshotUrls` array to Cloudinary URLs,
 * deduplicating identical data URIs within the same trade so each image is uploaded at most once.
 */
export async function resolveTradeScreenshots(
  userId: string,
  screenshotUrl: string | null | undefined,
  screenshotUrls?: unknown
): Promise<{ screenshotUrl: string | null; screenshotUrls?: string[] }> {
  const perTradeCache = new Map<string, string>();

  const resolveOne = async (raw: string | null | undefined): Promise<string | null> => {
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (!trimmed.startsWith("data:image/")) return trimmed;
    const cached = perTradeCache.get(trimmed);
    if (cached) return cached;
    const uploaded = await resolveUserImageUrl(userId, trimmed, "trades");
    if (uploaded) perTradeCache.set(trimmed, uploaded);
    return uploaded;
  };

  const resolvedPrimary = await resolveOne(screenshotUrl);
  let resolvedList: string[] | undefined;
  if (Array.isArray(screenshotUrls)) {
    const out: string[] = [];
    for (const item of screenshotUrls) {
      if (typeof item === "string") {
        const u = await resolveOne(item);
        if (u && !out.includes(u)) out.push(u);
      }
    }
    resolvedList = out;
  }

  return { screenshotUrl: resolvedPrimary, screenshotUrls: resolvedList };
}
