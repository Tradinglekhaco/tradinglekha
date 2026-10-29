# Trade Replay Engine — API Setup & Integration Guide

This guide explains how the **Trade Replay** feature works, how to use it immediately with the built-in calibrated engine, and how to connect real-world market data APIs for live historical candlestick feeds.

---

## 1. System Overview

Trade Replay uses a two-tier architecture:
1. **Frontend Charting:** Powered by **TradingView Lightweight Charts** (`@tradingview/lightweight-charts`), giving users authentic TradingView candlesticks, time scrubbing, and crosshairs inside TradingLekha's custom design.
2. **Candle Data Provider:** Handled on the backend via `src/lib/replay/candle-provider.ts` and `/api/trades/[id]/replay`.

### Current State (Out-of-the-Box Demo Mode)
You do **not** need an API key to test or demo the feature right now. The built-in **Calibrated Engine** automatically reconstructs:
* 20 previous pre-trade candles leading into the trade
* In-trade candles matching the actual entry, exit, stop loss, and target prices
* 20 post-trade continuation candles
* Directional entry markers (green arrow for LONG, red arrow for SHORT) and exit markers with P&L.

---

## 2. Supported Market Data APIs & How to Get Them

When you are ready to fetch historical candles directly from market feeds, you can connect any of the following providers:

### Option A: Binance Public API (Best for Crypto — 100% FREE, No Key Needed)
* **Coverage:** BTC, ETH, SOL, and all crypto pairs.
* **Cost:** Free.
* **API Key:** None required! Binance exposes a public historical klines endpoint.
* **How to enable:**
  In your `.env` or `.env.local` file, add:
  ```env
  REPLAY_DATA_PROVIDER=binance
  ```
  The system will automatically query `https://api.binance.com/api/v3/klines` for crypto symbols like `BTCUSDT`, `ETHUSDT`, etc.

---

### Option B: Twelve Data (Best for US Stocks & Forex)
* **Coverage:** US Equities (AAPL, TSLA, NVDA), Forex (EUR/USD, GBP/USD), Indices, and Crypto.
* **Cost:** Free tier includes **800 API credits/day** (plenty for trade replays).
* **How to get your API Key:**
  1. Go to [https://twelvedata.com/](https://twelvedata.com/) and click **Get Free API Key**.
  2. Sign up with your email.
  3. Copy your API Key from the dashboard.
* **How to configure:**
  1. Add to `.env.local`:
     ```env
     REPLAY_DATA_PROVIDER=twelvedata
     TWELVEDATA_API_KEY=your_twelvedata_api_key_here
     ```
  2. The endpoint in Twelve Data is:
     `GET https://api.twelvedata.com/time_series?symbol={SYMBOL}&interval={INTERVAL}&apikey={KEY}&outputsize=60`

---

### Option C: Yahoo Finance (Unofficial Free Global & Indian Market Feed)
* **Coverage:** US Stocks, Global Stocks, Indian NSE/BSE tickers (e.g. `RELIANCE.NS`, `TCS.NS`, `^NSEI`).
* **Cost:** Free.
* **How to install:**
  Run in the `tradinglekha` folder:
  ```bash
  npm install yahoo-finance2
  ```
* **Sample usage snippet in `src/lib/replay/candle-provider.ts`:**
  ```ts
  import yahooFinance from 'yahoo-finance2';

  const results = await yahooFinance.chart(trade.symbol, {
    period1: new Date((entryTimestamp - 25 * tfSeconds) * 1000),
    period2: new Date((exitTimestamp + 25 * tfSeconds) * 1000),
    interval: '5m',
  });
  ```

---

### Option D: Indian Brokers (Zerodha Kite Connect / Dhan HQ)
If your primary users trade Indian Equities & F&O:

#### 1. Dhan HQ Historical Data API (Free for Dhan account holders)
* Go to [https://dhanhq.co/](https://dhanhq.co/) and generate your API Access Token.
* Call the historical daily/intraday candle endpoint with the security ID and exchange segment.

#### 2. Zerodha Kite Connect
* Subscribe to Kite Connect Historical Data add-on at [https://kite.trade/](https://kite.trade/).
* Endpoint: `GET /instruments/historical/{instrument_token}/{interval}?from={from}&to={to}`.

---

## 3. Configuration Summary

In `tradinglekha/.env.local`:

```env
# Choose: "auto", "binance", "twelvedata", or "calibrated"
REPLAY_DATA_PROVIDER=auto

# Optional Provider Keys
TWELVEDATA_API_KEY=your_key_here
POLYGON_API_KEY=your_key_here
```

---

## 4. How the Replay UI Works
1. Navigate to **Trade Replay** in the left sidebar.
2. Select any logged trade from the top dropdown, or click **Replay Trade** from any trade row in **Trade Logs**.
3. Use the timeline slider or click **Play Replay** to step through the trade at 0.5x, 1x, 2x, or 4x speed.
4. The right-hand inspector displays entry reasons, discipline rule adherence, and risk/reward metrics alongside the TradingView chart.
