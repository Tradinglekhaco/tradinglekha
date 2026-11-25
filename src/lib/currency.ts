import { getStoredTrades } from "@/lib/client-cache";
import { filterTradesByAccount } from "@/lib/trade-accounts";

export type SupportedCurrency = "USD" | "INR";

export interface CurrencyBreakdown {
  dominant: SupportedCurrency;
  secondary: SupportedCurrency;
  orderedCurrencies: [SupportedCurrency, SupportedCurrency];
  counts: { USD: number; INR: number };
}

/**
 * Rapidly computes currency counts from a trades array (scoped to the active account).
 * Operates in < 0.05ms in RAM with zero network or server overhead.
 */
export function getCurrencyBreakdown(trades?: any[] | null, accountId?: string): CurrencyBreakdown {
  let inrCount = 0;
  let usdCount = 0;

  let tradeList = trades;
  if (!tradeList && typeof window !== "undefined") {
    const stored = getStoredTrades() || [];
    const activeAcc = accountId || localStorage.getItem("tradinglekha_active_account") || "profile_1";
    tradeList = filterTradesByAccount(stored, activeAcc);
  } else if (Array.isArray(tradeList) && typeof window !== "undefined" && accountId) {
    tradeList = filterTradesByAccount(tradeList, accountId);
  }

  if (Array.isArray(tradeList)) {
    for (let i = 0; i < tradeList.length; i++) {
      const t = tradeList[i];
      if (!t) continue;
      const explicitCurr = (t.originalCurrency || t.currency || "").toUpperCase();
      let isIndian = false;
      if (explicitCurr === "INR") {
        isIndian = true;
      } else if (explicitCurr === "USD") {
        isIndian = false;
      } else if (
        t.symbol &&
        typeof t.symbol === "string" &&
        (t.symbol.endsWith(".NS") ||
          t.symbol.endsWith(".BO") ||
          ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "NIFTY", "BANKNIFTY", "TATAMOTORS", "SBIN"].includes(
            t.symbol.toUpperCase()
          ))
      ) {
        isIndian = true;
      }

      if (isIndian) {
        inrCount++;
      } else {
        usdCount++;
      }
    }
  }

  const dominant: SupportedCurrency = inrCount > usdCount ? "INR" : "USD";
  const secondary: SupportedCurrency = dominant === "USD" ? "INR" : "USD";

  return {
    dominant,
    secondary,
    orderedCurrencies: [dominant, secondary],
    counts: { USD: usdCount, INR: inrCount },
  };
}

/**
 * Resolves the active currency.
 * If user hasn't explicitly chosen one via toggle, automatically defaults to their most-traded currency.
 */
export function getActiveCurrency(trades?: any[] | null): SupportedCurrency {
  if (typeof window === "undefined") return "USD";

  const saved = localStorage.getItem("tradinglekha_currency");
  const manuallySet = localStorage.getItem("tradinglekha_currency_manually_set") === "true";

  if (saved && (saved === "USD" || saved === "INR")) {
    if (manuallySet) {
      return saved as SupportedCurrency;
    }
  }

  const { dominant } = getCurrencyBreakdown(trades);
  return dominant;
}

/**
 * Sets the active currency, updates localStorage, and broadcasts currencyChanged event.
 */
export function setActiveCurrency(currency: SupportedCurrency, isManual: boolean = true): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("tradinglekha_currency", currency);
    if (isManual) {
      localStorage.setItem("tradinglekha_currency_manually_set", "true");
    }
    window.dispatchEvent(new CustomEvent("currencyChanged", { detail: { currency } }));
  } catch (err) {
    console.error("Failed to set active currency", err);
  }
}

/**
 * Automatically syncs the default currency to the dominant currency if not manually pinned.
 * Dispatches currencyChanged if the default changed.
 */
export function syncDominantCurrency(trades?: any[] | null, accountId?: string, forceAccountDominant: boolean = false): SupportedCurrency {
  if (typeof window === "undefined") return "USD";

  const { dominant } = getCurrencyBreakdown(trades, accountId);
  const manuallySet = localStorage.getItem("tradinglekha_currency_manually_set") === "true";
  const currentSaved = localStorage.getItem("tradinglekha_currency");

  if (forceAccountDominant || !manuallySet || !currentSaved) {
    if (forceAccountDominant) {
      localStorage.removeItem("tradinglekha_currency_manually_set");
    }
    if (currentSaved !== dominant) {
      localStorage.setItem("tradinglekha_currency", dominant);
      window.dispatchEvent(new CustomEvent("currencyChanged", { detail: { currency: dominant } }));
    }
    return dominant;
  }

  return (currentSaved === "INR" || currentSaved === "USD") ? (currentSaved as SupportedCurrency) : dominant;
}
