# Data Retention & 14-Day Grace Period System

## 1. Overview
TradingLekha enforces a structured, fair, and high-performance data retention lifecycle designed to reward committed traders with long-term analytics while maintaining lean database efficiency.

---

## 2. Retention Tiers & Durations

| Plan Tier | Historical Data Retention | Features |
| :--- | :--- | :--- |
| **Basic (Free)** | **90 Calendar Days** (Rolling Window) | Most recent 90 days preserved; sliding daily pruning |
| **Pro (Monthly)** | **2 Years (730 Days)** | Multi-year historical edge analysis & 14-day grace period |
| **Premium (Yearly)** | **Lifetime Storage** (Permanent Archive) | Permanent storage with zero automatic pruning |

---

## 3. Sliding Window Rolling Pruning (Basic Plan)
The Basic plan utilizes a rolling window mechanism:
- As long as user trades span $\le 90$ days from the current date, all records remain intact.
- On **Day 91**, trades logged on **Day 1** are systematically pruned.
- On **Day 92**, trades logged on **Day 2** are pruned.
- The window continuously slides forward day-by-day, preserving the most recent 90 days.

---

## 4. 14-Day (2-Week) Non-Renewal Grace Period (Pro Users)
When a Pro trader's subscription period ends without immediate renewal:
1. **Immediate Access Reversion**: Advanced Pro features (AI Coach, custom playbooks) temporarily revert to Basic capabilities.
2. **2-Year Data Safety Net**: Rather than instantly truncating historical trades older than 90 days, **Tradle preserves the user's entire 2-year trade history for an exact 14-day (2-week) Grace Period**.
3. **Interactive Dashboard Countdown**:
   - A high-visibility banner appears at the top of the user's dashboard showing the remaining days:
     `"🛡️ 14-Day Data Grace Period Active (X Days Remaining): Your 2-year trade history is preserved for X more days."`
   - Includes real-time indicators of how many historical trades are at risk if the grace period lapses.
   - Provides 1-click renewal CTAs.
4. **Outcome**:
   - **User Renews within 14 Days**: 2-year storage and all Pro features are restored immediately with zero data loss.
   - **14 Days Lapse without Renewal**: Account officially downgrades to Basic 90-day retention, and trades older than 90 days are pruned.

---

## 5. Pre-Expiry Renewal Warning
If an active Pro plan is within **5 days** of expiration, an amber countdown banner notifies the trader:
`"⚠️ Upcoming Renewal Alert: Your Pro Plan ends in X days. Renew now to avoid losing 2-year storage and 150 AI scans/month."`

---

## 6. Architecture & Implementation

### Files:
- **Calculation Engine**: [`src/lib/data-retention.ts`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/lib/data-retention.ts)
  - `getUserRetentionStatus(userId)`: Computes active retention window, grace period flag, days remaining, at-risk trade counts.
  - `pruneUserOldTrades(userId)`: Executes rolling deletions for trades older than the user's effective cutoff date.
- **API Endpoint**: [`src/app/api/jobs/data-retention/route.ts`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/api/jobs/data-retention/route.ts)
  - `GET`: Returns real-time user retention status.
  - `POST`: Invokes rolling pruning worker.
- **UI Component**: [`src/components/subscription-status-banner.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/components/subscription-status-banner.tsx)
  - Injected directly at the top of [`src/app/dashboard/page.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/dashboard/page.tsx).
- **Support FAQ**: [`src/app/dashboard/support/page.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/dashboard/support/page.tsx)
  - Interactive knowledge base with full explanations of 90-day rolling pruning, 2-year Pro storage, and the 14-day grace period.
