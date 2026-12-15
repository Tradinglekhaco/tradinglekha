import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Utility function to merge class names with Tailwind
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Utility function to format a number with currency
export function formatCurrency(
  amount: number,
  currency = "USD",
  options?: Omit<Intl.NumberFormatOptions, "style" | "currency">
) {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    ...options,
  }).format(amount);
}

// Utility function to format numbers with proper Indian or US system
export function formatNumberSystem(
  amount: number,
  currency = "USD",
  options?: Omit<Intl.NumberFormatOptions, "style" | "currency">
) {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, options).format(amount);
}

// Utility function to format Net P&L with sign, currency symbol, and Indian/US numbering system
export function formatNetPnl(
  amount: number,
  currency = "USD",
  options?: Intl.NumberFormatOptions
) {
  const isNeg = amount < 0;
  const isINR = currency === "INR";
  const sym = isINR ? "₹" : "$";
  const locale = isINR ? "en-IN" : "en-US";
  const formatted = Math.abs(amount).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...options,
  });
  return `${isNeg ? "-" : "+"}${sym}${formatted}`;
}

// Utility function to format large numbers to compact (K/M/B or K/L/Cr)
export function formatCompactNumber(
  amount: number,
  currency = "USD",
  options?: Omit<Intl.NumberFormatOptions, "style" | "currency">
) {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    compactDisplay: "short",
    maximumFractionDigits: 1,
    ...options,
  }).format(amount);
}

/**
 * Smart compact P&L formatter according to currency system:
 * - Indian (INR / ₹): Thousand (K), Lakh (L: >= 100,000), Crore (Cr: >= 10,000,000)
 * - World (USD / $ / others): Thousand (K), Million (M: >= 1,000,000), Billion (B: >= 1,000,000,000)
 * Includes sign (+ / -), currency symbol, and avoids card overflow on mobile lists.
 */
