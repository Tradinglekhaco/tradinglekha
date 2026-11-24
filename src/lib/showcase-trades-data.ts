// Showcase Realistic Multi-Date Trades Dataset Engine
// Contains 250 realistic historical trades and calculated metrics matching the institutional showcase design.

export interface ShowcaseTrade {
  id: string;
  symbol: string;
  market: "Futures" | "Equity" | "Crypto";
  side: "LONG" | "SHORT";
  entryPrice: number;
  exitPrice: number;
  size: number;
  grossPnl: number;
  fees: number;
  netPnl: number;
  openedAt: string;
  closedAt: string;
  holdMinutes: number;
  timeframe: string;
  setup: string;
  grade: "A+" | "A" | "B" | "C" | "F";
  tradeType: "Scalp" | "Day" | "Swing";
  session: "Asia" | "London" | "NY AM" | "NY PM";
  mistake?: string;
  followedPlan: boolean;
  status: "WIN" | "LOSS" | "BREAKEVEN";
}

// Fixed Key Oct 2026 Calendar days to strictly match the reference video
export const SHOWCASE_CALENDAR_OCT_2026 = [
  { day: 1, date: "2026-10-01", weekday: "THU", pnl: 960, trades: 2, winRate: 100 },
  { day: 2, date: "2026-10-02", weekday: "FRI", pnl: -360, trades: 1, winRate: 0 },
  { day: 5, date: "2026-10-05", weekday: "MON", pnl: 0, trades: 2, winRate: 50 },
  { day: 6, date: "2026-10-06", weekday: "TUE", pnl: 1900, trades: 2, winRate: 100 },
  { day: 7, date: "2026-10-07", weekday: "WED", pnl: -1100, trades: 2, winRate: 0 },
  { day: 19, date: "2026-10-19", weekday: "MON", pnl: 1300, trades: 2, winRate: 50 },
  { day: 21, date: "2026-10-21", weekday: "WED", pnl: 1440, trades: 3, winRate: 100 },
  { day: 23, date: "2026-10-23", weekday: "FRI", pnl: 820, trades: 2, winRate: 100 },
  { day: 27, date: "2026-10-27", weekday: "TUE", pnl: -480, trades: 1, winRate: 0 },
  { day: 29, date: "2026-10-29", weekday: "THU", pnl: 1150, trades: 2, winRate: 100 },
];

