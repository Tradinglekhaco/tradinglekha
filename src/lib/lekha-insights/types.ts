export type Tone = 'danger' | 'warning' | 'success' | 'info';

export type Category =
  | 'after-loss' | 'revenge' | 'overtrading' | 'martingale' | 'fomo' | 'impulse'
  | 'overconfidence' | 'emotional' | 'disposition' | 'risk-sizing'
  | 'discipline' | 'edge' | 'getting-started';

/** What you pass in. Map your DB / parsed-CSV trade to this shape (see INTEGRATION.md). */
export interface TradeInput {
  id: string;
  symbol: string;
  side?: 'long' | 'short';
  openTime: number | string | Date;
  closeTime?: number | string | Date;
  entryPrice?: number;
  exitPrice?: number;
  quantity?: number;
  /** Net realised P&L for the trade, in account currency. Required. */
  pnl: number;
  /** Planned risk in account currency (1R). Best size signal if you have it. */
  riskAmount?: number;
  /** Stop-loss price if the user set one. null/undefined = no stop. */
  stopLoss?: number | null;
  /** Journal tags / emotions the user picked, e.g. ['fomo','calm','revenge']. */
  tags?: string[];
}

/** Internal normalised trade (timestamps are epoch ms). */
export interface Trade extends Omit<TradeInput, 'openTime' | 'closeTime' | 'tags'> {
  openTime: number;
  closeTime: number;
  tags: string[];
}

export interface Insight {
  id: string;
  category: Category;
  tone: Tone;
  headline: string;
  message: string;
  /** One concrete rule the trader can adopt. */
  action?: string;
  /** Short pill text, e.g. "38% after a loss". */
  metric: string;
  /** 0-100, used for ordering. */
  severity: number;
  sampleSize: number;
  /** Trades that triggered this insight (for the "view trades" link). */
  tradeIds: string[];
  /** True if any triggering trade is within the recent window. */
  recent: boolean;
}

export interface EngineConfig {
  minTrades: number;            // below this, show the "getting started" bar
  minSample: number;            // min sample for win-rate based insights
  recentWindow: number;         // last N trades count as "recent"
  maxInsights: number;
  revengeWindowMin: number;     // re-entry within X min of a loss
  revengeSizeUp: number;        // size multiple vs the losing trade
  martingaleFactor: number;     // size multiple after a loss
  overtradeMultiplier: number;  // x median trades/day
  overtradeMinTrades: number;   // never flag days below this many trades
  chaseWindowMin: number;
  overconfWinStreak: number;
  overconfSizeUp: number;
  holdRatio: number;            // loser hold time / winner hold time
  lossSpiral: number;           // losses in a day that should end the session
  currencySymbol: string;
  locale: string;
}

export const DEFAULT_CONFIG: EngineConfig = {
  minTrades: 10, minSample: 5, recentWindow: 20, maxInsights: 8,
  revengeWindowMin: 15, revengeSizeUp: 1.25, martingaleFactor: 1.5,
  overtradeMultiplier: 1.75, overtradeMinTrades: 6, chaseWindowMin: 30,
  overconfWinStreak: 3, overconfSizeUp: 1.4, holdRatio: 1.5, lossSpiral: 3,
  currencySymbol: '', locale: 'en-IN',
};

export type Detector = (ts: Trade[], cfg: EngineConfig) => Insight | null;
