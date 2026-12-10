import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import pg from "pg";

const { Client } = pg;

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const rootDir = process.cwd();
loadEnvFile(path.join(rootDir, ".env.local"));
loadEnvFile(path.join(rootDir, ".env"));

const DATABASE_URL = process.env.DATABASE_URL;
const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET;

if (!DATABASE_URL) {
  console.error("Missing DATABASE_URL");
  process.exit(1);
}
if (!CLOUD_NAME || !API_KEY || !API_SECRET) {
  console.error("Missing CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET");
  process.exit(1);
}

const uploadCache = new Map();

async function uploadDataUriToCloudinary(dataUri, folder, tags) {
  const hash = crypto.createHash("sha256").update(dataUri).digest("hex");
  const cacheKey = `${folder}:${hash}`;
  if (uploadCache.has(cacheKey)) {
    return uploadCache.get(cacheKey);
  }

  const timestamp = Math.round(Date.now() / 1000);
  const tagStr = tags.join(",");
  const paramsToSign = `folder=${folder}&tags=${tagStr}&timestamp=${timestamp}${API_SECRET}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  const formData = new FormData();
  formData.append("file", dataUri);
  formData.append("api_key", API_KEY);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);
  formData.append("folder", folder);
  formData.append("tags", tagStr);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Cloudinary upload failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const rawUrl = data.secure_url || data.url;
  const finalUrl =
    rawUrl.includes("/upload/") && !rawUrl.includes("/upload/f_auto")
      ? rawUrl.replace("/upload/", "/upload/f_auto,q_auto/")
      : rawUrl;

  uploadCache.set(cacheKey, finalUrl);
  return finalUrl;
}

function isDataImage(val) {
  return typeof val === "string" && val.trim().startsWith("data:image/");
}

async function main() {
  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();
  console.log("Connected to PostgreSQL.");

  let totalImagesMigrated = 0;

  try {
    // 1. Trades: screenshot_url & trade_metadata.screenshotUrls
    const tradesRes = await client.query(`
      SELECT id, user_id, screenshot_url, trade_metadata
      FROM trades
      WHERE screenshot_url ILIKE '%data:image/%'
         OR trade_metadata::text ILIKE '%data:image/%'
    `);
    console.log(`Found ${tradesRes.rows.length} trade rows with base64 images.`);

    for (const row of tradesRes.rows) {
      let updatedScreenshotUrl = row.screenshot_url;
      let updatedMeta = row.trade_metadata && typeof row.trade_metadata === "object" ? { ...row.trade_metadata } : null;
      let changed = false;
      const folder = `tradinglekha/user_${row.user_id}/trades`;

      if (isDataImage(updatedScreenshotUrl)) {
        updatedScreenshotUrl = await uploadDataUriToCloudinary(updatedScreenshotUrl.trim(), folder, ["migrated", "trade_screenshot"]);
        totalImagesMigrated++;
        changed = true;
      }

      if (updatedMeta && Array.isArray(updatedMeta.screenshotUrls)) {
        const nextUrls = [];
        for (const u of updatedMeta.screenshotUrls) {
          if (isDataImage(u)) {
            const uploaded = await uploadDataUriToCloudinary(u.trim(), folder, ["migrated", "trade_screenshot"]);
            nextUrls.push(uploaded);
            totalImagesMigrated++;
            changed = true;
          } else {
            nextUrls.push(u);
          }
        }
        updatedMeta.screenshotUrls = nextUrls;
      }

      if (changed) {
        await client.query(
          `UPDATE trades SET screenshot_url = $1, trade_metadata = $2::jsonb WHERE id = $3`,
          [updatedScreenshotUrl, updatedMeta ? JSON.stringify(updatedMeta) : null, row.id]
        );
      }
    }

    // 2. Daily Journals (Study Screenshots sentinel date 1970-01-02)
    const studyRes = await client.query(`
      SELECT id, user_id, notes
      FROM daily_journals
      WHERE notes LIKE '%data:image/%'
    `);
    console.log(`Found ${studyRes.rows.length} daily_journals rows with base64 images.`);

    for (const row of studyRes.rows) {
      try {
        const parsed = JSON.parse(row.notes);
        if (parsed && typeof parsed === "object" && parsed.byAccount && typeof parsed.byAccount === "object") {
          let changed = false;
          const folder = `tradinglekha/user_${row.user_id}/study_screenshots`;
          for (const accId of Object.keys(parsed.byAccount)) {
            const list = parsed.byAccount[accId];
            if (!Array.isArray(list)) continue;
            for (const item of list) {
              if (item && isDataImage(item.screenshotUrl)) {
                item.screenshotUrl = await uploadDataUriToCloudinary(item.screenshotUrl.trim(), folder, ["migrated", "study_screenshot"]);
                totalImagesMigrated++;
                changed = true;
              }
            }
          }
          if (changed) {
            await client.query(`UPDATE daily_journals SET notes = $1, updated_at = NOW() WHERE id = $2`, [
              JSON.stringify(parsed),
              row.id,
            ]);
          }
        }
      } catch (e) {
        console.warn(`Skipping non-JSON daily_journals row ${row.id}:`, e.message);
      }
    }

    // 3. Users: avatar_url
    const usersRes = await client.query(`
      SELECT id, avatar_url FROM users WHERE avatar_url LIKE 'data:image/%'
    `);
    console.log(`Found ${usersRes.rows.length} users rows with base64 avatars.`);
    for (const row of usersRes.rows) {
      const url = await uploadDataUriToCloudinary(row.avatar_url.trim(), `tradinglekha/user_${row.id}/avatar`, ["migrated", "avatar"]);
      await client.query(`UPDATE users SET avatar_url = $1 WHERE id = $2`, [url, row.id]);
      totalImagesMigrated++;
    }

    // 4. Blog posts: cover_image (if table exists)
    try {
      const blogRes = await client.query(`
        SELECT id, cover_image FROM blog_posts WHERE cover_image LIKE 'data:image/%'
      `);
      console.log(`Found ${blogRes.rows.length} blog_posts rows with base64 cover_image.`);
      for (const row of blogRes.rows) {
        const url = await uploadDataUriToCloudinary(row.cover_image.trim(), `tradinglekha/blog`, ["migrated", "blog_cover"]);
        await client.query(`UPDATE blog_posts SET cover_image = $1 WHERE id = $2`, [url, row.id]);
        totalImagesMigrated++;
      }
    } catch {
      // ignore if table/column doesn't exist
    }

    // 5. Feedback & Support tickets: screenshot_urls
    for (const table of ["feedbacks", "support_tickets"]) {
      try {
        const res = await client.query(`SELECT id, screenshot_urls FROM ${table}`);
        let tableMatches = 0;
        for (const row of res.rows) {
          if (!Array.isArray(row.screenshot_urls)) continue;
          let changed = false;
          const next = [];
          for (const u of row.screenshot_urls) {
            if (isDataImage(u)) {
              next.push(await uploadDataUriToCloudinary(u.trim(), `tradinglekha/${table}`, ["migrated", table]));
              totalImagesMigrated++;
              changed = true;
            } else {
              next.push(u);
            }
          }
          if (changed) {
            tableMatches++;
            await client.query(`UPDATE ${table} SET screenshot_urls = $1 WHERE id = $2`, [next, row.id]);
          }
        }
        console.log(`Migrated ${tableMatches} ${table} rows.`);
      } catch {
        // ignore if table doesn't exist
      }
    }

    console.log(`Migration complete! Total images migrated to Cloudinary: ${totalImagesMigrated} (unique uploads: ${uploadCache.size}).`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