export function formatSmartCompactPnl(
  amount: number,
  currency = "USD",
  forceCompact = false
): string {
  if (amount === 0 || isNaN(amount)) {
    const sym = currency === "INR" ? "₹" : "$";
    return `${sym}0.00`;
  }
  const isNeg = amount < 0;
  const abs = Math.abs(amount);
  const isINR = currency === "INR";
  const sym = isINR ? "₹" : "$";
  const sign = isNeg ? "-" : "+";

  if (isINR) {
    if (abs >= 10000000) {
      const v = abs / 10000000;
      return `${sign}${sym}${v >= 100 ? v.toFixed(1) : v.toFixed(2)}\u00A0Cr`;
    }
    if (abs >= 100000) {
      const v = abs / 100000;
      return `${sign}${sym}${v >= 100 ? v.toFixed(1) : v.toFixed(2)}\u00A0L`;
    }
    if (forceCompact && abs >= 1000) {
      const v = abs / 1000;
      return `${sign}${sym}${v.toFixed(1)}\u00A0K`;
    }
    return `${sign}${sym}${abs.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  } else {
    if (abs >= 1000000000) {
      const v = abs / 1000000000;
      return `${sign}${sym}${v >= 100 ? v.toFixed(1) : v.toFixed(2)}\u00A0B`;
    }
    if (abs >= 1000000) {
      const v = abs / 1000000;
      return `${sign}${sym}${v >= 100 ? v.toFixed(1) : v.toFixed(2)}\u00A0M`;
    }
    if (forceCompact && abs >= 1000) {
      const v = abs / 1000;
      return `${sign}${sym}${v.toFixed(1)}\u00A0K`;
    }
    return `${sign}${sym}${abs.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

/**
 * Compact currency formatter tailored to the chosen currency's numbering system:
 * - INR (₹): K (1,000+), L (1,00,000+), Cr (1,00,00,000+)
 * - USD ($ / others): K (1,000+), M (1,000,000+), B (1,000,000,000+)
 */
export function formatCompactCurrencyBySystem(
  amount: number,
  currency = "USD",
  options?: { compactFromThousand?: boolean; showPlus?: boolean }
): string {
  const isINR = currency === "INR";
  const sym = isINR ? "₹" : "$";
  if (!Number.isFinite(amount) || amount === 0) {
    return `${sym}0`;
  }

  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : options?.showPlus && amount > 0 ? "+" : "";
  const formatUnit = (val: number, unit: string) => {
    const fixed = val >= 10 ? val.toFixed(1) : val.toFixed(2);
    const cleaned = fixed.replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1");
    return `${sign}${sym}${cleaned}${unit}`;
  };

  if (isINR) {
    if (abs >= 10000000) return formatUnit(abs / 10000000, "Cr");
    if (abs >= 100000) return formatUnit(abs / 100000, "L");
    if (options?.compactFromThousand && abs >= 1000) {
      return formatUnit(abs / 1000, "K");
    }
    return `${sign}${sym}${Math.round(abs).toLocaleString("en-IN")}`;
  }

  if (abs >= 1000000000) return formatUnit(abs / 1000000000, "B");
  if (abs >= 1000000) return formatUnit(abs / 1000000, "M");
  if (options?.compactFromThousand && abs >= 1000) {
    return formatUnit(abs / 1000, "K");
  }
  return `${sign}${sym}${Math.round(abs).toLocaleString("en-US")}`;
}

// Utility function to generate a unique ID
export function generateUniqueId(prefix = "id") {
  return `${prefix}-${Math.random().toString(36).substring(2, 9)}`;
}

// Utility function to truncate text
export function truncateText(text: string, maxLength: number) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + "...";
}

// Utility function to format date
export function formatDate(date: Date, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
}

// Utility function to debounce function calls
export function debounce<T extends (...args: any[]) => void>(func: T, wait: number) {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return function (...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };
    if (timeout !== null) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

// Utility function to throttle function calls
export function throttle<T extends (...args: any[]) => void>(func: T, limit: number) {
  let inThrottle = false;
  return function (...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
}

/**
 * Safely parses any date/time input (ISO, DD/MM/YYYY, YYYY-MM-DD, space-separated, AM/PM, epoch) into a valid ISO string.
 * Accurately prioritizes international / Indian / European DD/MM/YYYY standards (avoiding the US MM/DD bug where Oct becomes May or Jan).
 * Never defaults to current date if either entry, exit, or fallback date is known.
 */
export function safeParseDateToIso(val: unknown, fallbackIso?: string): string {
  const defaultFallback = fallbackIso || new Date().toISOString();
  if (val === null || val === undefined || val === "") return defaultFallback;

  if (val instanceof Date) {
    return isNaN(val.getTime()) ? defaultFallback : val.toISOString();
  }

  if (typeof val === "number") {
    if (isNaN(val)) return defaultFallback;
    // Epoch seconds (10 digits) vs milliseconds (13 digits)
    const ms = val < 10000000000 ? val * 1000 : val;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? defaultFallback : d.toISOString();
  }

  if (typeof val !== "string") return defaultFallback;

  let trimmed = val.trim();
  if (!trimmed || trimmed === "Invalid Date" || trimmed.toLowerCase() === "null" || trimmed.toLowerCase() === "undefined") {
    return defaultFallback;
  }

  // 0. If input is ALREADY an ISO 8601 datetime with an explicit timezone (Z or ±HH:MM),
  // parse natively and return immediately so UTC timestamps are NEVER re-interpreted as local time.
  if (/^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?\s*(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    const isoInstant = new Date(trimmed.replace(" ", "T"));
    if (!isNaN(isoInstant.getTime())) {
      return isoInstant.toISOString();
    }
  }

  // 1. Check if input is ONLY a time (e.g. "10:54:57" or "10:54:57 AM" or "13:21:23")
  const timeOnlyMatch = trimmed.match(/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:\s*(AM|PM|am|pm))?$/);
  if (timeOnlyMatch) {
    let [, hoursStr, minsStr, secsStr = "0", ampm] = timeOnlyMatch;
    let h = parseInt(hoursStr, 10);
    const m = parseInt(minsStr, 10);
    const s = parseInt(secsStr, 10);
    if (ampm) {
      const isPm = ampm.toUpperCase() === "PM";
      if (isPm && h < 12) h += 12;
      if (!isPm && h === 12) h = 0;
    }
    // Extract date portion from fallbackIso if available
    let baseDateStr = "";
    if (fallbackIso && /^\d{4}-\d{2}-\d{2}/.test(fallbackIso)) {
      baseDateStr = fallbackIso.slice(0, 10);
    } else {
      baseDateStr = new Date().toISOString().slice(0, 10);
    }
    const combined = new Date(`${baseDateStr}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    if (!isNaN(combined.getTime())) {
      return combined.toISOString();
    }
  }

  // Strip timezone labels/offsets at the end (e.g. "10/01/2026 12:02:21 EDT", "+05:30", "(UTC+3)")
  const cleanedTz = trimmed
    .replace(/\s*\((?:UTC|GMT|EST|EDT|CST|CDT|PST|PDT|IST)[^)]*\)\s*$/i, "")
    .replace(/\s+(EDT|EST|CDT|CST|MDT|MST|PDT|PST|IST|UTC|GMT|Z)$/i, "")
    .replace(/\s*[+-]\d{2}:?\d{2}$/, "")
    .trim();

  // Extract AM/PM if present (supports "AM", "PM", "am", "pm", "a.m.", "p.m.")
  let isAmPm = false;
  let isPm = false;
  let strWithoutAmPm = cleanedTz;
  const ampmMatch = cleanedTz.match(/\s*(A\.?M\.?|P\.?M\.?)\s*$/i);
  if (ampmMatch) {
    isAmPm = true;
    isPm = ampmMatch[1].toUpperCase().startsWith("P");
    strWithoutAmPm = cleanedTz.replace(/\s*(A\.?M\.?|P\.?M\.?)\s*$/i, "").trim();
  }

  // Helper to adjust hours for AM/PM
  const adjustHour = (hour: number) => {
    if (!isAmPm) return hour;
    if (isPm && hour < 12) return hour + 12;
    if (!isPm && hour === 12) return 0;
    return hour;
  };

  // 2. Format: YYYY-MM-DD or YYYY.MM.DD or YYYY/MM/DD (with space, T, or comma separator before time)
  const ymdMatch = strWithoutAmPm.match(/^(\d{4})[\/\.-](\d{1,2})[\/\.-](\d{1,2})(?:[\s,T]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:\.(\d+))?)?/);
  if (ymdMatch) {
    const [, y, mo, d, h = "0", mi = "0", s = "0"] = ymdMatch;
    const finalH = adjustHour(parseInt(h, 10));
    const dateObj = new Date(
      parseInt(y, 10),
      parseInt(mo, 10) - 1,
      parseInt(d, 10),
      finalH,
      parseInt(mi, 10),
      parseInt(s, 10)
    );
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toISOString();
    }
  }

  // 3. Format: DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY (with space, T, or comma separator before time)
  const dmyMatch = strWithoutAmPm.match(/^(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})(?:[\s,T]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?(?:\.(\d+))?)?/);
  if (dmyMatch) {
    const [, p1, p2, y, h = "0", mi = "0", s = "0"] = dmyMatch;
    let day = parseInt(p1, 10);
    let month = parseInt(p2, 10);

    // If second number > 12, it must be MM/DD/YYYY (e.g. 10/25/2026)
    if (month > 12 && day <= 12) {
      const temp = day;
      day = month;
      month = temp;
    }

    const finalH = adjustHour(parseInt(h, 10));
    const dateObj = new Date(
      parseInt(y, 10),
      month - 1,
      day,
      finalH,
      parseInt(mi, 10),
      parseInt(s, 10)
    );
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toISOString();
    }
  }

  // 4. Native ISO or parse fallback
  let nativeParsed = new Date(trimmed);
  if (!isNaN(nativeParsed.getTime())) {
    return nativeParsed.toISOString();
  }

  // 5. Epoch string (e.g. "1774872000" or "1774872000000")
  if (/^\d{10,13}$/.test(trimmed)) {
    const num = Number(trimmed);
    const ms = num < 10000000000 ? num * 1000 : num;
    const epochDate = new Date(ms);
    if (!isNaN(epochDate.getTime())) {
      return epochDate.toISOString();
    }
  }

  return defaultFallback;
}


