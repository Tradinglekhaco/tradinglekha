export type StatBlockKey = "pnl" | "winRate" | "profitFactor" | "discipline" | "trades";
export type SocialPlatformKey = "youtube" | "instagram" | "x" | "telegram" | "whatsapp";
export type TimelineMode =
  | "TODAY"
  | "WEEK"
  | "MONTH"
  | "30D"
  | "90D"
  | "ALL"
  | "SPECIFIC_MONTH"
  | "CUSTOM"
  | "YTD";

export const DEFAULT_STATS_ORDER: StatBlockKey[] = [
  "pnl",
  "winRate",
  "trades",
];

export const DEFAULT_SOCIALS_ORDER: SocialPlatformKey[] = [
  "x",
  "youtube",
  "instagram",
  "telegram",
  "whatsapp",
];

export interface PublicProfileSocials {
  youtube?: string;
  instagram?: string;
  x?: string;
  telegram?: string;
  whatsapp?: string;
}

export interface PersonaTimelineConfig {
  mode: TimelineMode;
  startDate?: string;
  endDate?: string;
  month?: string; // YYYY-MM for SPECIFIC_MONTH
}

export interface PublicProfileConfigState {
  enabled: boolean;
  headline: string;
  theme: string;
  colorMode?: "light" | "dark";
  cardColor?: string;
  showPnl: boolean;
  showWinRate: boolean;
  showProfitFactor: boolean;
  showDiscipline: boolean;
  showTrades: boolean;
  statsOrder?: StatBlockKey[];
  socials?: PublicProfileSocials;
  socialsOrder?: SocialPlatformKey[];
  timeline?: PersonaTimelineConfig;
  selectedAccountId?: string | null;
  focusPoints?: string[];
  riskRules?: string[];
}

export interface PersonaColorPalette {
  id: string;
  label: string;
  swatchHex: string;
  lightOuterBg: string;
  lightOuterBorder: string;
  darkOuterBg: string;
  darkOuterBorder: string;
  accentHex: string;
}

export const PERSONA_COLOR_PALETTES: PersonaColorPalette[] = [
  {
    id: "ede9fe",
    label: "Soft Lavender",
    swatchHex: "#ede9fe",
    lightOuterBg: "#ede9fe",
    lightOuterBorder: "#ddd6fe",
    darkOuterBg: "#1e1b2e",
    darkOuterBorder: "#3b335c",
    accentHex: "#7c3aed",
  },
  {
    id: "fef3c7",
    label: "Amber Cream",
    swatchHex: "#fef3c7",
    lightOuterBg: "#fef3c7",
    lightOuterBorder: "#fde68a",
    darkOuterBg: "#261f12",
    darkOuterBorder: "#52411d",
    accentHex: "#d97706",
  },
  {
    id: "ffedd5",
    label: "Peach Sunset",
    swatchHex: "#ffedd5",
    lightOuterBg: "#ffedd5",
    lightOuterBorder: "#fed7aa",
    darkOuterBg: "#271a14",
    darkOuterBorder: "#543525",
    accentHex: "#ea580c",
  },
  {
    id: "dcfce7",
    label: "Mint Emerald",
    swatchHex: "#dcfce7",
    lightOuterBg: "#dcfce7",
    lightOuterBorder: "#bbf7d0",
    darkOuterBg: "#11241c",
    darkOuterBorder: "#1f4a37",
    accentHex: "#10b981",
  },
  {
    id: "e0f2fe",
    label: "Ice Sky",
    swatchHex: "#e0f2fe",
    lightOuterBg: "#e0f2fe",
    lightOuterBorder: "#bae6fd",
    darkOuterBg: "#12202b",
    darkOuterBorder: "#234359",
    accentHex: "#0284c7",
  },
  {
    id: "fce7f3",
    label: "Blush Rose",
    swatchHex: "#fce7f3",
    lightOuterBg: "#fce7f3",
    lightOuterBorder: "#fbcfe8",
    darkOuterBg: "#291521",
    darkOuterBorder: "#572844",
    accentHex: "#db2777",
  },
  {
    id: "f1f5f9",
    label: "Minimal Slate",
    swatchHex: "#f1f5f9",
    lightOuterBg: "#f1f5f9",
    lightOuterBorder: "#e2e8f0",
    darkOuterBg: "#181a20",
    darkOuterBorder: "#2d323e",
    accentHex: "#475569",
  },
  {
    id: "fae8ff",
    label: "Lilac Orchid",
    swatchHex: "#fae8ff",
    lightOuterBg: "#fae8ff",
    lightOuterBorder: "#f5d0fe",
    darkOuterBg: "#25162b",
    darkOuterBorder: "#4e295c",
    accentHex: "#c026d3",
  },
  {
    id: "18181b",
    label: "Obsidian Dark",
    swatchHex: "#18181b",
    lightOuterBg: "#e4e4e7",
    lightOuterBorder: "#d4d4d8",
    darkOuterBg: "#141417",
    darkOuterBorder: "#27272a",
    accentHex: "#10b981",
  },
  {
    id: "transparent",
    label: "Clean Neutral",
    swatchHex: "transparent",
    lightOuterBg: "#f8fafc",
    lightOuterBorder: "#e2e8f0",
    darkOuterBg: "#111114",
    darkOuterBorder: "#27272a",
    accentHex: "#10b981",
  },
];

