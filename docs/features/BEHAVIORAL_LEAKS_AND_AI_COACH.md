# Behavioral Leak Detection & Execution Analytics

## 1. Overview
The Behavioral Analysis Engine evaluates trading psychology, execution discipline, and performance anomalies to prevent capital erosion from cognitive biases (tilt, FOMO, loss aversion, revenge trading).

---

## 2. Behavioral Leak Detection & Feedback Preference

### Feedback Preference Toggle
Traders can customize how insights are delivered directly on their dashboard:
- **Negative / Critical Mode (Default)**: Highlights structural leaks, execution anomalies, and deviations from process:
  - **Asymmetric Loss Holding**: Identifies when losing trades are held significantly longer than winners ($>1.5\times$ hold time disparity).
  - **Tilt / Revenge Clusters**: Flags rapid executions following stop-outs with low win rates and elevated emotion tags.
  - **Plan Breaches**: Quantifies direct financial losses resulting from ignoring pre-trade checklists.
  - **Recurring Leaks**: Aggregates the dollar cost of repeated execution errors (e.g. chasing breakouts without confirmation).
- **Positive / Reinforcement Mode**: Emphasizes execution strengths, rule adherence streaks, and setups with consistent edge.

### Layout Optimization
The behavioral analysis card was removed from beside Net Daily P&L, allowing Net Daily P&L to take full row presence, while real-time behavioral insights are presented dynamically on the dashboard control bar.

---

## 3. Institutional Execution Diagnostics in Analytics
Algorithmic diagnostics are embedded directly into [`src/app/dashboard/analytics/page.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/dashboard/analytics/page.tsx) under a dedicated interactive tab:
- **Time Horizons**:
  - `Monthly`: Strategic review of win-rate, consistency, and profit factor across calendar months.
  - `Weekly`: Momentum analysis of session sequences and fatigue patterns.
  - `Daily`: Day-by-day P&L, hold times, and checklist adherence.
  - `Specific Trades`: Drilldown into individual executions with flagged anomalies and edge tags.
- **View Switcher**:
  - `Overall Summary`: Macro metrics, behavioral leak breakdown, and top edge patterns.
  - `Per-Day Breakdown`: Detailed calendar grid with session notes and daily P&L.
- **Redirection**:
  - The standalone `/dashboard/ai-coach` route redirects cleanly to `/dashboard/analytics`.
  - The human mentorship feature **Coach** (`/dashboard/coach`) remains active in the sidebar with a **SOON** badge and waitlist notifications.

---

## 4. Key Files
- **Execution Diagnostics**: [`src/components/analytics/execution-diagnostics.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/components/analytics/execution-diagnostics.tsx)
- **Analytics Page**: [`src/app/dashboard/analytics/page.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/dashboard/analytics/page.tsx)
- **Dashboard Behavioral Card**: [`src/app/dashboard/page.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/dashboard/page.tsx)