// 250 Realistic Multi-Date Trades (spanning July to November 2026)
export const SHOWCASE_TRADES: ShowcaseTrade[] = (() => {
  const list: ShowcaseTrade[] = [];
  const setups = [
    "4h FVG + 5min iFVG + CISD + stop hunt",
    "4h FVG + 1min iFVG + CISD + Displacement",
    "Opening Range Breakout + VWAP Bounce",
    "Asian Killzone Liquidity Sweep",
    "SMT Divergence: NQ vs ES",
    "Judas Swing + London Low Sweep",
    "Order Block Retest",
    "Mean Reversion",
  ];

  const symbols = [
    { s: "MNQ", market: "Futures" as const, basePrice: 20450 },
    { s: "NQ", market: "Futures" as const, basePrice: 20450 },
    { s: "ES", market: "Futures" as const, basePrice: 5880 },
    { s: "NIFTY50", market: "Equity" as const, basePrice: 24800 },
    { s: "BANKNIFTY", market: "Equity" as const, basePrice: 51200 },
    { s: "RELIANCE", market: "Equity" as const, basePrice: 2980 },
  ];

  const sessions = ["London", "NY AM", "NY PM", "Asia"] as const;
  const grades = ["A+", "A", "B", "C", "F"] as const;

  // Anchor specific trades from Oct 2026
  SHOWCASE_CALENDAR_OCT_2026.forEach((cal, i) => {
    list.push({
      id: `trade_oct_${cal.day}_1`,
      symbol: i % 2 === 0 ? "MNQ" : "BANKNIFTY",
      market: i % 2 === 0 ? "Futures" : "Equity",
      side: cal.pnl >= 0 ? "LONG" : "SHORT",
      entryPrice: 20450 + i * 15,
      exitPrice: 20450 + i * 15 + (cal.pnl >= 0 ? 35 : -25),
      size: 2,
      grossPnl: cal.pnl >= 0 ? cal.pnl + 18 : cal.pnl - 18,
      fees: 18,
      netPnl: cal.pnl,
      openedAt: `${cal.date}T14:35:00.000Z`,
      closedAt: `${cal.date}T15:20:00.000Z`,
      holdMinutes: 45,
      timeframe: "5m",
      setup: setups[i % setups.length],
      grade: cal.pnl >= 1000 ? "A+" : cal.pnl > 0 ? "A" : cal.pnl === 0 ? "B" : "C",
      tradeType: i % 3 === 0 ? "Scalp" : "Day",
      session: "NY AM",
      mistake: cal.pnl < 0 ? (i % 2 === 0 ? "FOMO" : "Chased") : undefined,
      followedPlan: cal.pnl >= 0,
      status: cal.pnl > 0 ? "WIN" : cal.pnl < 0 ? "LOSS" : "BREAKEVEN",
    });
  });

  // Generate remaining trades across Jul 1 to Nov 20, 2026 (total 250 trades)
  const startDate = new Date("2026-07-02T09:30:00.000Z").getTime();
  const endDate = new Date("2026-11-20T16:00:00.000Z").getTime();
  const totalNeeded = 250 - list.length;

  for (let i = 0; i < totalNeeded; i++) {
    const timeOffset = startDate + (i / totalNeeded) * (endDate - startDate);
    const d = new Date(timeOffset);
    // Skip weekends
    if (d.getUTCDay() === 0 || d.getUTCDay() === 6) continue;

    const symObj = symbols[i % symbols.length];
    const isWin = i % 100 < 56; // 56% win rate
    const pnl = isWin
      ? Math.round(180 + (Math.sin(i * 1.7) * 0.5 + 0.5) * 1150)
      : -Math.round(120 + (Math.cos(i * 2.1) * 0.5 + 0.5) * 580);
    const fees = Math.round(8 + (i % 5) * 2.5);

    list.push({
      id: `trade_gen_${i + 1}`,
      symbol: symObj.s,
      market: symObj.market,
      side: i % 2 === 0 ? "LONG" : "SHORT",
      entryPrice: symObj.basePrice + (i % 50) * 4,
      exitPrice: symObj.basePrice + (i % 50) * 4 + (isWin ? 24 : -18),
      size: 1 + (i % 3),
      grossPnl: pnl + fees,
      fees,
      netPnl: pnl,
      openedAt: d.toISOString(),
      closedAt: new Date(d.getTime() + (20 + (i % 60)) * 60000).toISOString(),
      holdMinutes: 20 + (i % 60),
      timeframe: i % 4 === 0 ? "1m" : i % 4 === 1 ? "3m" : i % 4 === 2 ? "5m" : "15m",
      setup: setups[i % setups.length],
      grade: isWin ? (pnl > 800 ? "A+" : "A") : pnl > -300 ? "B" : pnl > -600 ? "C" : "F",
      tradeType: i % 2 === 0 ? "Scalp" : "Day",
      session: sessions[i % sessions.length],
      mistake: !isWin ? (i % 4 === 0 ? "FOMO" : i % 4 === 1 ? "Bored" : i % 4 === 2 ? "Revenge trade" : "Chased") : undefined,
      followedPlan: isWin || (i % 3 === 0),
      status: isWin ? "WIN" : "LOSS",
    });
  }

  // Sort chronologically
  list.sort((a, b) => new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime());
  return list;
})();

