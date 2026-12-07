import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY_RATE = 'tradinglekha_usd_inr_rate';
const STORAGE_KEY_TIME = 'tradinglekha_usd_inr_rate_time';
const DEFAULT_RATE = 95.00;

export function detectTradeCurrency(trade: any): 'USD' | 'INR' {
  if (!trade) return 'USD';
  const origCurr = (trade.originalCurrency || trade.currency || '').toUpperCase();
  if (origCurr === 'INR') return 'INR';
  if (origCurr === 'USD') return 'USD';

  const sym = String(trade.symbol || '').toUpperCase();
  const asset = String(trade.assetClass || '').toLowerCase();

  const indianKeywords = [
    'NIFTY', 'BANKNIFTY', 'FINNIFTY', 'MIDCPNIFTY', 'RELIANCE', 'TCS', 'INFY',
    'HDFCBANK', 'ICICIBANK', 'TATAMOTORS', 'SBIN', 'ITC', 'LT', 'BHARTIARTL',
    'KOTAKBANK', 'HINDUNILVR', 'AXISBANK', 'BAJFINANCE', 'MARUTI'
  ];

  if (
    sym.endsWith('.NS') ||
    sym.endsWith('.BO') ||
    indianKeywords.some((k) => sym === k || sym.startsWith(k)) ||
    (sym.includes('CE') && /\d/.test(sym)) ||
    (sym.includes('PE') && /\d/.test(sym)) ||
    asset.includes('indian') ||
    asset.includes('f&o')
  ) {
    return 'INR';
  }

  return 'USD';
}

export function getTradeFxRate(trade: any, fallbackRate: number): number {
  const candidates = [
    trade?.usdInrRate,
    trade?.tradeMetadata?.usdInrRate,
    trade?.tradeMetadata?.fxRate,
    trade?.fxRate,
  ];
  for (const c of candidates) {
    const num = Number(c);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return fallbackRate > 0 ? fallbackRate : DEFAULT_RATE;
}

export function convertPnl(
  amount: number,
  fromCurr: 'USD' | 'INR',
  toCurr: 'USD' | 'INR',
  rate: number
): number {
  if (!amount || isNaN(amount)) return 0;
  if (fromCurr === toCurr) return amount;
  const currentRate = rate > 0 ? rate : DEFAULT_RATE;
  if (fromCurr === 'USD' && toCurr === 'INR') {
    return amount * currentRate;
  }
  if (fromCurr === 'INR' && toCurr === 'USD') {
    return amount / currentRate;
  }
  return amount;
}

export function getLockedTradePnl(
  trade: any,
  toCurr: 'USD' | 'INR',
  fallbackRate: number = DEFAULT_RATE
): number {
  const rawPnl = Number(
    trade?.realizedPnl !== undefined && trade?.realizedPnl !== null
      ? trade.realizedPnl
      : trade?.pnl || 0
  );
  const fromCurr = detectTradeCurrency(trade);
  if (fromCurr === toCurr) return rawPnl;

  const storedLocked =
    toCurr === 'USD'
      ? trade?.pnlInUsd ?? trade?.tradeMetadata?.pnlInUsd
      : trade?.pnlInInr ?? trade?.tradeMetadata?.pnlInInr;
  const lockedNum = Number(storedLocked);
  if (storedLocked !== null && storedLocked !== undefined && Number.isFinite(lockedNum)) {
    return lockedNum;
  }

  return convertPnl(rawPnl, fromCurr, toCurr, getTradeFxRate(trade, fallbackRate));
}

let inFlightExchangeRatePromise: Promise<number> | null = null;

export async function fetchLiveExchangeRate(): Promise<number> {
  if (inFlightExchangeRatePromise) {
    return inFlightExchangeRatePromise;
  }

  inFlightExchangeRatePromise = (async () => {
    try {
      const res = await fetch('/api/exchange-rate');
      if (res.ok) {
        const data = await res.json();
        if (typeof data.rate === 'number' && data.rate > 0) {
          if (typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY_RATE, String(data.rate));
            localStorage.setItem(STORAGE_KEY_TIME, String(Date.now()));
            window.dispatchEvent(new CustomEvent('exchangeRateUpdated', { detail: { rate: data.rate } }));
          }
          return data.rate;
        }
      }
    } catch (err) {
      console.warn('Error fetching live exchange rate:', err);
    } finally {
      inFlightExchangeRatePromise = null;
    }

    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem(STORAGE_KEY_RATE);
      if (cached && !isNaN(Number(cached))) return Number(cached);
    }
    return DEFAULT_RATE;
  })();

  return inFlightExchangeRatePromise;
}

export function useExchangeRate() {
  const [rate, setRate] = useState<number>(DEFAULT_RATE);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const refreshRate = useCallback(async () => {
    setLoading(true);
    try {
      const newRate = await fetchLiveExchangeRate();
      setRate(newRate);
      setLastUpdated(new Date().toLocaleTimeString());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Read cache on client mount to eliminate SSR hydration mismatch
    const cached = localStorage.getItem(STORAGE_KEY_RATE);
    if (cached && !isNaN(Number(cached))) {
      setRate(Number(cached));
    }

    // Check if we need to refresh (older than 24 hours or not set)
    const cachedTime = localStorage.getItem(STORAGE_KEY_TIME);
    const now = Date.now();
    if (!cachedTime || now - Number(cachedTime) > 24 * 60 * 60 * 1000) {
      refreshRate();
    }

    const onRateUpdate = (e: any) => {
      if (e.detail?.rate) {
        setRate(e.detail.rate);
        setLastUpdated(new Date().toLocaleTimeString());
      }
    };

    window.addEventListener('exchangeRateUpdated', onRateUpdate);
    return () => window.removeEventListener('exchangeRateUpdated', onRateUpdate);
  }, [refreshRate]);

  return { rate, loading, lastUpdated, refreshRate };
}
