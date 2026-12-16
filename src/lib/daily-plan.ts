export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface DailyPlanData {
  dateKey: string; // YYYY-MM-DD
  planText: string;
  bias?: "No bias" | "Bullish" | "Bearish";
  headScore?: number;
  checklist: ChecklistItem[];
  dayCompleted?: boolean;
  reviewedAt?: string;
  selectedTradeIds?: string[];
  reviewNote?: string;
  updatedAt: string;
}

export const DEFAULT_CHECKLIST_TEMPLATES: string[] = [
  "Have you done your high timeframe analysis?",
  "Did you mark key liquidity & FVG levels?",
  "Are you aligned with the higher-timeframe bias?",
  "Did you define invalidation & risk before entering?",
];

const PLAN_STORAGE_PREFIX = "tradinglekha_daily_plan_";
const TEMPLATES_STORAGE_KEY = "tradinglekha_checklist_templates";
const DEFAULT_PLAN_STORAGE_KEY = "tradinglekha_default_daily_plan";
const COPY_COUNT_STORAGE_KEY = "tradinglekha_plan_copy_count";
const DAILY_PLAN_ENABLED_KEY = "tradinglekha_daily_plan_enabled";
const DAILY_PLAN_SKIPPED_DATE_KEY = "tradinglekha_daily_plan_skipped_date";

export function getDailyPlanEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = localStorage.getItem(DAILY_PLAN_ENABLED_KEY);
    if (raw === "false") return false;
    return true;
  } catch {
    return true;
  }
}

export function setDailyPlanEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DAILY_PLAN_ENABLED_KEY, enabled ? "true" : "false");
    window.dispatchEvent(new CustomEvent("dailyPlanPrefsUpdated", { detail: { enabled } }));
  } catch {}
}

export function getDailyPlanSkippedDate(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(DAILY_PLAN_SKIPPED_DATE_KEY);
  } catch {
    return null;
  }
}

export function setDailyPlanSkippedDate(dateKey: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (dateKey) {
      localStorage.setItem(DAILY_PLAN_SKIPPED_DATE_KEY, dateKey);
    } else {
      localStorage.removeItem(DAILY_PLAN_SKIPPED_DATE_KEY);
    }
    window.dispatchEvent(new CustomEvent("dailyPlanPrefsUpdated", { detail: { skippedDate: dateKey } }));
  } catch {}
}

export interface DefaultDailyPlanData {
  planText: string;
  bias?: "No bias" | "Bullish" | "Bearish";
  headScore?: number;
  checklist: string[];
  updatedAt: string;
}

export function getDefaultDailyPlan(): DefaultDailyPlanData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DEFAULT_PLAN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.planText !== "string" || !parsed.planText.trim()) return null;
    return {
      planText: parsed.planText,
      bias: parsed.bias || "No bias",
      headScore: typeof parsed.headScore === "number" ? parsed.headScore : 7,
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : getChecklistTemplates(),
      updatedAt: parsed.updatedAt || "",
    };
  } catch {
    return null;
  }
}

export function saveDefaultDailyPlan(data: Omit<DefaultDailyPlanData, "updatedAt">): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      DEFAULT_PLAN_STORAGE_KEY,
      JSON.stringify({
        ...data,
        updatedAt: new Date().toISOString(),
      })
    );
    localStorage.setItem(COPY_COUNT_STORAGE_KEY, "0");
    window.dispatchEvent(new CustomEvent("dailyPlanUpdated", { detail: { isDefault: true } }));
  } catch {}
}

export function getPlanCopyCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem(COPY_COUNT_STORAGE_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  } catch {
    return 0;
  }
}

export function incrementPlanCopyCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const next = getPlanCopyCount() + 1;
    localStorage.setItem(COPY_COUNT_STORAGE_KEY, String(next));
    return next;
  } catch {
    return 0;
  }
}

