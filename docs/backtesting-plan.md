# TradingLekha Backtesting & Bar Replay Studio — Plan

> **Status:** Saved in docs on hold — no implementation started yet.

---

## 1. Does `Alinnovatri/FX-Replay-Challenge` contain the backtesting setup?

**No.** That repository is a **full-stack conversion/landing-page coding challenge** ("Try FX Replay Free" landing page + signup flow + `POST /users`, `PATCH /users/:id`, `GET /users` REST API with Drizzle ORM, Neon Postgres/PGlite, Zod validation, and PostHog tracking).

It does **not** contain a reusable historical market data pipeline, candlestick replay engine, simulated order execution engine, SL/TP hit detection, or backtest session analytics.

**The good news:** TradingLekha already has **TradingView `lightweight-charts` (`^5.2.1`)**, Next.js 16, React 19, Prisma + PostgreSQL, Tailwind, and Recharts installed — so building a real FX-Replay-style Backtesting Studio directly inside your app is straightforward and keeps everything native to your auth, theme, and navigation.

---

## 2. How We Will Build It (Architecture)

```mermaid
flowchart LR
    A["Historical Data Layer\n(Binance Klines + CSV Upload\n+ Optional FX/Index Feed)"] --> B["Candle Engine\n(OHLCV Normalization\n& Timeframe Aggregation)"]
    B --> C["Replay Controller\n(Play/Pause, Step ±1,\nSpeed 0.5x–10x, Jump to Date)"]
    C --> D["lightweight-charts v5\n(Candlesticks, Volume,\nEntry/SL/TP Price Lines)"]
    D --> E["Paper Execution Engine\n(Market/Limit, Risk %,\nAuto SL/TP Fill Detection)"]
    E --> F["Backtest Session Store\n(Separate Prisma Tables /\nLocal-first Draft Cache)"]
    F --> G["Session Analytics\n(Win Rate, Equity Curve,\nProfit Factor, Max DD, R:R)"]
```

### Key Design Principle
Backtest trades live in **separate session tables** (or a separate `BACKTEST` mode), completely isolated from the user's real Trade Log, P&L, and Discipline Score.

---

## 3. Phased Implementation Plan

### Phase 1 — Historical Data & Candle Engine
- **Built-in free crypto data proxy** (`/api/backtest/candles`):
  - Fetches historical OHLCV klines from Binance's public REST API (no API key required) for popular pairs (`BTCUSDT`, `ETHUSDT`, `SOLUSDT`, `BNBUSDT`, etc.) with caching so repeated sessions load instantly.
- **Universal CSV Uploader (for NIFTY, BankNIFTY, Forex, Stocks, Gold):**
  - Client-side CSV parser supporting standard columns (`timestamp`/`date`/`time`, `open`, `high`, `low`, `close`, `volume`).
  - Users can replay any historical dataset they already have from TradingView, brokers, or NSE exports without rate limits or paid feeds.
- **Timeframe Resampler (`src/lib/backtest/candle-engine.ts`):**
  - Aggregates lower-timeframe candles cleanly into `1m`, `5m`, `15m`, `1h`, `4h`, and `1D` without lookahead bias (the higher timeframe candle only reveals prices up to the current replay timestamp).

### Phase 2 — Replay Engine & Interactive Chart UI
- **New route:** `/dashboard/backtest` (added to desktop sidebar & mobile drawer).
- **Chart component (`lightweight-charts` v5):**
  - Crisp light/dark theme matching TradingLekha's palette.
  - Candlesticks + volume histogram + crosshair readout.
  - On-chart horizontal price lines for **Active Entry**, **Stop-Loss (red)**, and **Take-Profit (green)**.
- **Replay Control Bar:**
  - **Play / Pause** (`Space` hotkey)
  - **Step Forward +1 candle** (`→` hotkey) & **Step Back −1 candle** (`←` hotkey)
  - **Speed selector:** `0.5x`, `1x`, `2x`, `5x`, `10x`
  - **Jump to Date / Reset Session**
  - **Replay timestamp & progress scrubber**

