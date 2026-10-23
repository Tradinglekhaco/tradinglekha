# Multi-Account Trading & Unified Leaderboard

## 1. Overview
Tradle supports multi-account trading across distinct asset classes while maintaining a unified, fair percentage-based leaderboard.

---

## 2. Multi-Account Structure
Users can operate up to 3 specialized accounts with isolated trade tracking, equity curves, and P&L metrics:
1. **Binary Account** (`binary`): Short-expiry binary options (Quotex, PocketOption, Deriv).
2. **Gold & Commodities Account** (`gold`): XAUUSD, Silver, Crude Oil, and global Forex/Crypto pairs via MT4/MT5.
3. **Indian Market Account** (`indian`): NSE/BSE Equity, Nifty, BankNifty F&O via Zerodha Kite, Groww, AngelOne.

Each account maintains its own P&L dashboard and balance, while allowing switching via the profile switcher in the top navigation.

---

## 3. Unified Ranking Formula (Return %)
To prevent large capital accounts from dominating leaderboard rankings through absolute dollar volume alone, rankings are strictly determined by percentage Return %:

$$\text{Return } \% = \left(\frac{\text{Total Net Profit}}{\text{Total Starting Capital}}\right) \times 100$$

### Critical Calculation Rules:
1. **USD Conversion**: Each trade's P&L is converted to base USD using the daily exchange rate.
2. **Multi-Account Aggregation**: If a user trades across 1, 2, or all 3 accounts, their total profit and total starting capital are summed across the active accounts. Simple averages of returns are **never** used.
3. **P&L Isolation**: Only realized trade profit/loss is counted. Deposits and withdrawals do not count toward profit.
4. **Rank Assignment**: Rank #1 is awarded to the highest percentage Return %.

---

## 4. Verification & Fairness Enforcement

### Two Verification Tiers:
- **Verified Trader**: Connected via read-only broker API sync. Eligible for sponsor contests and verified leaderboard placement.
- **Unverified Trader**: Trades uploaded via manual CSV. Tagged with an "Unverified" badge; excluded from prize pools.

### Automated CSV Anti-Cheat Checks:
- **Demo File Rejection**: Files containing "Demo" or paper-trading signatures are rejected.
- **Duplicate Upload Detection**: Identical CSV files uploaded by different users are flagged.
- **Round Balance Detection**: Starting balances matching exact defaults (e.g. ₹10,000, $10,000, $100,000) trigger admin inspection.
- **Format Validation**: Files failing known broker headers are rejected.
- **Extreme Return Auto-Flag**: Unrealistic returns (e.g. $>+500\%$ in 7 days) are routed to Admin Review rather than automatically published.

---

## 5. Key Files
- **Account Filtering Engine**: [`src/lib/trade-accounts.ts`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/lib/trade-accounts.ts)
- **Currency Engine**: [`src/lib/exchange-rate.ts`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/lib/exchange-rate.ts)
- **Leaderboard API**: [`src/app/api/leaderboard/route.ts`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/api/leaderboard/route.ts)
- **Leaderboard UI**: [`src/components/leaderboard/leaderboard-table.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/components/leaderboard/leaderboard-table.tsx)
