'use client';
import { Suspense, useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Send,
  CheckCircle2,
  X,
  Target,
  Trophy,
  BarChart3,
  BookOpen,
  Calendar,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { motion, AnimatePresence } from "framer-motion";

type SupportCategoryId =
  | "all"
  | "discipline-score"
  | "leaderboard"
  | "analytics"
  | "journal"
  | "tools"
  | "account";

interface CategoryMeta {
  id: SupportCategoryId;
  label: string;
  description: string;
  icon: typeof HelpCircle;
}

interface FAQItem {
  id: string;
  category: Exclude<SupportCategoryId, "all">;
  question: string;
  answer: string;
  formula?: string;
}

const CATEGORIES: CategoryMeta[] = [
  {
    id: "all",
    label: "All Topics",
    description: "Browse every guide, formula, and FAQ across TradingLekha.",
    icon: HelpCircle,
  },
  {
    id: "discipline-score",
    label: "Discipline Score & Tracker",
    description: "Execution dial, 6 weighted pillars, 3-step Daily Plan, rolling 30-day decay, Psychology Tracker & Risk Calculator.",
    icon: Target,
  },
  {
    id: "leaderboard",
    label: "Leaderboard & Ranking",
    description: "Eligibility thresholds, Data Confidence Harmonic Mean formula, Ranking Score, and privacy modes.",
    icon: Trophy,
  },
  {
    id: "analytics",
    label: "Analytics & Metrics",
    description: "Net vs. Gross P&L, Win Rate, Profit Factor, Expectancy, and performance telemetry.",
    icon: BarChart3,
  },
  {
    id: "journal",
    label: "Trade Logs, CSV & Sync",
    description: "CSV imports, AI Vision OCR scans, read-only broker sync, and multi-account profiles.",
    icon: BookOpen,
  },
  {
    id: "tools",
    label: "Calendar, Notes & Replay",
    description: "Trading Calendar, Playbook, Notes, Screenshots, and Trade Replay Engine.",
    icon: Calendar,
  },
  {
    id: "account",
    label: "Tax, AI Coach & Account",
    description: "Indian Tax & CA Audit statements, AI Coach, billing, Google profile sync & support.",
    icon: ShieldCheck,
  },
];

const FAQS: FAQItem[] = [
  // ── DISCIPLINE SCORE & TRACKER ─────────────────────────────────────────────
  {
    id: "discipline-score-overview",
    category: "discipline-score",
    question: "How is the Discipline Score (0–100) calculated?",
    answer:
      "Your Discipline Score is computed strictly from daily trading process and execution habits across 6 weighted pillars—never from raw profit or rupee/dollar amounts: Daily Checklist (20 pts), Risk Management (25 pts), Trading Rules (20 pts), Journaling Consistency (15 pts), Trade Review (10 pts), and Commitment Tracking (10 pts).",
    formula:
      "Score = Checklist(20) + Risk(25) + Rules(20) + Journaling(15) + Review(10) + Commitments(10)",
  },
  {
    id: "discipline-daily-plan-steps",
    category: "discipline-score",
    question: "How does the 3-step Daily Plan connect to Daily Checklist and Trade Review?",
    answer:
      "Your Daily Plan follows a 3-step cycle: (1) Save your daily plan and checklist before trading, (2) Execute your checklist items and log trades for the day, and (3) Complete your post-trade review after logging. Steps 1 & 2 feed directly into the Daily Checklist pillar, while Step 3 feeds into the Trade Review pillar.",
  },
  {
    id: "discipline-rolling-decay",
    category: "discipline-score",
    question: "How do the Rolling 30-Day window and inactivity decay work?",
    answer:
      "The Discipline Board defaults to a Rolling 30-Day window so your score reflects recent habits. Time-based pillars (Journaling Consistency and Commitment Tracking) include a 3-day grace period when you rest, then decay gradually at 1.5% per inactive day—capped at a 60% floor so your score never collapses straight to zero. Logging a new disciplined trade immediately resets inactivity decay.",
    formula:
      "DecayFactor = daysInactive <= 3 ? 1.0 : max(0.60, 1 - (daysInactive - 3) * 0.015)",
  },
  {
    id: "discipline-psychology-tracker",
    category: "discipline-score",
    question: "How does the Psychology Tracker work?",
    answer:
      "The Psychology Tracker (available on Pro and Premium) lets you tag emotional states around each trade—such as FOMO, hesitation, calm, or overconfidence. The Cognitive Radar compares those emotional tags against your execution outcomes so you can spot behavioral patterns. It is a self-review tool and not psychological or medical advice.",
  },
  {
    id: "discipline-risk-calculator",
    category: "discipline-score",
    question: "What is the Risk Calculator used for?",
    answer:
      "The Risk Calculator helps you estimate position size and risk per trade from your account capital, risk percentage, entry price, and stop-loss level. Always verify every input and lot size before placing an order—it is a planning aid, not trade advice.",
  },

  // ── LEADERBOARD & RANKING ──────────────────────────────────────────────────
  {
    id: "leaderboard-eligibility",
    category: "leaderboard",
    question: "What are the minimum requirements to appear on the Community Leaderboard?",
    answer:
      "To prevent single-trade luck from skewing rankings, each timeframe requires closed trades and active trading days: Weekly requires 5 closed trades and 3 active days (a one-time unlock after signup unless trades are deleted below that threshold); Monthly requires 10 closed trades and 5 active days; Yearly (starting from 2026) requires 30 closed trades and 15 active days.",
  },
  {
    id: "leaderboard-data-confidence",
    category: "leaderboard",
    question: "How is Data Confidence (Established vs. Provisional) calculated?",
    answer:
      "Data Confidence uses the Harmonic Mean of your Trade Volume ratio (T) and Active Days ratio (D) against the period targets (Weekly: 8 trades / 3 days; Monthly: 15 trades / 8 days; Yearly: 30 trades / 15 days). Because it uses a harmonic mean, dumping 1,000 CSV trades on 1 active day keeps D low so confidence stays Provisional (Limited data). A score of 65% or higher earns Established (Sufficient data) status.",
    formula:
      "T = min(1, Trades / TargetTrades),  D = min(1, ActiveDays / TargetDays)\nConfidence = ((2 * T * D) / (T + D)) * 100   [Established >= 65% | Provisional < 65%]",
  },
  {
    id: "leaderboard-ranking-score",
    category: "leaderboard",
    question: "How is the Leaderboard Ranking Score calculated and ordered?",
    answer:
      "Established (Sufficient data) traders always rank ahead of Provisional (Limited data) traders so consistent traders aren't outranked by tiny sample sizes. Within each tier, traders are ordered by a confidence-weighted Ranking Score that blends your Discipline Score with a 65-point baseline according to your Data Confidence weight (w = Confidence / 100).",
    formula:
      "RankingScore = 65 * (1 - w) + DisciplineScore * w   (Sorted: Established first -> RankingScore -> DisciplineScore)",
  },
  {
    id: "leaderboard-privacy",
    category: "leaderboard",
    question: "How do Public, Anonymous, and Private leaderboard modes work?",
    answer:
      "You can control your visibility in Settings: Public shows your name and avatar; Anonymous shows you as Trader #XXXX with a generated avatar; Private excludes you from public rankings while still showing your personal progress card. Portfolio balances and rupee/dollar P&L are never shown on the Discipline Leaderboard.",
  },

  // ── ANALYTICS & METRICS ────────────────────────────────────────────────────
  {
    id: "analytics-metrics",
    category: "analytics",
    question: "How are Win Rate, Profit Factor, Expectancy, and Net P&L calculated?",
    answer:
      "Net P&L subtracts brokerage/fees from realized P&L. Win Rate is (Winning Trades / Total Closed Trades) × 100. Profit Factor is Gross Profit / Gross Loss. Expectancy measures your average expected return per trade: (Win% × Avg Win) − (Loss% × Avg Loss).",
    formula:
      "Profit Factor = Gross Profit / |Gross Loss|   |   Expectancy = (Win% * AvgWin) - (Loss% * |AvgLoss|)",
  },
  {
    id: "analytics-financial-advice",
    category: "analytics",
    question: "Are TradingLekha's analytics or AI insights financial advice?",
    answer:
      "No. TradingLekha's analytics, AI-generated observations, risk estimates, and educational tools are intended solely for information, journaling, and self-review. They are not personalized investment advice or trade recommendations.",
  },

  // ── TRADE LOGS, CSV & SYNC ─────────────────────────────────────────────────
  {
    id: "csv-import",
    category: "journal",
    question: "Why is my CSV file not importing correctly?",
    answer:
      "Check that your file follows the supported CSV template and contains the required column names and date/number formats. Remove blank rows and verify the file isn't corrupted. Duplicate protection automatically skips trades that match an existing brokerTradeId or timestamp/symbol.",
  },
  {
    id: "broker-sync-readonly",
    category: "journal",
    question: "Is broker sync read-only and safe?",
    answer:
      "Connecting a broker is always optional and strictly read-only. TradingLekha can read your trades, orders, and positions, but cannot place, modify, or cancel orders. Credentials and tokens are encrypted, and you can disconnect at any time from Settings.",
  },
  {
    id: "broker-funds-execution",
    category: "journal",
    question: "Does TradingLekha hold my broker funds or execute trades?",
    answer:
      "No. TradingLekha is a trading journal and analytics platform—it does not accept or hold brokerage funds, manage accounts, or provide trading capital.",
  },

  // ── CALENDAR, NOTES & REPLAY ───────────────────────────────────────────────
  {
    id: "tools-calendar-notes-replay",
    category: "tools",
    question: "How do the Trading Calendar, Playbook, Notes, and Trade Replay work?",
    answer:
      "The Trading Calendar visualizes daily net P&L and trade counts across months. Playbook lets you define your setups and entry criteria so trades can be tagged and audited. Notes & Screenshots store chart markups and session reflections, while Trade Replay lets you step through executions post-session.",
  },

  // ── TAX, AI COACH & ACCOUNT ────────────────────────────────────────────────
  {
    id: "account-tax-reports",
    category: "account",
    question: "What is included in Indian Tax & CA Audit Statements?",
    answer:
      "The Tax Reports page summarizes your closed trades by Financial Year (e.g. FY 2025–26) for turnover, realized P&L, charges, and CSV/print exports to share with your Chartered Accountant. Always reconcile figures against your official broker Tax P&L statement.",
  },
  {
    id: "account-google-pfp",
    category: "account",
    question: "How does my Google profile picture sync with TradingLekha?",
    answer:
      "When you sign up or log in with Google, TradingLekha saves your Google profile picture automatically unless you explicitly upload or choose a custom avatar in Settings.",
  },
  {
    id: "contact-support",
    category: "account",
    question: "How can I contact TradingLekha support or report a bug?",
    answer:
      "Submit a ticket below or email support@tradinglekha.com with the page name, steps to reproduce, and screenshots (with sensitive details removed). Never share passwords, OTPs, or broker secret keys.",
  },
];

function SupportPageContent() {
  const searchParams = useSearchParams();
  const sectionParam = searchParams.get("section") as SupportCategoryId | null;

  const [activeCategory, setActiveCategory] = useState<SupportCategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [subject, setSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState("Retention / Billing");
  const [priority, setPriority] = useState("Normal");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);

  useEffect(() => {
    if (sectionParam && CATEGORIES.some((c) => c.id === sectionParam)) {
      setActiveCategory(sectionParam);
      const firstInSection = FAQS.find((f) => f.category === sectionParam);
      if (firstInSection) {
        setExpandedId(firstInSection.id);
      }
      const el = document.getElementById("faq-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [sectionParam]);

  const filteredFaqs = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return FAQS.filter((faq) => {
      const matchesCategory = activeCategory === "all" || faq.category === activeCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query) ||
        (faq.formula ? faq.formula.toLowerCase().includes(query) : false)
      );
    });
  }, [searchQuery, activeCategory]);

  const activeCategoryMeta =
    CATEGORIES.find((c) => c.id === activeCategory) || CATEGORIES[0];

  const submitTicket = async () => {
    if (!subject || !description) {
      toast.error("Please fill in both the subject and description.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: `[${priority}] [${ticketCategory}] ${subject}`,
          description,
        }),
      });
      if (res.ok) {
        const ticketId = `TRD-${Math.floor(100000 + Math.random() * 900000)}`;
        setSubmittedTicketId(ticketId);
        setSubject("");
        setDescription("");
        toast.success("Support ticket submitted!");
      } else {
        toast.error("Failed to submit ticket. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Help &amp; Support
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Browse formulas, criteria, and guides by section, or email{" "}
          <a
            href="mailto:support@tradinglekha.com"
            className="text-primary font-medium hover:underline"
          >
            support@tradinglekha.com
          </a>
          .
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search formulas, Discipline Score, Data Confidence, CSV..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-10 py-3 rounded-2xl border border-border bg-card text-foreground placeholder:text-muted-foreground text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-foreground transition-all shadow-xs"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-3.5 top-3.5 p-1 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Compartments / Category Tabs */}
      <div className="space-y-3" id="faq-section">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  setExpandedId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-foreground text-background border-foreground"
                    : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-foreground/30"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-muted-foreground">
          {activeCategoryMeta.description}
        </p>

        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 pt-1">
          <HelpCircle className="w-4 h-4 text-primary" />
          {activeCategoryMeta.label} ({filteredFaqs.length})
        </h2>

        {filteredFaqs.length === 0 ? (
          <div className="p-10 text-center rounded-2xl border border-dashed border-border text-muted-foreground text-xs space-y-2 bg-card">
            <p className="font-semibold text-foreground text-sm">
              No matching questions found for &quot;{searchQuery}&quot;
            </p>
            <p>You can clear your search query or submit a support ticket below.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredFaqs.map((faq) => {
              const isExpanded = expandedId === faq.id;
              return (
                <div
                  key={faq.id}
                  id={faq.id}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isExpanded
                      ? "border-primary/50 bg-card shadow-xs"
                      : "border-border bg-card hover:border-border/80"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : faq.id)}
                    aria-expanded={isExpanded}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="font-bold text-xs sm:text-sm text-foreground">
                      {faq.question}
                    </span>
                    <span className="p-1.5 rounded-lg text-muted-foreground shrink-0 bg-secondary/50">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 pt-3 border-t border-border/40 text-xs sm:text-sm leading-relaxed text-muted-foreground space-y-3">
                          <p>{faq.answer}</p>
                          {faq.formula && (
                            <pre className="p-3 rounded-xl bg-secondary/60 border border-border/70 text-[11px] sm:text-xs font-mono text-foreground whitespace-pre-wrap overflow-x-auto">
                              {faq.formula}
                            </pre>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Support Ticket Desk */}
      <div className="pt-8 border-t border-border space-y-6" id="ticket-section">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-secondary text-foreground border border-border mb-2">
            <Send className="w-3.5 h-3.5" />
            <span>Direct Support Desk</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground">
            Still have questions? Open a Support Ticket
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            For account, billing, CSV import or broker-sync assistance, submit a ticket below or email support@tradinglekha.com.
          </p>
        </div>

        {submittedTicketId ? (
          <div className="p-6 sm:p-8 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 space-y-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-400" />
              <div>
                <h4 className="font-bold text-base text-foreground">
                  Ticket Successfully Submitted!
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Reference Ticket ID:{" "}
                  <strong className="font-mono text-emerald-400">
                    {submittedTicketId}
                  </strong>
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
              A confirmation email has been dispatched to your registered address. A support specialist will follow up shortly.
            </p>
            <button
              type="button"
              onClick={() => setSubmittedTicketId(null)}
              className="px-4 py-2 rounded-xl bg-foreground text-background font-bold text-xs hover:opacity-90 transition-opacity cursor-pointer"
            >
              Submit Another Inquiry
            </button>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-1.5">
                  Category
                </label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-secondary/40 text-foreground text-xs font-medium focus:outline-none focus:ring-1 focus:ring-foreground"
                >
                  <option value="Retention / Billing">Billing &amp; Plan</option>
                  <option value="CSV Import">CSV Import</option>
                  <option value="Broker Sync">Broker Sync</option>
                  <option value="General Bug">Bug Report / Calculation</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-1.5">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-secondary/40 text-foreground text-xs font-medium focus:outline-none focus:ring-1 focus:ring-foreground"
                >
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-1.5">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary..."
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-secondary/40 text-foreground placeholder:text-muted-foreground text-xs focus:outline-none focus:ring-1 focus:ring-foreground"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase mb-1.5">
                Detailed Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain your issue or request in detail..."
                className="w-full px-4 py-3 rounded-xl border border-border bg-secondary/40 text-foreground placeholder:text-muted-foreground text-xs focus:outline-none focus:ring-1 focus:ring-foreground resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={submitTicket}
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-foreground text-background font-bold text-xs hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Support Ticket"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl py-10 text-xs text-muted-foreground">Loading Help &amp; Support...</div>}>
      <SupportPageContent />
    </Suspense>
  );
}
