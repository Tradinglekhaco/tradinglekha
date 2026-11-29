/**
 * Shared timeframe normalization & timing-based derivation utilities.
 * Prevents blindly defaulting trades to "5m" when no explicit chart timeframe is provided.
 */

const CANONICAL_MAP: Record<string, string> = {
  "1": "1m",
  "1m": "1m",
  "1min": "1m",
  "m1": "1m",
  "2m": "2m",
  "2min": "2m",
  "3m": "3m",
  "3min": "3m",
  "m3": "3m",
  "5": "5m",
  "5m": "5m",
  "5min": "5m",
  "m5": "5m",
  "10m": "10m",
  "10min": "10m",
  "15": "15m",
  "15m": "15m",
  "15min": "15m",
  "m15": "15m",
  "30": "30m",
  "30m": "30m",
  "30min": "30m",
  "m30": "30m",
  "45m": "45m",
  "45min": "45m",
  "60": "1h",
  "60m": "1h",
  "1h": "1h",
  "1hr": "1h",
  "1hour": "1h",
  "h1": "1h",
  "2h": "2h",
  "2hr": "2h",
  "h2": "2h",
  "4h": "4h",
  "4hr": "4h",
  "h4": "4h",
  "240": "4h",
  "1d": "1D",
  "d1": "1D",
  "daily": "1D",
  "day": "1D",
  "1w": "1W",
  "w1": "1W",
  "weekly": "1W",
};

/**
 * Normalizes a raw timeframe string (e.g. "M15", "15 min", "1H") into a clean canonical label.
 * Returns null if the input is empty or whitespace.
 */
export function normalizeTimeframe(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const compact = trimmed.toLowerCase().replace(/[\s_-]+/g, "");
  if (CANONICAL_MAP[compact]) return CANONICAL_MAP[compact];

  // Match patterns like "15m", "4h", "1d", "5min"
  const m = compact.match(/^(\d+)(m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|wk|week|weeks)$/);
  if (m) {
    const num = m[1];
    const unit = m[2][0];
    if (unit === "m") return `${num}m`;
    if (unit === "h") return `${num}h`;
    if (unit === "d") return `${num}D`;
    if (unit === "w") return `${num}W`;
  }

  return trimmed;
}

/**
 * Derives an execution timeframe from actual entry/exit timestamps or hold duration in minutes.
 * Returns null when timing data is missing or zero-duration (never blindly defaults to "5m").
 */
export function deriveTimeframeFromTiming(
  entryTime?: string | Date | null,
  exitTime?: string | Date | null,
  holdMinutes?: number | null
): string | null {
  let mins = typeof holdMinutes === "number" && holdMinutes > 0 ? holdMinutes : 0;

  if (mins <= 0 && entryTime && exitTime) {
    const startMs = new Date(entryTime).getTime();
    const endMs = new Date(exitTime).getTime();
    if (!isNaN(startMs) && !isNaN(endMs) && endMs > startMs) {
      mins = (endMs - startMs) / 60000;
    }
  }

  if (mins <= 0) return null;
  if (mins <= 2) return "1m";
  if (mins <= 5) return "3m";
  if (mins <= 15) return "5m";
  if (mins <= 45) return "15m";
  if (mins <= 120) return "30m";
  if (mins <= 360) return "1h";
  if (mins <= 1440) return "4h";
  return "1D";
}

/**
 * Resolves the real timeframe for a trade record:
 * uses explicit normalized timeframe if available, otherwise derives from entry/exit timing.
 */
export function resolveTradeTimeframe(trade: {
  timeframe?: string | null;
  entryTime?: string | Date | null;
  exitTime?: string | Date | null;
  openedAt?: string | Date | null;
  closedAt?: string | Date | null;
  holdMinutes?: number | null;
}): string | null {
  const explicit = normalizeTimeframe(trade.timeframe);
  if (explicit) return explicit;
  return deriveTimeframeFromTiming(
    trade.entryTime || trade.openedAt,
    trade.exitTime || trade.closedAt,
    trade.holdMinutes
  );
}