export interface AvatarPersonaItem {
  seed: string;
  name: string;
  gender: "male" | "female";
}

export const PERSONA_AVATAR_LIST: AvatarPersonaItem[] = [
  { seed: "Vivek", name: "Vivek", gender: "male" },
  { seed: "Rohit", name: "Rohit", gender: "male" },
  { seed: "Vikram", name: "Vikram", gender: "male" },
  { seed: "Felix", name: "Felix", gender: "male" },
  { seed: "Alex", name: "Alex", gender: "male" },
  { seed: "Cole", name: "Cole", gender: "male" },
  { seed: "Charlie", name: "Charlie", gender: "male" },
  { seed: "Dhruv", name: "Dhruv", gender: "male" },
  { seed: "Brad", name: "Brad", gender: "male" },
  { seed: "Daniel", name: "Daniel", gender: "male" },
  { seed: "Kabir", name: "Kabir", gender: "male" },
  { seed: "Pranav", name: "Pranav", gender: "male" },
  { seed: "Ananya", name: "Ananya", gender: "female" },
  { seed: "Alia", name: "Alia", gender: "female" },
  { seed: "Grace", name: "Grace", gender: "female" },
  { seed: "Aadhya", name: "Aadhya", gender: "female" },
  { seed: "Chloe", name: "Chloe", gender: "female" },
  { seed: "Divya", name: "Divya", gender: "female" },
  { seed: "Emma", name: "Emma", gender: "female" },
  { seed: "Nisha", name: "Nisha", gender: "female" },
  { seed: "Olivia", name: "Olivia", gender: "female" },
  { seed: "Shreya", name: "Shreya", gender: "female" },
  { seed: "Sofia", name: "Sofia", gender: "female" },
  { seed: "Zara", name: "Zara", gender: "female" },
];

export function normalizeSocialUrl(platform: SocialPlatformKey, raw: string): string {
  const val = (raw || "").trim();
  if (!val) return "";
  if (/^https?:\/\//i.test(val)) return val;
  const clean = val.replace(/^@+/, "");
  switch (platform) {
    case "x":
      return val.includes(".") ? `https://${val}` : `https://x.com/${clean}`;
    case "instagram":
      return val.includes(".") ? `https://${val}` : `https://instagram.com/${clean}`;
    case "youtube":
      return val.includes(".") ? `https://${val}` : `https://youtube.com/@${clean}`;
    case "telegram":
      return val.includes(".") ? `https://${val}` : `https://t.me/${clean}`;
    case "whatsapp":
      return val.includes(".") ? `https://${val}` : `https://wa.me/${clean.replace(/[^\d]/g, "")}`;
    default:
      return `https://${val}`;
  }
}
