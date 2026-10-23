import { NextRequest, NextResponse } from "next/server";

// In-memory price cache to prevent rate-limiting (15 seconds TTL)
const priceCache = new Map<string, { price: number; changePercent?: number; currency: string; time: number }>();
const CACHE_TTL_MS = 15 * 1000;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawSymbol = searchParams.get("symbol");

  if (!rawSymbol) {
    return NextResponse.json({ error: "Symbol query parameter is required" }, { status: 400 });
  }

  const symbol = rawSymbol.trim().toUpperCase();
  const now = Date.now();

  const cached = priceCache.get(symbol);
  if (cached && now - cached.time < CACHE_TTL_MS) {
    return NextResponse.json({
      success: true,
      symbol,
      price: cached.price,
      changePercent: cached.changePercent,
      currency: cached.currency,
      cached: true,
    });
  }

  // 1. Check if it's Crypto -> Use Free Binance Public API
  const isCrypto =
    symbol.endsWith("USDT") ||
    symbol.endsWith("BUSD") ||
    symbol.endsWith("BTC") ||
    ["BTC", "ETH", "SOL", "BNB", "XRP", "DOGE"].includes(symbol);

  if (isCrypto) {
    try {
      const binanceSymbol = symbol.endsWith("USDT") ? symbol : `${symbol}USDT`;
      const res = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${binanceSymbol}`, {
        next: { revalidate: 15 },
      });
      if (res.ok) {
        const data = await res.json();
        const price = parseFloat(data.price);
        if (!isNaN(price) && price > 0) {
          priceCache.set(symbol, { price, currency: "USD", time: now });
          return NextResponse.json({
            success: true,
            symbol,
            price,
            currency: "USD",
            source: "binance_free_api",
            cached: false,
          });
        }
      }
    } catch (err) {
      console.warn("Binance ticker fetch failed:", err);
    }
  }

  // 2. Stocks, Forex & Indices -> Use Free Yahoo Finance Chart API
  try {
    let yahooSymbol = symbol;
    const indianKeywords = [
      "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "TATAMOTORS", "SBIN",
      "NIFTY", "BANKNIFTY", "FINNIFTY", "ITC", "LT", "BHARTIARTL", "KOTAKBANK"
    ];

    if (symbol === "NIFTY" || symbol.startsWith("NIFTY50")) {
      yahooSymbol = "^NSEI";
    } else if (symbol === "BANKNIFTY") {
      yahooSymbol = "^NSEBANK";
    } else if (indianKeywords.some((k) => symbol === k || symbol.startsWith(k)) && !symbol.includes(".")) {
      yahooSymbol = `${symbol}.NS`;
    }

    const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=1d`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
      next: { revalidate: 30 },
    });

    if (res.ok) {
      const data = await res.json();
      const meta = data?.chart?.result?.[0]?.meta;
      if (meta && typeof meta.regularMarketPrice === "number") {
        const price = meta.regularMarketPrice;
        const changePercent = meta.regularMarketChangePercent;
        const currency = meta.currency || (yahooSymbol.endsWith(".NS") ? "INR" : "USD");

        priceCache.set(symbol, { price, changePercent, currency, time: now });

        return NextResponse.json({
          success: true,
          symbol,
          price,
          changePercent,
          currency,
          source: "yahoo_finance_free_api",
          cached: false,
        });
      }
    }
  } catch (err) {
    console.warn("Yahoo finance ticker fetch failed:", err);
  }

  return NextResponse.json({
    success: false,
    symbol,
    error: "Price feed temporarily unavailable for this symbol",
  }, { status: 502 });
}
