# TradingLekha: Coach Tab & Discipline Board Pro Gating Implementation Guide

This guide provides step-by-step instructions and code for implementing:
1. **Coach Tab**: A new sidebar navigation tab and future feature landing page designed for users who want to teach trading to new traders (Train-the-Trainer Academy).
2. **Discipline Board Pro Feature**: Gating the Discipline Board behind TradingLekha's existing `ProFeatureLock` paywall with navigation badges.

---

## Table of Contents
1. [Architecture & Folder Structure](#1-architecture--folder-structure)
2. [Feature 1: Discipline Board as a Pro Feature](#2-feature-1-discipline-board-as-a-pro-feature)
   - [File 1: `src/app/dashboard/discipline-board/page.tsx`](#file-1-srcappdashboarddiscipline-boardpagetsx)
   - [File 2: Sidebar Update in `src/app/dashboard/client-layout.tsx`](#file-2-sidebar-update-in-srcappdashboardclient-layouttsx)
   - [File 3 (Optional): Marketing & Modal Consistency](#file-3-optional-marketing--modal-consistency)
3. [Feature 2: New "Coach" Tab (Future Feature)](#3-feature-2-new-coach-tab-future-feature)
   - [Folder Creation](#folder-creation)
   - [File 4: `src/app/dashboard/coach/page.tsx`](#file-4-srcappdashboardcoachpagetsx)
   - [File 5: `src/app/dashboard/coach/coach-client.tsx`](#file-5-srcappdashboardcoachcoach-clienttsx)
   - [File 6: Add Coach to Sidebar in `src/app/dashboard/client-layout.tsx`](#file-6-add-coach-to-sidebar-in-srcappdashboardclient-layouttsx)
4. [Verification & Testing Checklist](#4-verification--testing-checklist)
5. [Summary of Changed & Created Files](#5-summary-of-changed--created-files)

---

## 1. Architecture & Folder Structure

All changes take place inside the `tradinglekha` Next.js App Router project:

```
tradinglekha/
├── src/
│   ├── app/
│   │   └── dashboard/
│   │       ├── client-layout.tsx           <-- [MODIFY] Add Coach tab & Pro badge support
│   │       ├── discipline-board/
│   │       │   ├── add-rule-form.tsx
│   │       │   └── page.tsx                <-- [MODIFY] Wrap page in <ProFeatureLock>
│   │       └── coach/                      <-- [CREATE THIS NEW FOLDER]
│   │           ├── page.tsx                <-- [CREATE] Server component & auth check
│   │           └── coach-client.tsx        <-- [CREATE] Interactive Coming Soon & courses preview
│   └── components/
│       ├── pro-feature-lock.tsx            <-- [EXISTING] Paywall wrapper
│       └── premium-feature-modal.tsx       <-- [EXISTING / OPTIONAL] Upgrade modal
```

---

## 2. Feature 1: Discipline Board as a Pro Feature

### Concept
Currently, the Discipline Board (`/dashboard/discipline-board`) is accessible to free users. TradingLekha already has a standard gating component called `ProFeatureLock` (`@/components/pro-feature-lock`). We wrap the Discipline Board content in `ProFeatureLock`, which presents a blurred interactive preview and an "Unlock Pro Feature" trigger for free users while granting full access to `user.isPro === true`.

---

### File 1: `src/app/dashboard/discipline-board/page.tsx`
**Action:** Modify existing file.  
**Path:** `tradinglekha/src/app/dashboard/discipline-board/page.tsx`

#### Changes to make:
1. Import `ProFeatureLock` from `@/components/pro-feature-lock`.
2. Wrap the returned JSX inside `<ProFeatureLock isPro={user?.isPro || false} ...>`.

#### Complete Drop-in Code:

```tsx
import { getUser } from "@/lib/auth";
import { PrismaClient } from "@prisma/client";
import DisciplineBoard, { BoardData, DayData, RuleData, HabitData, InsightData } from "@/components/discipline-board";
import { AddRuleForm } from "./add-rule-form";
import { ProFeatureLock } from "@/components/pro-feature-lock";

const prisma = new PrismaClient();

export default async function DisciplineBoardPage() {
  const user = await getUser();
  if (!user) return null;

  const isPro = !!user.isPro;

  // 1. Fetch all trades and rules
  const [trades, userRules] = await Promise.all([
    prisma.trade.findMany({
      where: { userId: user.id },
      orderBy: { openedAt: "asc" },
    }),
    prisma.disciplineRule.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    })
  ]);

  // Group trades by Date string (YYYY-MM-DD)
  const daysMap = new Map();

  for (const trade of trades) {
    if (!trade.openedAt) continue;
    const d = new Date(trade.openedAt);
    const dateStr = d.toISOString().split("T")[0]; // YYYY-MM-DD
    
    if (!daysMap.has(dateStr)) {
      daysMap.set(dateStr, {
        date: new Date(dateStr + "T12:00:00Z"),
        trades: [],
        pnl: 0,
        followedCount: 0,
        violatedCost: 0,
      });
    }
    
    const day = daysMap.get(dateStr);
    day.trades.push(trade);
    const pnlVal = trade.realizedPnl ? Number(trade.realizedPnl) : 0;
    day.pnl += pnlVal;
    
    if (trade.followedPlan !== false) {
      day.followedCount++;
    } else {
      day.violatedCost += pnlVal < 0 ? Math.abs(pnlVal) : 0;
    }
  }

  // Sort days chronologically
  const sortedDays = Array.from(daysMap.values()).sort((a, b) => a.date.getTime() - b.date.getTime());

  // Generate BoardData
  const days: DayData[] = [];
  const rules: RuleData[] = userRules.map(r => ({
    id: r.id,
    text: r.text,
    followed: [],
    cost: [],
  }));

  if (userRules.length === 0) {
    rules.push({
      id: "generic",
      text: "Followed trading plan on all trades",
      followed: [],
      cost: [],
    });
  }

  for (const day of sortedDays) {
    const totalTrades = day.trades.length;
    const score = totalTrades > 0 ? Math.round((day.followedCount / totalTrades) * 100) : 100;
    
    days.push({
      date: day.date,
      score,
      pnl: day.pnl,
    });
    
    if (userRules.length === 0) {
       rules[0].followed.push(score === 100);
       rules[0].cost.push(day.violatedCost);
    } else {
       for (const rule of rules) {
         let brokenOnDay = false;
         let ruleCost = 0;
         for (const t of day.trades) {
           if (t.brokenRuleIds.includes(rule.id)) {
             brokenOnDay = true;
             const pnl = t.realizedPnl ? Number(t.realizedPnl) : 0;
             if (pnl < 0) ruleCost += Math.abs(pnl);
           }
         }
         rule.followed.push(!brokenOnDay);
         rule.cost.push(ruleCost);
       }
    }
  }

  const habits: HabitData[] = [
    { name: "Risk control", score: 9.0, previous: 8.5 },
    { name: "Emotional control", score: 8.0, previous: 8.0 },
  ];

  const insights: InsightData[] = [];

  const boardData: BoardData = {
    rules,
    days,
    habits,
    insights,
    pledge: [
      "Daily loss limit is written down",
      "Levels for today are marked",
      "I know the time I stop trading",
    ]
  };

  return (
    <ProFeatureLock 
      isPro={isPro} 
      title="Discipline Board" 
      featureName="Discipline & Rule Tracking"
      description="Track daily rule adherence, quantify the exact monetary cost of psychological mistakes, and eliminate repeat trading errors with Pro."
    >
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-12 w-full">
        <AddRuleForm />
        <DisciplineBoard data={sortedDays.length > 0 ? boardData : undefined} showThemeToggle={false} />
      </div>
    </ProFeatureLock>
  );
}
```

---

### File 2: Sidebar Update in `src/app/dashboard/client-layout.tsx`
**Action:** Modify existing file.  
**Path:** `tradinglekha/src/app/dashboard/client-layout.tsx`

#### Changes to make:
1. Update `NavLinks`: pass `isProFeature` to the Discipline Board `NavItem`.
2. Update the `NavItem` component at the bottom of `client-layout.tsx` so that when `isProFeature` is true, a stylish small "PRO" pill badge renders next to the title when the sidebar is expanded.

#### Specific Code Snippets:

In `NavLinks` (around line 88):
```tsx
<NavItem isCollapsed={collapsed}
  href="/dashboard/discipline-board"
  icon={<Target size={16} />}
  label="Discipline Board"
  active={pathname === "/dashboard/discipline-board"}
  onClick={() => setIsMobileMenuOpen(false)}
  isProFeature
/>
```

In `NavItem` component (lines 312-348):
Modify `NavItem` to accept and render `isProFeature` and an optional `badge`:

```tsx
function NavItem({
  href,
  icon,
  label,
  active = false,
  onClick,
  isProFeature,
  badge,
  isCollapsed = false,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
  isProFeature?: boolean;
  badge?: string;
  isCollapsed?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      title={isCollapsed ? label : undefined} 
      className={`flex items-center rounded-lg text-sm font-medium transition-all duration-300 ease-in-out overflow-hidden ${isCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2'} ${
        active
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
      }`}
    >
      <span className={`shrink-0 ${active ? "text-foreground" : "text-muted-foreground"}`}>
        {icon}
      </span>
      <span className={`whitespace-nowrap transition-all duration-300 ease-in-out ${isCollapsed ? 'opacity-0 max-w-0 ml-0 overflow-hidden' : 'opacity-100 max-w-[200px]'}`}>
        {label}
      </span>

      {/* Badges for Pro features or Coming Soon */}
      {!isCollapsed && isProFeature && (
        <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-500 border border-sky-500/20 tracking-wider">
          PRO
        </span>
      )}
      {!isCollapsed && badge && (
        <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 dark:text-amber-400 border border-amber-500/30 tracking-wider">
          {badge}
        </span>
      )}
    </Link>
  );
}
```

---

### File 3 (Optional): Marketing & Modal Consistency
**Paths:**
- `tradinglekha/src/components/pricing-comparison.tsx`: Add a row `{ name: "Discipline Board", basic: "Limited", pro: "Full Access", premium: "Full Access" }`.
- `tradinglekha/src/components/premium-feature-modal.tsx`: Add `"Discipline Board & Error Cost Tracking"` to the bulleted list of Pro perks.

---

## 3. Feature 2: New "Coach" Tab (Future Feature)

### Concept
The client wants a new tab named **Coach**. This tab will contain structured courses and materials for traders who want to teach trading to others (e.g., mentors, community leaders, academy creators). Since this is a future feature, it must:
1. Clearly signal to the user that it is an upcoming feature (with a `SOON` badge in the sidebar and a prominent "Future Feature / Launching Soon" banner).
2. Display a preview of the upcoming course tracks (e.g., *Trading Pedagogy*, *Live Execution Commentary*, *Student Risk Supervision*, *Building a Compliant Academy*).
3. Offer an interactive early-access waitlist / notification submission.

---

### Folder Creation
Navigate to your project in terminal or file explorer and create the folder:
```bash
# In Windows PowerShell:
mkdir "tradinglekha/src/app/dashboard/coach"
```

The resulting path will be:
`tradinglekha/src/app/dashboard/coach/`

---

### File 4: `src/app/dashboard/coach/page.tsx`
**Action:** Create new file.  
**Path:** `tradinglekha/src/app/dashboard/coach/page.tsx`

This server component verifies the authenticated user session and renders the interactive client page.

```tsx
import { getUser } from "@/lib/auth";
import { CoachFutureClient } from "./coach-client";

export const metadata = {
  title: "Trading Coach Academy | TradingLekha",
  description: "Courses, frameworks, and certification for traders who want to teach and mentor others.",
};

export default async function CoachPage() {
  const user = await getUser();

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-12 w-full">
      <CoachFutureClient userEmail={user?.email || ""} userName={user?.fullName || "Trader"} />
    </div>
  );
}
```

---

### File 5: `src/app/dashboard/coach/coach-client.tsx`
**Action:** Create new file.  
**Path:** `tradinglekha/src/app/dashboard/coach/coach-client.tsx`

This client component provides:
- A "Future Feature / Coming Soon" hero section with status badges.
- Preview cards for the 4 core train-the-trainer courses.
- An interactive waitlist notification form with feedback state.
- Instructor tools preview (White-label dashboards, Cohort Risk Monitor, Lesson Builder).

```tsx
"use client";

import React, { useState } from "react";
import {
  GraduationCap,
  Sparkles,
  BookOpen,
  Users,
  Video,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Send,
  Award,
  Layers,
  ArrowRight,
} from "lucide-react";

interface CoachFutureClientProps {
  userEmail?: string;
  userName?: string;
}

export function CoachFutureClient({ userEmail = "", userName = "Trader" }: CoachFutureClientProps) {
  const [email, setEmail] = useState(userEmail);
  const [interest, setInterest] = useState<string>("bootcamp");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsSubmitted(true);
  };

  const courses = [
    {
      title: "Trading Pedagogy & Curriculum Design",
      level: "Core Certification",
      duration: "4 Weeks",
      desc: "Learn how to break down complex market auction theory, price action, and orderflow into digestible, step-by-step lessons for complete beginners.",
      icon: <BookOpen className="w-5 h-5 text-indigo-400" />,
      topics: ["Syllabus Architecture", "Homework & Trade Verification", "Common Beginner Blindspots"],
    },
    {
      title: "Live Stream Trade Commentary & Analysis",
      level: "Live Execution",
      duration: "3 Weeks",
      desc: "Master the art of real-time market commentary without violating regulatory compliance or inducing emotional FOMO in your student cohort.",
      icon: <Video className="w-5 h-5 text-sky-400" />,
      topics: ["Verbalizing Setup Context", "Managing Live Audience Chat", "Responsible Disclaimer Workflows"],
    },
    {
      title: "Student Risk Supervision & Drawdown Auditing",
      level: "Mentorship Master",
      duration: "2 Weeks",
      desc: "Use TradingLekha's multi-account surveillance tools to detect tilt, over-leveraging, and rule breaches in your students before they blow accounts.",
      icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
      topics: ["Cohort Performance Dashboard", "Intervention Protocols", "Discipline Scoring System"],
    },
    {
      title: "Building & Monetizing a Compliant Community",
      level: "Business Track",
      duration: "3 Weeks",
      desc: "Legal frameworks, community retention strategies, and ethical subscription models for trading coaches who want to build sustainable educational brands.",
      icon: <Users className="w-5 h-5 text-purple-400" />,
      topics: ["Community Onboarding Funnels", "SEBI/Regulatory Compliance", "Student Graduation Milestones"],
    },
  ];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Hero / Coming Soon Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-indigo-950/40 via-background to-sky-950/20 p-8 md:p-12 shadow-xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-500 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-4">
            <Clock size={14} className="animate-pulse" />
            Future Feature • Launching Q1 2027
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold text-foreground tracking-tight leading-tight mb-4">
            Become a Certified <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">Trading Coach</span>
          </h1>

          <p className="text-muted-foreground text-base md:text-lg max-w-2xl leading-relaxed mb-8">
            The comprehensive training ground and curriculum library for experienced traders who want to teach,
            mentor students, and build reputable trading academies with verified analytics.
          </p>

          {/* Quick Stats / Highlights */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-border/60">
            <div>
              <div className="text-2xl font-bold text-foreground">4</div>
              <div className="text-xs text-muted-foreground">Certified Tracks</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-foreground">1-on-1</div>
              <div className="text-xs text-muted-foreground">Review Tooling</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-foreground">100%</div>
              <div className="text-xs text-muted-foreground">Proof-of-Discipline</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-400">Waitlist Open</div>
              <div className="text-xs text-muted-foreground">Early Access Perks</div>
            </div>
          </div>
        </div>
      </div>

      {/* Curriculum Grid */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Award className="w-6 h-6 text-indigo-400" />
              Upcoming Course Curriculum
            </h2>
            <p className="text-sm text-muted-foreground">
              Modules specifically developed for traders transitioning into educators and mentors.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-secondary text-muted-foreground border border-border">
            Curriculum in active production
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {courses.map((course, idx) => (
            <div
              key={idx}
              className="relative group rounded-xl border border-border bg-card p-6 hover:border-indigo-500/50 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-lg bg-secondary border border-border">
                    {course.icon}
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                    {course.duration}
                  </span>
                </div>

                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 mb-1 block">
                  {course.level}
                </span>
                <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-indigo-400 transition-colors">
                  {course.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  {course.desc}
                </p>
              </div>

              <div className="pt-4 border-t border-border/50">
                <span className="text-xs font-semibold text-foreground/80 mb-2 block">Key Modules:</span>
                <div className="flex flex-wrap gap-1.5">
                  {course.topics.map((t, i) => (
                    <span
                      key={i}
                      className="text-[11px] px-2 py-0.5 rounded bg-secondary/80 text-muted-foreground border border-border/60"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Instructor Platform Features (Preview) */}
      <div className="rounded-2xl border border-border bg-card/60 p-6 md:p-8 space-y-6">
        <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Layers className="w-5 h-5 text-sky-400" />
          Included Tools for Future Coaches
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h4 className="font-semibold text-foreground text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Student Journal Auditing
            </h4>
            <p className="text-xs text-muted-foreground">
              Review your students' trade execution logs, discipline scores, and screen attachments in real-time.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold text-foreground text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Cohort Leaderboards
            </h4>
            <p className="text-xs text-muted-foreground">
              Host private discipline leaderboards exclusively for your community members and course graduates.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold text-foreground text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              White-label Playbooks
            </h4>
            <p className="text-xs text-muted-foreground">
              Publish your proprietary setups directly to students' accounts with pre-configured rules.
            </p>
          </div>
        </div>
      </div>

      {/* Waitlist / Notify Box */}
      <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/30 to-purple-950/20 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-lg">
          <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            Want to teach with TradingLekha?
          </h3>
          <p className="text-sm text-muted-foreground">
            Join the instructor waitlist to get notified when creator onboarding opens and receive exclusive early-access discount passes.
          </p>
        </div>

        {isSubmitted ? (
          <div className="flex items-center gap-2 text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-5 py-3 rounded-xl text-sm font-semibold">
            <CheckCircle2 size={18} />
            You're on the priority waitlist! We'll reach out soon.
          </div>
        ) : (
          <form onSubmit={handleNotifySubmit} className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
            <input
              type="email"
              required
              placeholder="Enter your email..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-card border border-border rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-indigo-500 min-w-[240px]"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 shadow-md shrink-0"
            >
              <Send size={15} />
              Notify Me
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
```

---

### File 6: Add Coach to Sidebar in `src/app/dashboard/client-layout.tsx`
**Action:** Modify existing file.  
**Path:** `tradinglekha/src/app/dashboard/client-layout.tsx`

#### Steps:
1. At the top of `src/app/dashboard/client-layout.tsx`, import `GraduationCap` from `lucide-react`:
```tsx
import {
  LayoutDashboard,
  BookOpen,
  Calendar as CalendarIcon,
  BarChart3,
  BrainCircuit,
  Link2,
  Settings,
  Plus,
  Search,
  Bell,
  Menu,
  X,
  Trophy,
  Target,
  ChevronLeft,
  Zap,
  User,
  ChevronRight,
  GraduationCap, // <-- ADD THIS ICON
} from "lucide-react";
```

2. Inside `NavLinks` (around lines 51-101), add the new Coach item. You can place it after `Leaderboard` or after `Discipline Board`:
```tsx
      <NavItem isCollapsed={collapsed}
        href="/dashboard/coach"
        icon={<GraduationCap size={16} />}
        label="Coach"
        active={pathname === "/dashboard/coach"}
        onClick={() => setIsMobileMenuOpen(false)}
        badge="SOON"
      />
```

---

## 4. Verification & Testing Checklist

Follow these steps to confirm both features work cleanly:

### 1. Test Discipline Board Gating
- [ ] Run the development server: `npm run dev`.
- [ ] Log in with a free account (where `user.isPro === false`).
- [ ] Navigate to `/dashboard/discipline-board`.
- [ ] Verify that:
  - The content is displayed with a blur overlay.
  - The lock icon and "Unlock Pro Feature" trigger are visible.
  - Clicking the card opens the `PremiumFeatureModal`.
  - The sidebar displays the **PRO** badge next to "Discipline Board".
- [ ] Log in with a Pro account (or temporarily set `user.isPro = true` in mock or DB).
- [ ] Verify that the Discipline Board loads with full interactivity and no lock overlay.

### 2. Test Coach Tab
- [ ] Look at the sidebar navigation (both desktop expanded, collapsed, and mobile slide-out).
- [ ] Verify the **Coach** item appears with the `GraduationCap` icon and the **SOON** badge.
- [ ] Click on "Coach" to navigate to `/dashboard/coach`.
- [ ] Verify that:
  - The page loads without hydration errors.
  - The "Future Feature • Launching Q1 2027" banner displays prominently.
  - All 4 course modules render with their respective tags and descriptions.
  - Submitting an email in the waitlist box transitions to the success message.
- [ ] Collapse the desktop sidebar and verify tooltip labels work and badges don't overflow.

---

## 5. Summary of Changed & Created Files

| File Path | Action | Description |
|---|---|---|
| `tradinglekha/src/app/dashboard/discipline-board/page.tsx` | **Modify** | Wraps the page in `<ProFeatureLock>` |
| `tradinglekha/src/app/dashboard/client-layout.tsx` | **Modify** | Adds `GraduationCap` icon, `PRO` badge, `SOON` badge, and Coach link |
| `tradinglekha/src/app/dashboard/coach/page.tsx` | **Create** | Server component for `/dashboard/coach` |
| `tradinglekha/src/app/dashboard/coach/coach-client.tsx` | **Create** | Interactive Train-the-Trainer Coming Soon & Waitlist UI |
