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
