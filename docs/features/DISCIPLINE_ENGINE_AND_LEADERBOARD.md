# Discipline Engine & Discipline Board

## 1. Overview
The Discipline Board provides a quantifiable, non-gamified measurement of execution quality, shifting focus from raw P&L (which can reward reckless risk) to sustainable trading habits.

---

## 2. Six Weighted Scoring Pillars

The overall Discipline Score ($0 - 100$) is computed from 6 objective pillars:

| Pillar | Weight | Evaluation Criteria |
| :--- | :--- | :--- |
| **1. Risk Management** | **25%** | Stop-loss defined on every trade, no position sizing violations, risk per trade capped |
| **2. Rule Adherence** | **20%** | Checklist execution percentage, setup alignment, trading strictly within declared playbook |
| **3. Emotional Composure** | **15%** | Absence of revenge trades, disciplined spacing between trades, composure tags |
| **4. Journaling Diligence** | **15%** | Logging executions promptly with screenshot attachments and retrospective notes |
| **5. Consistency & Process** | **15%** | Regular trading schedule, adherence to session boundaries, avoiding overtrading |
| **6. Continuous Improvement** | **10%** | Reviewing tagged mistakes, reducing recurrence of previously identified leaks |

---

## 3. Anti-Gaming Safeguards
To prevent traders from manipulating the discipline leaderboard by taking artificial, zero-risk micro-trades:
- **Minimum Threshold**: Traders must have completed a minimum of **10 qualified trades across at least 3 distinct trading sessions** before their score is ranked on the public Discipline Board.
- **Dynamic Score Updates**: Discipline scores recalculate upon every trade creation, modification, or post-trade journal entry.

---

## 4. Privacy & Financial Discretion
Traders can select their preferred visibility from Settings or the Discipline Board:
- `PUBLIC`: Full username and avatar visible on the leaderboard.
- `ANONYMOUS`: Displays as "Trader #XXXX" with a generated avatar.
- `PRIVATE`: Fully excluded from public rankings.
- **Financial Balance Privacy**: Portfolio balances and dollar P&L are **never disclosed** on the Discipline Board; only process metrics and the 0-100 score are displayed.

---

## 5. Key Files
- **Calculation API**: [`src/app/api/discipline/route.ts`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/api/discipline/route.ts)
- **UI Client**: [`src/components/discipline-board/discipline-board-client.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/components/discipline-board/discipline-board-client.tsx)
- **Navigation Page**: [`src/app/dashboard/discipline/page.tsx`](file:///c:/Users/Vivek/Downloads/Viveks%20Work/client/Tradinglekha/tradinglekha/src/app/dashboard/discipline/page.tsx)
