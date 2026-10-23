# AI Vision OCR & Monthly Scan Quotas

## 1. Overview
Tradle includes an AI OCR engine that parses terminal screenshots (Zerodha Kite, Groww, AngelOne, MetaTrader 4/5, Quotex, Binance, TradingView) to extract symbols, execution timestamps, position sizes, side (LONG/SHORT), stop loss, target, fees, and realized P&L.

To support sustainable operations and prevent abuse, each plan tier is assigned a strict monthly scan quota.

---

## 2. Quota Allocation by Plan

| Plan Tier | Monthly Quota | Reset Cadence | Target User Profile |
| :--- | :--- | :--- | :--- |
| **Basic (Free)** | **10 AI Scans / Month** | 1st of each calendar month | Casual or swing traders logging key setups |
| **Pro (Monthly)** | **150 AI Scans / Month** | 1st of each calendar month | Active intraday & momentum traders |
| **Premium (Yearly ₹1500)** | **1,000 AI Scans / Month** | 1st of each calendar month | High-frequency traders & multi-account operators |

---

## 3. Quota Tracking & Enforcement Architecture

### Monthly Key & User Schema
The database tracks scan usage on the `User` model:
- `aiScansUsedMonth Int?`: Number of scans consumed in the active cycle.
- `aiScansMonthKey String?`: Month identifier formatted as `YYYY-MM` (e.g. `2026-10`).

When a user initiates an OCR extraction:
1. `checkAndConsumeAiScan(userId, tier)` checks if `aiScansMonthKey === currentMonthKey`.
2. If the month has rolled over, `aiScansUsedMonth` automatically resets to 0.
3. If `used >= totalLimit`, the request is rejected with HTTP `429 Too Many Requests`:
   ```json
   {
     "error": "Monthly AI scan quota reached (10/10 scans used). Quota resets on Nov 1, 2026. Upgrade your plan to unlock more scans.",
     "quotaExhausted": true,
     "remaining": 0,
     "totalLimit": 10,
     "used": 10,
     "resetDate": "Nov 1, 2026"
   }
   ```
4. If permitted, `aiScansUsedMonth` is incremented and the updated balance (`remaining`, `used`, `resetDate`) is returned.

---

## 4. User Profile & Settings Experience
The redesigned Profile page ([`src/app/dashboard/settings/client-page.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/dashboard/settings/client-page.tsx)) features an interactive AI Vision Tracker:
- **Remaining Quota Counter**: E.g. `8 / 10 remaining` (Basic) or `142 / 150` (Pro).
- **Animated Progress Bar**: Color-coded (Gradient for healthy, Amber when $\le 5$, Rose when $\le 2$).
- **Reset Countdown**: Explicitly informs the trader when their credits refresh.
- **Instant Upgrade Link**: Direct path to `/pricing`.

---

## 5. Files & Endpoints
- **Quota Engine**: [`src/lib/ai-quota.ts`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/lib/ai-quota.ts)
- **OCR Execution API**: [`src/app/api/ai/ocr/route.ts`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/api/ai/ocr/route.ts)
- **Quota Query API**: [`src/app/api/user/ai-quota/route.ts`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/api/user/ai-quota/route.ts)
- **Profile UI**: [`src/app/dashboard/settings/client-page.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/dashboard/settings/client-page.tsx)
