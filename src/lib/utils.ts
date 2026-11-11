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
 * Safely parses any date input (ISO, space-separated, DD/MM/YYYY, epoch) into a valid ISO string.
 * Never throws RangeError: Invalid time value.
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

  const trimmed = val.trim();
  if (!trimmed || trimmed === "Invalid Date" || trimmed.toLowerCase() === "null" || trimmed.toLowerCase() === "undefined") {
    return defaultFallback;
  }

  // 1. Try native Date parse
  let d = new Date(trimmed);
  if (!isNaN(d.getTime())) {
    return d.toISOString();
  }

  // 2. Try replacing space with 'T' (e.g. "2026-10-01 10:07:43" -> "2026-10-01T10:07:43")
  if (trimmed.includes(" ")) {
    d = new Date(trimmed.replace(" ", "T"));
    if (!isNaN(d.getTime())) {
      return d.toISOString();
    }
  }

  // 3. Match DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (dmyMatch) {
    const [, day, month, year, hours = "0", mins = "0", secs = "0"] = dmyMatch;
    d = new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hours),
      Number(mins),
      Number(secs)
    );
    if (!isNaN(d.getTime())) {
      return d.toISOString();
    }
  }

  // 4. Match YYYY/MM/DD or YYYY.MM.DD
  const ymdMatch = trimmed.match(/^(\d{4})[\/\.](\d{1,2})[\/\.](\d{1,2})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (ymdMatch) {
    const [, year, month, day, hours = "0", mins = "0", secs = "0"] = ymdMatch;
    d = new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hours),
      Number(mins),
      Number(secs)
    );
    if (!isNaN(d.getTime())) {
      return d.toISOString();
    }
  }

  // 5. Epoch string (e.g. "1774872000" or "1774872000000")
  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    const ms = num < 10000000000 ? num * 1000 : num;
    d = new Date(ms);
    if (!isNaN(d.getTime())) {
      return d.toISOString();
    }
  }

  return defaultFallback;
}


