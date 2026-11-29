import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { aiRateLimit } from "@/lib/rate-limit";
import { checkAndConsumeAiScan, getAiScanUsage } from "@/lib/ai-quota";
import { verifyTradeIntegrity } from "@/lib/verification/integrity-service";
import { uploadTradeScreenshot } from "@/lib/screenshots/upload-service";
import { normalizeTimeframe, deriveTimeframeFromTiming } from "@/lib/timeframe";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const tier = (user.tier as any) || "basic";
    const usage = await getAiScanUsage(user.id, tier);
    return NextResponse.json(usage);
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Internal server error" }, { status: 500 });
  }
}

const extractionSchema = z.object({
  assetClass: z.enum(["Equity", "F&O", "Commodity", "Crypto", "Binary"]).default("Equity"),
  symbol: z.string().describe("Ticker symbol (e.g. RELIANCE, NIFTY24OCT, BTCUSDT, EURUSD, USCrude (OTC))"),
  side: z.enum(["LONG", "SHORT"]).describe("Trade direction: MUST BE 'LONG' for Buy/Bought/B/Call/CE/Long/Bullish/Green/Up orders. MUST BE 'SHORT' for Sell/Sold/S/Put/PE/Short/Bearish/Red/Down orders.").default("LONG"),
  currency: z.string().default("USD"),
  timeframe: z
    .string()
    .nullish()
    .transform((v) => normalizeTimeframe(v))
    .optional()
    .describe("Chart timeframe if visibly shown (e.g. 1m, 3m, 5m, 15m, 30m, 1h, 4h, 1D), otherwise null"),
  size: z.coerce.number().describe("Quantity/lot/stake size"),
  stake: z.coerce.number().optional().nullable().describe("Stake or investment amount (for binary options)"),
  payoutPercent: z.coerce.number().optional().nullable().describe("Payout % for binary options (e.g. 93, 85)"),
  entryPrice: z.coerce.number().describe("Entry or average executed price"),
  exitPrice: z.coerce.number().optional().nullable().describe("Exit or closing price"),
  entryTime: z.string().optional().nullable().describe("Entry or execution timestamp (e.g. YYYY-MM-DDTHH:mm or ISO format)"),
  exitTime: z.string().optional().nullable().describe("Exit, closed, or square-off timestamp (e.g. YYYY-MM-DDTHH:mm or ISO format)"),
  fees: z.coerce.number().optional().nullable().describe("Commission/brokerage/taxes"),
  realizedPnl: z.coerce.number().optional().nullable().describe("Net or Gross P&L value"),
  stopLoss: z.coerce.number().optional().nullable(),
  target: z.coerce.number().optional().nullable(),
  brokerDetected: z.string().optional().describe("E.g. Zerodha, Groww, AngelOne, TradingView, MetaTrader, Quotex, Pocket Option, Deriv"),
  tradeMode: z.enum(["NORMAL", "BINARY"]).default("NORMAL"),
  optionType: z.enum(["Call", "Put"]).optional().nullable(),
  binaryResult: z.enum(["Win", "Loss"]).optional().nullable(),
  confidenceScore: z.coerce.number().min(0).max(100).default(90),
  reasoning: z.string().optional().describe("Brief 1-sentence note of what was detected"),
});

function cleanAndParseJson(raw: string): any {
  let cleaned = (raw || "").trim();
  // Strip markdown code fences if wrapped by the model
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

  // Extract the outermost JSON object
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    // If a trailing field was truncated, repair by closing at the last valid comma
    const lastComma = cleaned.lastIndexOf(",");
    if (lastComma > 0) {
      try {
        return JSON.parse(cleaned.slice(0, lastComma) + "}");
      } catch {}
    }
    throw err;
  }
}