export function getPreviousDailyPlan(currentDateKey: string): DailyPlanData | null {
  if (typeof window === "undefined") return null;
  try {
    // Check yesterday first
    const [y, m, d] = currentDateKey.split("-").map(Number);
    if (y && m && d) {
      const yesterday = new Date(y, m - 1, d - 1);
      const yKey = toDateKey(yesterday);
      const yPlan = getDailyPlan(yKey);
      if (yPlan.planText.trim()) return yPlan;
    }

    // Fallback: most recent saved plan before currentDateKey
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PLAN_STORAGE_PREFIX)) {
        const dk = k.slice(PLAN_STORAGE_PREFIX.length);
        if (dk < currentDateKey) keys.push(dk);
      }
    }
    keys.sort((a, b) => b.localeCompare(a));
    for (const dk of keys) {
      const p = getDailyPlan(dk);
      if (p.planText.trim()) return p;
    }
  } catch {}
  return null;
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getChecklistTemplates(): string[] {
  if (typeof window === "undefined") return DEFAULT_CHECKLIST_TEMPLATES;
  try {
    const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) return DEFAULT_CHECKLIST_TEMPLATES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {}
  return DEFAULT_CHECKLIST_TEMPLATES;
}

export function saveChecklistTemplates(items: string[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

export function getDailyPlan(dateKey: string): DailyPlanData {
  const templates = getChecklistTemplates();
  const fallback: DailyPlanData = {
    dateKey,
    planText: "",
    checklist: templates.map((text, idx) => ({
      id: `chk_${idx}`,
      text,
      done: false,
    })),
    updatedAt: "",
  };

  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(`${PLAN_STORAGE_PREFIX}${dateKey}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      dateKey,
      planText: typeof parsed.planText === "string" ? parsed.planText : "",
      bias: parsed.bias || "No bias",
      headScore: typeof parsed.headScore === "number" ? parsed.headScore : 7,
      checklist: Array.isArray(parsed.checklist)
        ? parsed.checklist
        : fallback.checklist,
      dayCompleted: Boolean(parsed.dayCompleted),
      reviewedAt: typeof parsed.reviewedAt === "string" ? parsed.reviewedAt : undefined,
      selectedTradeIds: Array.isArray(parsed.selectedTradeIds) ? parsed.selectedTradeIds : undefined,
      reviewNote: typeof parsed.reviewNote === "string" ? parsed.reviewNote : undefined,
      updatedAt: parsed.updatedAt || "",
    };
  } catch {
    return fallback;
  }
}

export function saveDailyPlan(data: DailyPlanData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      `${PLAN_STORAGE_PREFIX}${data.dateKey}`,
      JSON.stringify({
        ...data,
        updatedAt: new Date().toISOString(),
      })
    );
    window.dispatchEvent(new CustomEvent("dailyPlanUpdated", { detail: { dateKey: data.dateKey } }));
  } catch {}
}

export interface DailyPromptInfo {
  dayName: string;
  headline: string;
  ctaLabel: string;
}

export function getCreativeDailyPrompt(date: Date = new Date()): DailyPromptInfo {
  const day = date.getDay(); // 0=Sun..6=Sat
  switch (day) {
    case 1:
      return {
        dayName: "Monday",
        headline: "It's Monday. Fresh week, clean slate — map your key levels before the bell.",
        ctaLabel: "Open",
      };
    case 2:
      return {
        dayName: "Tuesday",
        headline: "It's Tuesday. Stay selective — let A+ setups come to your levels.",
        ctaLabel: "Open",
      };
    case 3:
      return {
        dayName: "Wednesday",
        headline: "Midweek check-in. Protect your mental capital and trust your edge.",
        ctaLabel: "Open",
      };
    case 4:
      return {
        dayName: "Thursday",
        headline: "It's Thursday. Discipline compounds — honor every stop and rule today.",
        ctaLabel: "Open",
      };
    case 5:
      return {
        dayName: "Friday",
        headline: "It's Friday. Time to write your weekly reflection.",
        ctaLabel: "Open",
      };
    case 6:
      return {
        dayName: "Saturday",
        headline: "Weekend review. Study your winners, refine your playbook, reset.",
        ctaLabel: "Open",
      };
    default:
      return {
        dayName: "Sunday",
        headline: "Sunday prep. Set your weekly bias and enter Monday with zero hesitation.",
        ctaLabel: "Open",
      };
  }
}

export function getLiveMarketSession(): {
  label: string;
  isOpen: boolean;
  tone: "emerald" | "blue" | "amber" | "muted";
} {
  const now = new Date();
  const day = now.getDay();
  if (day === 0 || day === 6) {
    return { label: "Markets closed · Weekend prep", isOpen: false, tone: "muted" };
  }

  // UTC minutes of day
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  // Asia (Tokyo 00:00–06:00 UTC), India NSE (03:45–10:00 UTC), London (07:00–15:30 UTC), New York (13:30–20:00 UTC)
  if (utcMinutes >= 810 && utcMinutes < 1200) {
    const minsLeft = 1200 - utcMinutes;
    return {
      label: `New York is open · closes in ${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m`,
      isOpen: true,
      tone: "emerald",
    };
  }
  if (utcMinutes >= 420 && utcMinutes < 930) {
    const minsLeft = 930 - utcMinutes;
    return {
      label: `London is open · closes in ${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m`,
      isOpen: true,
      tone: "blue",
    };
  }
  if (utcMinutes >= 225 && utcMinutes < 600) {
    const minsLeft = 600 - utcMinutes;
    return {
      label: `India NSE is open · closes in ${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m`,
      isOpen: true,
      tone: "amber",
    };
  }
  if (utcMinutes >= 0 && utcMinutes < 360) {
    const minsLeft = 360 - utcMinutes;
    return {
      label: `Asia is open · closes in ${minsLeft}m`,
      isOpen: true,
      tone: "blue",
    };
  }
  return { label: "After-hours · Review & plan", isOpen: false, tone: "muted" };
}

export interface DailyPlanConsistencyStats {
  daysPlanned: number;
  daysReviewed: number;
  streakDays: number;
  goalsAchieved: number;
  goalsTotal: number;
  adherencePct: number;
  recentDays: Array<{
    dateKey: string;
    label: string;
    planned: boolean;
    reviewed: boolean;
    pct: number;
  }>;
}

/** Computes daily planning, review, and checklist goal adherence stats from saved plans. */
export function getDailyPlanConsistencyStats(): DailyPlanConsistencyStats {
  if (typeof window === "undefined") {
    return {
      daysPlanned: 0,
      daysReviewed: 0,
      streakDays: 0,
      goalsAchieved: 0,
      goalsTotal: 0,
      adherencePct: 0,
      recentDays: [],
    };
  }
  const plannedDates: string[] = [];
  const byDate = new Map<string, DailyPlanData>();
  let daysReviewed = 0;
  let goalsAchieved = 0;
  let goalsTotal = 0;

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(PLAN_STORAGE_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as DailyPlanData;
      const hasPlan = Boolean(
        parsed?.planText?.trim() ||
          parsed?.updatedAt ||
          parsed?.checklist?.some((c) => c.done)
      );
      if (!hasPlan) continue;
      const dateKey = parsed.dateKey || key.replace(PLAN_STORAGE_PREFIX, "");
      plannedDates.push(dateKey);
      byDate.set(dateKey, parsed);

      if (parsed.reviewedAt || parsed.dayCompleted) {
        daysReviewed += 1;
      }
      if (Array.isArray(parsed.checklist) && parsed.checklist.length > 0) {
        goalsTotal += parsed.checklist.length;
        goalsAchieved += parsed.checklist.filter((c) => c.done).length;
      }
    }
  } catch {}

  const uniqueDates = Array.from(new Set(plannedDates)).sort().reverse();
  let streakDays = 0;
  if (uniqueDates.length > 0) {
    const cursor = new Date(uniqueDates[0] + "T00:00:00");
    for (const dKey of uniqueDates) {
      if (toDateKey(cursor) === dKey) {
        streakDays += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
  }

  const adherencePct =
    goalsTotal > 0 ? Math.round((goalsAchieved / goalsTotal) * 100) : 0;

  const recentDays: DailyPlanConsistencyStats["recentDays"] = [];
  const today = new Date();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const dk = toDateKey(d);
    const entry = byDate.get(dk);
    const total = Array.isArray(entry?.checklist) ? entry.checklist.length : 0;
    const done = Array.isArray(entry?.checklist)
      ? entry.checklist.filter((c) => c.done).length
      : 0;
    const pct = total > 0 ? Math.round((done / total) * 100) : entry ? 25 : 0;
    recentDays.push({
      dateKey: dk,
      label: d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2),
      planned: Boolean(entry),
      reviewed: Boolean(entry?.reviewedAt || entry?.dayCompleted),
      pct,
    });
  }

  return {
    daysPlanned: uniqueDates.length,
    daysReviewed,
    streakDays,
    goalsAchieved,
    goalsTotal,
    adherencePct,
    recentDays,
  };
}
