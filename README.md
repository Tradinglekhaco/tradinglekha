# Tradle (Tradinglekha) — Advanced AI Trading Journal & Analytics Platform

[![Next.js](https://img.shields.io/badge/Next.js-15.0-black?style=flat&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22-green?style=flat&logo=prisma)](https://www.prisma.io/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3-38bdf8?style=flat&logo=tailwindcss)](https://tailwindcss.com/)

Tradle is a modern, high-performance trading journal and performance analytics suite built for discretionary, algorithmic, and prop traders. It bridges multi-account execution (Binary, Commodities/Forex, and Indian Markets) with behavioral psychological analytics, an objective discipline scoring engine, and automated vision OCR extraction.

---

## 📚 Feature Documentation Directory (`docs/features/`)

For in-depth architectural guides, calculation formulas, and workflows, please see the individual feature documentation:

- 🛡️ **[Data Retention & 14-Day Grace Period System](docs/features/DATA_RETENTION_AND_GRACE_PERIOD.md)**
  - Basic 90-day rolling sliding window (Day 91 prunes Day 1).
  - Pro 2-year historical storage; Premium Lifetime storage (never pruned).
  - 14-day data preservation safety window on non-renewal with interactive dashboard alerts.
  - Support Center FAQ integration.

- 👁️ **[AI Vision OCR & Monthly Scan Quotas](docs/features/AI_VISION_OCR_AND_SCAN_QUOTAS.md)**
  - Automated trade extraction from broker screenshot terminals (Zerodha, Groww, MT4/MT5, Quotex, Binance).
  - Strict monthly scan quota tiers: Basic (10), Pro (150), Premium (1,000/yr).
  - Monthly automatic reset cycles and live Profile UI gauge trackers.

- 🧠 **[Behavioral Leaks & AI Coach Analytics](docs/features/BEHAVIORAL_LEAKS_AND_AI_COACH.md)**
  - Anomaly detection: asymmetric loss holding, tilt/revenge clusters, checklist violations.
  - Feedback mode toggle (Critical/Negative vs Reinforcement/Positive).
  - Consolidated AI Coach directly in Analytics with Multi-Horizon review (Monthly, Weekly, Daily, Trade-level).

- 🏆 **[Discipline Engine & Discipline Board](docs/features/DISCIPLINE_ENGINE_AND_LEADERBOARD.md)**
  - 6 weighted objective pillars: Risk (25%), Rules (20%), Psychology (15%), Journal (15%), Consistency (15%), Improvement (10%).
  - Anti-gaming thresholds (minimum 10 trades over 3 sessions).
  - Strict privacy protections keeping portfolio financial balances hidden from public leaderboards.

- 🌐 **[Multi-Account Trading & Unified Leaderboard](docs/features/MULTI_ACCOUNT_TRADING_AND_LEADERBOARD.md)**
  - 3 isolated accounts: Binary, Gold & Commodities, Indian Market.
  - Return % ranking formula: `(Total Profit ÷ Total Starting Capital) × 100`.
  - Verified vs Unverified badges with automated CSV anti-cheat integrity checks.
  - Dynamic real-time USD/INR conversions.

- ⏪ **[Trade Replay Engine](docs/features/TRADE_REPLAY_ENGINE.md)**
  - Candle/tick execution simulator with scrubber, speeds (1x to 10x), emotion stamps, and entry/exit overlays.
  - Seamless navigation positioned directly below the Discipline Board.

---

## 🚀 Tech Stack

- **Framework**: Next.js 15 (App Router, Server Actions, Server Components)
- **Language**: TypeScript (Strict Mode)
- **Database & ORM**: PostgreSQL via Supabase Pooler + Prisma ORM (with multi-file `prismaSchemaFolder`)
- **Styling & UI**: Tailwind CSS, Framer Motion, Lucide Icons, Recharts, Custom Glassmorphic Components
- **AI & OCR**: Vercel AI SDK (`@ai-sdk/openai`), GPT-4o-mini Vision + Deterministic Heuristic Fallback Engine
- **Authentication**: JWT Sessions with JOSE & HTTP-only cookies

---

## 🛠️ Local Development & Setup

### 1. Prerequisites
- Node.js 18+ or 20+
- PostgreSQL database

### 2. Install Dependencies
```bash
cd tradinglekha
npm install
```

### 3. Environment Variables
Create a `.env` file inside `tradinglekha/`:
```env
DATABASE_URL="postgresql://user:password@host:5432/dbname?schema=public"
JWT_SECRET_KEY="your-secure-jwt-key"
OPENAI_API_KEY="sk-..." # Optional: for Vision OCR
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Database Sync
```bash
npx prisma db push
```

### 5. Start Development Server
```bash
npm run dev
```
Navigate to [http://localhost:3000](http://localhost:3000).

---

## 🧪 Verification & Type Safety

To verify zero TypeScript errors:
```bash
npx tsc --noEmit
```

---

## 🔒 Security & Data Privacy
- Passwords hashed with bcrypt.
- JWT session tokens stored in secure, `httpOnly`, `sameSite: "lax"` cookies.
- Real balances never published to leaderboards; rankings rely strictly on verified percentage returns.
- Data export available in CSV format anytime before rolling retention windows.