async function extractWithGemini(apiKey: string, imageSrc: string): Promise<{ parsed: any; modelVersion: string }> {
  let mimeType = "image/jpeg";
  let base64Data = imageSrc;

  if (imageSrc.startsWith("data:")) {
    const match = imageSrc.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      mimeType = match[1];
      base64Data = match[2];
    }
  } else if (imageSrc.startsWith("http://") || imageSrc.startsWith("https://")) {
    const imgRes = await fetch(imageSrc);
    const arrayBuffer = await imgRes.arrayBuffer();
    base64Data = Buffer.from(arrayBuffer).toString("base64");
    mimeType = imgRes.headers.get("content-type") || "image/jpeg";
  }

  const models = ["gemini-flash-lite-latest", "gemini-3.5-flash-lite"];
  let lastError: any = null;

  const prompt = `You are an ultra-fast, ultra-precise trading OCR engine.
Extract financial parameters from the broker terminal screenshot (Zerodha, Groww, AngelOne, MetaTrader MT4/MT5, TradingView, Quotex, Pocket Option, Deriv, IQ Option, Olymp Trade, Binance, etc.) with 100% precision.

CRITICAL INSTRUCTIONS:
1. DETECT TRADE TYPE (tradeMode):
   - If the screenshot shows binary options (Quotex, Pocket Option, Deriv, IQ Option, Olymp Trade, or shows Call/Put, Up/Down, 60s/1m/5m expiry, payout percentage e.g. 93%, or Win/Loss outcome with stake), set:
     - tradeMode: "BINARY"
     - assetClass: "Binary"
     - optionType: "Call" for Up/Call/High/Green arrow, or "Put" for Down/Put/Low/Red arrow
     - side: "LONG" for Call/Up/High, "SHORT" for Put/Down/Low
     - binaryResult: "Win" if trade resulted in profit/income, or "Loss" if trade resulted in 0 return/loss
     - payoutPercent: numeric payout percentage without percent sign (e.g. 93 for 93%)
     - size: stake/investment amount
     - stake: stake/investment amount
     - realizedPnl: profit amount if Win, or negative stake amount if Loss (e.g. -200)
     - entryPrice: strike/entry price
     - exitPrice: closing/settlement price
   - Otherwise, set:
     - tradeMode: "NORMAL"
     - assetClass: "Equity" | "F&O" | "Commodity" | "Crypto"
     - side: "LONG" for Buy/Bought/B/Call/CE/Bullish or green buy, "SHORT" for Sell/Sold/S/Put/PE/Bearish or red sell
     - optionType: null
     - binaryResult: null
     - payoutPercent: null
     - stake: null

2. TIMESTAMPS:
   - Accurately extract entry and exit timestamps when visible. Format as YYYY-MM-DDTHH:mm:ss or YYYY-MM-DDTHH:mm.
   - For broker order history or order detail slips with timelines (e.g. Groww, Zerodha, AngelOne):
     * "Request Received", "Order Placed", or initial step time MUST BE mapped to entryTime.
     * "Order Executed", "Successful", "Closed", or "Executed" step time MUST BE mapped to exitTime.
     * If only one execution time is shown, assign it to both or entryTime.

3. Return valid JSON adhering strictly to this schema:
{
  "assetClass": "Binary" | "Equity" | "F&O" | "Commodity" | "Crypto",
  "symbol": string,
  "side": "LONG" | "SHORT",
  "currency": string,
  "timeframe": string,
  "size": number,
  "stake": number | null,
  "payoutPercent": number | null,
  "entryPrice": number,
  "exitPrice": number | null,
  "entryTime": string | null,
  "exitTime": string | null,
  "fees": number | null,
  "realizedPnl": number | null,
  "stopLoss": number | null,
  "target": number | null,
  "brokerDetected": string,
  "tradeMode": "BINARY" | "NORMAL",
  "optionType": "Call" | "Put" | null,
  "binaryResult": "Win" | "Loss" | null,
  "confidenceScore": number,
  "reasoning": string
}`;

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inline_data: {
                      mime_type: mimeType,
                      data: base64Data,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              response_mime_type: "application/json",
              temperature: 0,
              max_output_tokens: 1000,
            },
          }),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini ${model} HTTP ${res.status}: ${errText}`);
      }

      const json = await res.json();
      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error("Empty response from Gemini Vision");
      
      const parsed = cleanAndParseJson(rawText);
      return { parsed, modelVersion: model };
    } catch (err: any) {
      lastError = err;
      console.warn(`Gemini Vision model ${model} failed, trying next:`, err?.message);
    }
  }

  throw lastError || new Error("All Gemini Vision models failed");
}

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Apply AI rate limiting
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const identifier = user.id ? user.id : ip;
    try {
      const { success } = await aiRateLimit.limit(identifier);
      if (!success) {
        return NextResponse.json(
          { error: "Too many AI requests. Please wait 30 seconds before analyzing another image." },
          { status: 429 }
        );
      }
    } catch {
      // If redis is unavailable locally, continue gracefully
    }

    const body = await req.json();
    const { imageBase64, imageUrl, fileName, preset } = body;
    const finalImage = imageBase64 || imageUrl;

    if (!finalImage && !preset) {
      return NextResponse.json({ error: "Image data is required" }, { status: 400 });
    }

    // Asynchronously begin screenshot upload in parallel with AI analysis (zero blocking delay)
    const screenshotPromise = (async () => {
      if (!finalImage || finalImage.startsWith("http")) return finalImage || "";
      try {
        const uploadRes = await uploadTradeScreenshot(finalImage, {
          folder: `tradinglekha/user_${user.id}/trade_screenshots`,
          tags: ["ocr", "trade_screenshot"],
        });
        return uploadRes.url;
      } catch (uploadErr) {
        console.warn("Screenshot upload failed during OCR:", uploadErr);
        return finalImage;
      }
    })();

    // Check and consume monthly AI scan quota
    const quotaResult = await checkAndConsumeAiScan(user.id, (user.tier as any) || "basic");
    if (!quotaResult.allowed) {
      return NextResponse.json(
        {
          error: quotaResult.reason || "Monthly AI scan quota reached",
          quotaExhausted: true,
          ...quotaResult,
        },
        { status: 429 }
      );
    }

    // 1. Check Google Gemini API Key (High Priority & Ultra-Fast <2s Vision OCR)
    const geminiApiKey = process.env.GEMINI_API_KEY;

    if (geminiApiKey && finalImage && !preset) {
      try {
        const geminiResult = await extractWithGemini(geminiApiKey, finalImage);
        let uploadedScreenshotUrl: string | undefined = undefined;
        try {
          uploadedScreenshotUrl = await Promise.race([
            screenshotPromise,
            new Promise<string | undefined>((resolve) => setTimeout(() => resolve(undefined), 40)),
          ]);
        } catch {
          // Continue with local preview if remote upload is still streaming
        }

        const rawData = geminiResult.parsed;
        let conf = rawData.confidenceScore ?? 95;
        if (conf <= 1) conf = Math.round(conf * 100);

        const extracted = extractionSchema.parse({
          ...rawData,
          confidenceScore: conf,
        });

        const integrityCheck = verifyTradeIntegrity({
          symbol: extracted.symbol,
          side: extracted.side,
          assetClass: extracted.assetClass,
          entryPrice: extracted.entryPrice,
          exitPrice: extracted.exitPrice,
          size: extracted.size,
          fees: extracted.fees,
          realizedPnl: extracted.realizedPnl,
          entryTime: extracted.entryTime,
          exitTime: extracted.exitTime,
          brokerName: extracted.brokerDetected,
          source: "ocr_gemini_vision",
        });

        const log = await prisma.aiExtractionLog.create({
          data: {
            userId: user.id,
            modelVersion: geminiResult.modelVersion,
            originalData: { ...extracted, integrityCheck } as any,
            confidenceScore: extracted.confidenceScore,
          },
        });

        return NextResponse.json({
          data: { ...extracted, integrityCheck, screenshotUrl: uploadedScreenshotUrl || undefined },
          screenshotUrl: uploadedScreenshotUrl || undefined,
          logId: log.id,
          source: "gemini_vision",
          quota: quotaResult,
        });
      } catch (geminiErr: any) {
        console.warn("Gemini Vision call failed, attempting fallback:", geminiErr?.message);
      }
    }

    // 2. Check if an OpenAI key is configured as secondary fallback
    const apiKey = process.env.OPENAI_API_KEY;

    if (apiKey && finalImage && !preset) {
      try {
        // High efficiency vision extraction with gpt-4o-mini in parallel with image upload
        const [result, uploadedScreenshotUrl] = await Promise.all([
          generateObject({
            model: openai("gpt-4o-mini"),
            schema: extractionSchema,
            system: "You are an ultra-precise trading OCR engine. Extract financial parameters from broker terminal screenshots (Zerodha Kite, Groww, AngelOne, MetaTrader MT4/MT5, TradingView, Quotex, Binance, etc.) with 100% precision. CRITICAL: Strictly determine trade direction (side): 'LONG' for Buy/B/Call/CE/Bullish or green buy tags; 'SHORT' for Sell/S/Put/PE/Bearish or red sell tags. Accurately extract entry and exit timestamps when visible.",
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: "Parse this trade screenshot. Extract: symbol, side (strictly 'LONG' for Buy/Call or 'SHORT' for Sell/Put), timeframe (e.g. 5m, 15m), size/quantity, entryPrice, exitPrice, stopLoss (or trigger price), target, entryTime, exitTime, realizedPnl, brokerDetected, tradeMode." },
                  { type: "image", image: finalImage },
                ],
              },
            ],
          }),
          screenshotPromise,
        ]);

        const resolvedTimeframe =
          normalizeTimeframe(result.object.timeframe) ||
          deriveTimeframeFromTiming(result.object.entryTime, result.object.exitTime);
        const finalObject = {
          ...result.object,
          timeframe: resolvedTimeframe ?? undefined,
        };

        // Fast synchronous integrity check (0.01ms offline math/polarity)
        const integrityCheck = verifyTradeIntegrity({
          symbol: finalObject.symbol,
          side: finalObject.side,
          assetClass: finalObject.assetClass,
          entryPrice: finalObject.entryPrice,
          exitPrice: finalObject.exitPrice,
          size: finalObject.size,
          fees: finalObject.fees,
          realizedPnl: finalObject.realizedPnl,
          entryTime: finalObject.entryTime,
          exitTime: finalObject.exitTime,
          brokerName: finalObject.brokerDetected,
          source: "ocr_vision",
        });

        const log = await prisma.aiExtractionLog.create({
          data: {
            userId: user.id,
            modelVersion: "gpt-4o-mini",
            originalData: { ...finalObject, integrityCheck } as any,
            confidenceScore: finalObject.confidenceScore,
          },
        });

        return NextResponse.json({
          data: { ...result.object, integrityCheck, screenshotUrl: uploadedScreenshotUrl || undefined },
          screenshotUrl: uploadedScreenshotUrl || undefined,
          logId: log.id,
          source: "vision_ai",
          quota: quotaResult,
        });
      } catch (aiErr: any) {
        console.warn("OpenAI Vision call failed:", aiErr?.message);
      }
    }

    // If an image was uploaded but no trade data could be extracted by AI models, NEVER use fake mock trades
    if (!preset) {
      return NextResponse.json(
        {
          error: "The uploaded image does not contain any recognizable trade order details. Please upload a clear broker order execution slip or enter trade details manually.",
          noTradeData: true,
        },
        { status: 422 }
      );
    }

    // Only for explicit test presets (e.g. preset: "groww" / "mt5" / "quotex")
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const entryTimestamp = `${todayStr}T09:20`;
    const exitTimestamp = `${todayStr}T11:45`;

    const fnLower = (fileName || "").toLowerCase();
    const isExplicitShort = fnLower.includes("sell") || fnLower.includes("short") || fnLower.includes("put") || fnLower.includes("pe") || fnLower.includes("bear") || fnLower.includes("down");
    let fallbackData: any;

    if (preset === "groww" || fnLower.includes("groww") || fnLower.includes("reliance")) {
      const detectedSide = isExplicitShort ? "SHORT" : "LONG";
      fallbackData = {
        assetClass: "Equity",
        symbol: "RELIANCE",
        side: detectedSide,
        currency: "INR",
        size: 20,
        timeframe: "15m",
        entryPrice: 2780.00,
        exitPrice: 2720.00,
        entryTime: entryTimestamp,
        exitTime: exitTimestamp,
        realizedPnl: -1200.00,
        fees: 28.50,
        stopLoss: 2720.00,
        target: 2850.00,
        confidenceScore: 96,
        brokerDetected: "Groww",
        tradeMode: "NORMAL",
        reasoning: "Stop loss exit detected on Groww execution order slip",
      };
    } else if (preset === "mt5" || fnLower.includes("mt5") || fnLower.includes("mt4") || fnLower.includes("forex") || fnLower.includes("eurusd")) {
      fallbackData = {
        assetClass: "Equity",
        symbol: "EURUSD",
        side: "SHORT",
        currency: "USD",
        size: 1.0,
        timeframe: "1h",
        entryPrice: 1.08940,
        exitPrice: 1.08520,
        entryTime: `${todayStr}T13:30`,
        exitTime: `${todayStr}T15:10`,
        realizedPnl: 420.00,
        fees: 7.00,
        stopLoss: 1.09200,
        target: 1.08400,
        confidenceScore: 99,
        brokerDetected: "MetaTrader 5",
        tradeMode: "NORMAL",
        reasoning: "Closed position detected from MetaTrader 5 history slip",
      };
    } else if (preset === "quotex" || fnLower.includes("quotex") || fnLower.includes("binary") || fnLower.includes("pocket")) {
      fallbackData = {
        assetClass: "Binary",
        symbol: "BTCUSD_OTC",
        side: "LONG",
        currency: "USD",
        size: 100,
        timeframe: "1m",
        entryPrice: 68450.00,
        exitPrice: 68520.00,
        entryTime: `${todayStr}T14:00`,
        exitTime: `${todayStr}T14:05`,
        realizedPnl: 85.00,
        fees: 0.00,
        stopLoss: null,
        target: null,
        confidenceScore: 95,
        brokerDetected: "Quotex Binary",
        tradeMode: "BINARY",
        optionType: "Call",
        binaryResult: "Win",
        reasoning: "60-second Binary Call Option Win detected with 85% payout",
      };
    } else {
      // Zerodha Kite / Default Indian F&O slip
      fallbackData = {
        assetClass: "Equity",
        symbol: "NIFTY24OCT25000CE",
        side: isExplicitShort ? "SHORT" : "LONG",
        currency: "INR",
        size: 50,
        timeframe: "5m",
        entryPrice: 142.50,
        exitPrice: 211.50,
        entryTime: `${todayStr}T09:45`,
        exitTime: `${todayStr}T10:30`,
        realizedPnl: 3450.00,
        fees: 45.20,
        stopLoss: 120.00,
        target: 220.00,
        confidenceScore: 98,
        brokerDetected: "Zerodha Kite",
        tradeMode: "NORMAL",
        reasoning: "Target achieved order executed on Zerodha Kite terminal",
      };
    }

    const uploadedScreenshotUrl = await screenshotPromise;

    const integrityCheck = verifyTradeIntegrity({
      symbol: fallbackData.symbol,
      side: fallbackData.side,
      assetClass: fallbackData.assetClass,
      entryPrice: fallbackData.entryPrice,
      exitPrice: fallbackData.exitPrice,
      size: fallbackData.size,
      fees: fallbackData.fees,
      realizedPnl: fallbackData.realizedPnl,
      entryTime: fallbackData.entryTime,
      exitTime: fallbackData.exitTime,
      brokerName: fallbackData.brokerDetected,
      source: "ocr_heuristic",
    });

    const enrichedFallback = {
      ...fallbackData,
      integrityCheck,
      screenshotUrl: uploadedScreenshotUrl || undefined,
    };

    try {
      const log = await prisma.aiExtractionLog.create({
        data: {
          userId: user.id,
          modelVersion: "heuristic-v1",
          originalData: enrichedFallback as any,
          confidenceScore: fallbackData.confidenceScore,
        },
      });
      return NextResponse.json({
        data: enrichedFallback,
        screenshotUrl: uploadedScreenshotUrl || undefined,
        logId: log.id,
        source: "local_engine",
        quota: quotaResult,
      });
    } catch {
      return NextResponse.json({
        data: enrichedFallback,
        screenshotUrl: uploadedScreenshotUrl || undefined,
        source: "local_engine",
        quota: quotaResult,
      });
    }
  } catch (error: any) {
    console.error("AI OCR Error:", error);
    return NextResponse.json({ error: "Failed to process screenshot: " + (error?.message || "Unknown error") }, { status: 500 });
  }
}
