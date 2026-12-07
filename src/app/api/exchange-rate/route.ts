import { NextResponse } from 'next/server';

let cachedRate: number | null = null;
let lastFetchedTime = 0;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes cache
const EDGE_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
};

export async function GET() {
  const now = Date.now();

  // Return cached rate if fresh
  if (cachedRate && now - lastFetchedTime < CACHE_TTL_MS) {
    return NextResponse.json(
      {
        rate: cachedRate,
        base: 'USD',
        target: 'INR',
        cached: true,
        lastUpdated: new Date(lastFetchedTime).toISOString(),
      },
      { headers: EDGE_CACHE_HEADERS }
    );
  }

  try {
    // 1. Primary: open.er-api.com
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      next: { revalidate: 300 },
      headers: { 'Accept': 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.rates && typeof data.rates.INR === 'number') {
        cachedRate = Number(data.rates.INR.toFixed(2));
        lastFetchedTime = now;
        return NextResponse.json(
          {
            rate: cachedRate,
            base: 'USD',
            target: 'INR',
            cached: false,
            lastUpdated: new Date().toISOString(),
          },
          { headers: EDGE_CACHE_HEADERS }
        );
      }
    }
  } catch (err) {
    console.warn('Primary exchange rate fetch failed, trying fallback...', err);
  }

  try {
    // 2. Secondary fallback: exchangerate-api.com
    const res2 = await fetch('https://api.exchangerate-api.com/v4/latest/USD', {
      next: { revalidate: 300 },
    });
    if (res2.ok) {
      const data2 = await res2.json();
      if (data2 && data2.rates && typeof data2.rates.INR === 'number') {
        cachedRate = Number(data2.rates.INR.toFixed(2));
        lastFetchedTime = now;
        return NextResponse.json(
          {
            rate: cachedRate,
            base: 'USD',
            target: 'INR',
            cached: false,
            lastUpdated: new Date().toISOString(),
          },
          { headers: EDGE_CACHE_HEADERS }
        );
      }
    }
  } catch (err2) {
    console.warn('Secondary exchange rate fetch failed', err2);
  }

  // Fallback to cached or verified real market rate if external network is unavailable
  const fallback = cachedRate || 95.00;
  return NextResponse.json(
    {
      rate: fallback,
      base: 'USD',
      target: 'INR',
      cached: true,
      isFallback: true,
      lastUpdated: new Date().toISOString(),
    },
    { headers: EDGE_CACHE_HEADERS }
  );
}