// Cumulative Equity Curve Points
export const SHOWCASE_EQUITY_CURVE = (() => {
  const points: { date: string; value: number }[] = [];
  let cum = 0;
  const sampled = SHOWCASE_TRADES.filter((_, idx) => idx % 4 === 0);

  sampled.forEach((t) => {
    cum += t.netPnl;
    points.push({
      date: new Date(t.openedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      value: Math.max(0, cum),
    });
  });

  // Ensure last point ends at +$16,005 as in reference
  if (points.length > 0) {
    points[points.length - 1].value = 16005;
  }
  return points;
})();

// Donut Aggregates
export const SHOWCASE_DONUTS = {
  byMarket: [
    { name: "Futures", percentage: 86, pnl: 13739, color: "#10b981", trades: 108 },
    { name: "Equity", percentage: 14, pnl: 2266, color: "#6366f1", trades: 24 },
  ],
  bySymbol: [
    { name: "MNQ", percentage: 77, pnl: 15540, color: "#10b981", count: 96 },
    { name: "NQ", percentage: 12, pnl: -840, color: "#f43f5e", count: 18 },
    { name: "MES", percentage: 11, pnl: 1305, color: "#3b82f6", count: 14 },
  ],
};

// Bar Charts: Grade and Type
export const SHOWCASE_BARS = {
  pnlByGrade: [
    { grade: "A+", pnl: 12400, color: "#10b981" },
    { grade: "A", pnl: 7200, color: "#10b981" },
    { grade: "B", pnl: -3800, color: "#71717a" },
    { grade: "C", pnl: -950, color: "#a1a1aa" },
    { grade: "F", pnl: -650, color: "#e4e4e7" },
  ],
  winRateByType: [
    { type: "Scalp", winRate: 52, pnl: 6400, color: "#71717a" },
    { type: "Day", winRate: 68, pnl: 9605, color: "#10b981" },
  ],
};

// Habits & Leaks Waterfall
export const SHOWCASE_WATERFALL = [
  { name: "Gross P&L", value: 20400, isTotal: true },
  { name: "FOMO", value: -680, isLeak: true },
  { name: "Bored", value: -366, isLeak: true },
  { name: "Revenge", value: -255, isLeak: true },
  { name: "Chased", value: -168, isLeak: true },
  { name: "Brokerage & Fees", value: -1005.78, isFee: true },
  { name: "Net P&L", value: 16005, isTotal: true, isFinal: true },
];

// Ranked Setups: Pay Most vs Cost Most
export const SHOWCASE_RANKED_SETUPS = {
  payMost: [
    {
      name: "4h FVG + 5min iFVG + CISD + stop hunt",
      trades: 6,
      winRate: 100,
      avgTrade: 1024,
    },
    {
      name: "4h FVG + 1min iFVG + CISD + Displacement",
      trades: 5,
      winRate: 100,
      avgTrade: 1006,
    },
    {
      name: "Opening Range Breakout + VWAP Bounce",
      trades: 8,
      winRate: 75,
      avgTrade: 680,
    },
    {
      name: "Asian Killzone Liquidity Sweep",
      trades: 12,
      winRate: 67,
      avgTrade: 540,
    },
  ],
  costMost: [
    {
      name: "Chasing Breakout without Retest",
      trades: 4,
      winRate: 0,
      avgTrade: -420,
    },
    {
      name: "Moving Stop Loss on Loser",
      trades: 3,
      winRate: 0,
      avgTrade: -385,
    },
    {
      name: "Counter-trend Fade at High of Day",
      trades: 5,
      winRate: 20,
      avgTrade: -290,
    },
  ],
};

// Prop Firm Accounts
export const SHOWCASE_PROP_ACCOUNTS = [
  {
    firm: "Apex Trader Funding",
    account: "Apex 50K #1",
    status: "FUNDED",
    balance: 51300,
    target: 53000,
    threshold: 48500,
    buffer: 2800,
    payoutEligible: true,
    rules: ["Trailing threshold stops at $50,100", "No daily loss cap on funded", "Minimum 10 trading days for payout"],
  },
  {
    firm: "Topstep",
    account: "Topstep 50K Express",
    status: "FUNDED",
    balance: 52100,
    target: 53000,
    threshold: 48000,
    buffer: 4100,
    payoutEligible: true,
    rules: ["$1,000 max daily loss limit", "Consistency target 50%", "Payouts available next day"],
  },
  {
    firm: "FundedNext",
    account: "Stellar 25K Phase 2",
    status: "EVALUATION",
    balance: 26200,
    target: 26250,
    threshold: 23500,
    buffer: 2700,
    payoutEligible: false,
    rules: ["5% profit target ($1,250)", "10% max overall loss", "5% daily loss limit"],
  },
];

// Study Notes Structure (Matching minimal folder reference)
export const SHOWCASE_STUDY_FOLDERS = [
  { id: "london", name: "London", count: 4, isSelected: true },
];

export const SHOWCASE_STUDY_NOTES = [
  {
    id: "sn-1",
    folderId: "london",
    title: "The Judas swing, trade recap",
    preview: "Before the open London low taken one to two minutes before 9:30. A big objective, done...",
    date: "26 Sep",
    words: 289,
  },
  {
    id: "sn-2",
    folderId: "london",
    title: "SMT: NQ against ES",
    preview: "SMT: NQ against ES When one index takes a high and the other does not, the move is su...",
    date: "24 Sep",
    words: 54,
  },
  {
    id: "sn-3",
    folderId: "london",
    title: "Gaps and inversions",
    preview: "Gaps and inversions A fair value gap is the empty space a fast candle leaves behind. Pric...",
    date: "21 Sep",
    words: 56,
  },
  {
    id: "sn-4",
    folderId: "london",
    title: "Order blocks, episode 1",
    preview: "Order blocks The last opposite candle before the move that broke structure. Only the one...",
    date: "12 Sep",
    words: 46,
  },
];