### Phase 3 — Paper Trading & Order Execution Engine
- **Simulated Order Engine (`src/lib/backtest/execution-engine.ts`):**
  - Pure TypeScript state machine (zero UI coupling, easy to test).
  - Supports **Market Buy / Market Sell** and optional **Limit / Stop orders**.
  - **Risk calculator:** Enter either **fixed quantity** or **Risk % of balance** — auto-calculates position size from Entry → SL distance.
  - **Candle-by-candle fill check:**
    - When advancing a candle, checks `low`/`high` against active SL and TP.
    - If both SL and TP sit inside the same candle, defaults conservatively to **SL hit first** (prevents unrealistic optimistic backtests).
    - Tracks floating unrealized P&L, closed realized P&L, balance, commission/slippage buffer (optional), and R-multiple.

### Phase 4 — Session Analytics & Learning Tools
- **Live Session Stats Strip:** Balance, Net P&L, Return %, Win Rate, Profit Factor, Avg R:R, Max Drawdown, Total Trades.
- **Session Equity Curve** (using Recharts, matching existing dashboard styling).
- **Trade-by-Trade Review List:** Click any completed backtest trade to jump the chart back to its entry/exit candle.
- **Notes & Playbook Export:** Let users write quick notes on a setup or save a winning setup idea straight to their TradingLekha Notes/Playbook.

### Phase 5 — Persistence (Optional DB Sync)
- **Option A (Fastest MVP):** Save sessions in `localStorage` first so users can test immediately with zero DB migration.
- **Option B (Recommended for production):** Add two small Prisma models:
  - `BacktestSession` (`id`, `userId`, `name`, `symbol`, `timeframe`, `startingBalance`, `currentBalance`, `source`, `createdAt`, `updatedAt`)
  - `BacktestTrade` (`id`, `sessionId`, `side`, `entryPrice`, `exitPrice`, `stopLoss`, `takeProfit`, `qty`, `pnl`, `rMultiple`, `entryTime`, `exitTime`, `status`, `note`)
- Add `/api/backtest/sessions` CRUD routes matching TradingLekha's existing auth pattern.

---

## 4. Proposed File Structure

| File | Purpose |
| :--- | :--- |
| `src/lib/backtest/types.ts` | Shared candle, order, position, and session TypeScript types |
| `src/lib/backtest/candle-engine.ts` | CSV parser, normalization, and leak-free timeframe resampling |
| `src/lib/backtest/execution-engine.ts` | Order sizing, SL/TP hit detection, P&L, drawdown, and stats |
| `src/app/api/backtest/candles/route.ts` | Cached proxy for free historical OHLCV data (Binance public API) |
| `src/app/api/backtest/sessions/route.ts` | Optional DB persistence for saved sessions & trades |
| `src/components/backtest/replay-chart.tsx` | `lightweight-charts` v5 wrapper with live Entry/SL/TP price lines |
| `src/components/backtest/backtest-studio.tsx` | Main studio UI (toolbar, chart, order ticket, stats, trade log) |
| `src/app/dashboard/backtest/page.tsx` | Route entry page |

---

## 5. Recommended Starting Scope

To ship fast and let users learn immediately:
1. Start with **Phase 1–4** using **Binance public historical data + CSV Upload** and **`localStorage` session saving** (no API keys, no DB migration required to test).
2. Verify replay smoothness, order sizing, SL/TP fills, and analytics accuracy on both desktop and mobile.
3. Add **Phase 5 (Prisma DB sync)** + Forex/Indian index data feed once you like the workflow.

---

## Open Decisions Before Starting
1. Do you want **local-first (`localStorage`)** for the first version or **PostgreSQL/Prisma persistence** right from day one?
2. Which **default symbol/market** should open first in the studio (e.g., `BTCUSDT`, `EURUSD`, or `NIFTY` sample CSV)?
3. Do you want **backtest trades** strictly isolated from the live Trade Log (recommended)?
