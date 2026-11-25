'use client';
import { useState, useMemo } from "react";
import { 
  Database, 
  Sparkles, 
  ShieldAlert, 
  HelpCircle, 
  Search, 
  ChevronDown, 
  ChevronUp, 
  Send, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  Layers,
  ArrowRight,
  Headphones,
  Check,
  X,
  FileText,
  Flame,
  Zap,
  Lock
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/base/buttons/button";
import { motion, AnimatePresence } from "framer-motion";
import { MobileCarousel } from "@/components/mobile/mobile-selectors";

interface FAQItem {
  id: string;
  category: "retention" | "ai" | "accounts" | "billing" | "general";
  question: string;
  shortSummary: string;
  answer: string | React.ReactNode;
  tags: string[];
}

const FAQS: FAQItem[] = [
  {
    id: "retention-sliding-window",
    category: "retention",
    question: "How does the Basic 90-day rolling sliding window work?",
    shortSummary: "When you reach Day 91, Day 1 trades are pruned on a daily sliding basis.",
    tags: ["90 days", "rolling", "sliding window", "pruning", "basic", "retention"],
    answer: (
      <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-muted-foreground">
        <p>
          The Basic plan operates on a strict <strong className="text-foreground">sliding window</strong> mechanism to keep accounts fast and responsive:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
          <li>As long as your trading activity is within your first 90 days, all your data remains untouched.</li>
          <li>When you reach <strong className="text-foreground">Day 91</strong>, trades logged on <strong className="text-foreground">Day 1</strong> are removed.</li>
          <li>When you reach <strong className="text-foreground">Day 92</strong>, trades logged on <strong className="text-foreground">Day 2</strong> are removed.</li>
          <li>This rolling pruning continues day by day, constantly preserving your newest 90 days of execution history.</li>
        </ul>
        <div className="p-3 bg-secondary/50 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-2">
          <span className="text-xs text-muted-foreground">To store 2-year history or permanent lifetime records, consider upgrading.</span>
          <Link href="/pricing" className="text-xs font-bold text-primary hover:underline shrink-0">
            Compare Retention Tiers →
          </Link>
        </div>
      </div>
    ),
  },
  {
    id: "retention-grace-period",
    category: "retention",
    question: "How does the 14-day grace period keep my data alive on non-renewal?",
    shortSummary: "Your 2-year trade history is frozen & safely preserved for 14 days with an active countdown.",
    tags: ["grace period", "14 days", "non-renewal", "pro expiry", "data alive"],
    answer: (
      <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-muted-foreground">
        <p>
          If you subscribed to the Pro plan (with 2-year data storage) and your billing period concludes without renewal:
        </p>
        <div className="p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-2">
          <p className="font-bold text-foreground flex items-center gap-2 text-xs sm:text-sm">
            <ShieldAlert className="w-4 h-4 text-primary" />
            14-Day Safety Preservation Window
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your account features immediately revert to the Basic plan, but <strong className="text-foreground">Tradle freezes and preserves your entire 2-year trade history for 14 calendar days (2 weeks)</strong>.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            During these 14 days, a persistent status banner appears over your dashboard showing the exact day-by-day countdown. Renewing before the window lapses restores your 2-year retention with zero data loss.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "premium-lifetime-storage",
    category: "retention",
    question: "How does Lifetime Data Storage work for Premium yearly members?",
    shortSummary: "Permanent archive: trades, journals, and notes are never pruned or deleted.",
    tags: ["lifetime", "premium", "yearly", "permanent", "archive", "storage"],
    answer: (
      <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-muted-foreground">
        <p>
          Traders on the <strong className="text-foreground">Premium Yearly Plan (₹1,499/year)</strong> receive permanent lifetime data retention:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
          <li>Your trades, execution notes, screenshots, and psychology tags are <strong className="text-foreground">permanently archived</strong>.</li>
          <li>The database cutoff date is anchored to epoch, meaning <strong className="text-foreground">zero automatic pruning</strong> ever runs on your account.</li>
          <li>Conduct multi-year market cycle comparisons, track edge evolution across bull and bear regimes, and export full tax audit reports anytime.</li>
        </ul>
      </div>
    ),
  },
  {
    id: "ai-quotas",
    category: "ai",
    question: "What are the monthly AI Vision screenshot scan limits?",
    shortSummary: "Basic: 10/mo • Pro: 150/mo • Premium: 1,000/mo. Resets on the 1st of each month.",
    tags: ["ai scan", "quota", "ocr", "limits", "10", "150", "1000", "reset"],
    answer: (
      <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-muted-foreground">
        <p>
          Each tier includes dedicated monthly AI vision scans for auto-extracting trades from broker screenshots (Zerodha, Groww, MT4/MT5, Quotex, Binance):
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-xl border border-border bg-card text-center">
            <span className="text-[10px] font-bold text-muted-foreground uppercase block">Basic Tier</span>
            <p className="text-2xl font-black text-foreground my-1 font-mono">10</p>
            <p className="text-xs text-muted-foreground">Scans / Month</p>
          </div>
          <div className="p-3.5 rounded-xl border border-border bg-card text-center">
            <span className="text-[10px] font-bold text-muted-foreground uppercase block">Pro Tier</span>
            <p className="text-2xl font-black text-foreground my-1 font-mono">150</p>
            <p className="text-xs text-muted-foreground">Scans / Month</p>
          </div>
          <div className="p-3.5 rounded-xl border border-primary/30 bg-primary/5 text-center">
            <span className="text-[10px] font-bold text-primary uppercase block">Premium Tier</span>
            <p className="text-2xl font-black text-primary my-1 font-mono">1,000</p>
            <p className="text-xs text-muted-foreground">Scans / Month</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Quotas refresh automatically on the 1st of every calendar month. Monitor your remaining balance anytime in <Link href="/dashboard/settings" className="text-foreground font-semibold underline">Profile Settings</Link>.
        </p>
      </div>
    ),
  },
  {
    id: "verified-trader-badge",
    category: "general",
    question: "How do I get the Verified Trader badge on the Leaderboard?",
    shortSummary: "Connect via direct read-only broker API sync. Manual CSV uploads are tagged Unverified.",
    tags: ["verified", "badge", "broker api", "leaderboard", "anti-cheat"],
    answer: (
      <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-muted-foreground">
        <p>
          To ensure 100% genuine performance and contest fairness:
        </p>
        <div className="space-y-2 text-xs">
          <div className="p-3 rounded-xl border border-border bg-secondary/30">
            <strong className="text-foreground">Verified Trader Badge:</strong> Granted when your trades are synced automatically through read-only broker API connectivity. Verified traders are eligible for leaderboard prize pools and sponsor competitions.
          </div>
          <div className="p-3 rounded-xl border border-border bg-secondary/30">
            <strong className="text-foreground">Unverified Badge:</strong> Assigned to manual CSV uploads. Automated anti-cheat rules auto-flag demo statements, duplicate files, or suspicious round numbers for admin review.
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "export-data",
    category: "retention",
    question: "Can I export my trading history to CSV before rolling pruning deletes it?",
    shortSummary: "Yes, export your complete trade history anytime in CSV format from Trade Logs or Settings.",
    tags: ["export", "csv", "backup", "download", "tax"],
    answer: (
      <div className="space-y-2 text-xs sm:text-sm leading-relaxed text-muted-foreground">
        <p>
          Yes! You can export your full trading history, setup tags, and P&L metrics at any time in standard CSV format directly from the <Link href="/dashboard/journal" className="text-foreground font-semibold underline">Trade Logs</Link> page or from <Link href="/dashboard/settings" className="text-foreground font-semibold underline">Settings</Link>.
        </p>
        <p className="text-xs text-muted-foreground">
          We recommend exporting a monthly CSV backup if you are on the Basic plan.
        </p>
      </div>
    ),
  },
  {
    id: "broker-sync",
    category: "accounts",
    question: "When will Direct Broker API Synchronization (Zerodha, Groww, MT5) be active?",
    shortSummary: "Direct read-only API connectors are in final security compliance testing and will launch soon.",
    tags: ["broker", "sync", "zerodha", "groww", "angelone", "mt5", "webhook", "api"],
    answer: (
      <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-muted-foreground">
        <p>
          Direct read-only broker connectors (Zerodha Kite Connect, Groww, Angel One SmartAPI, and MetaTrader 5 EA) are currently undergoing rigorous security compliance and end-to-end encryption testing.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
          <li>Direct sync will automatically ingest filled orders in real time without needing manual CSV uploads.</li>
          <li>In the interim, you can use our instant <strong className="text-foreground">Screenshot AI OCR engine</strong> or import broker CSV trade statements seamlessly.</li>
          <li>All broker connections are 100% read-only with zero fund transfer or trade execution permissions.</li>
        </ul>
      </div>
    ),
  },
  {
    id: "risk-guardrails",
    category: "general",
    question: "How do Discipline Guardrails and Circuit Breakers protect my capital?",
    shortSummary: "Real-time alerts detect revenge trading, overtrading, and max daily drawdown before tilt causes damage.",
    tags: ["risk", "discipline", "circuit breaker", "revenge trade", "overtrading", "drawdown"],
    answer: (
      <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-muted-foreground">
        <p>
          Tradinglekha monitors execution patterns in real-time to alert you when psychological leaks occur:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
          <div className="p-3 rounded-xl border border-border bg-card">
            <strong className="text-foreground block mb-0.5">Speed Trap Alert</strong>
            <span className="text-muted-foreground">Flashes warning when &gt;4 orders are placed within 30 minutes.</span>
          </div>
          <div className="p-3 rounded-xl border border-border bg-card">
            <strong className="text-foreground block mb-0.5">Revenge Circuit Breaker</strong>
            <span className="text-muted-foreground">Warns when placing a new order within 2 minutes of being stopped out.</span>
          </div>
          <div className="p-3 rounded-xl border border-border bg-card">
            <strong className="text-foreground block mb-0.5">Drawdown Limiter</strong>
            <span className="text-muted-foreground">Alerts when daily losses touch 80% of your maximum daily loss threshold.</span>
          </div>
          <div className="p-3 rounded-xl border border-border bg-card">
            <strong className="text-foreground block mb-0.5">EOD Journal Chimes</strong>
            <span className="text-muted-foreground">Prompts you at market close to tag behavioral emotions while memory is fresh.</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "psychology-engine",
    category: "general",
    question: "How does the Automated Psychology Engine work?",
    shortSummary: "Combines your Calm-to-Revenge mood check-ins with order timestamps, 30-minute revenge decay, lot-size variance, and stop-loss adherence.",
    tags: ["psychology", "cognitive", "radar", "revenge", "sizing drift", "mood", "discipline"],
    answer: (
      <div id="psychology-engine" className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs leading-relaxed text-muted-foreground">
        <div className="p-3.5 rounded-xl border border-border bg-card space-y-1.5">
          <strong className="text-foreground block">1. Mood + Order Telemetry</strong>
          <p>
            Combines your daily and post-trade Calm-to-Revenge check-ins with real order timestamps, lot sizing variance, and stop-loss presence.
          </p>
        </div>
        <div className="p-3.5 rounded-xl border border-border bg-card space-y-1.5">
          <strong className="text-foreground block">2. 30-Minute Revenge Decay</strong>
          <p>
            Re-entering within 30 minutes of a losing trade is flagged as emotional tilt rather than planned execution.
          </p>
        </div>
        <div className="p-3.5 rounded-xl border border-border bg-card space-y-1.5">
          <strong className="text-foreground block">3. Sizing Drift &amp; Risk Guard</strong>
          <p>
            Detects sudden position size spikes (&gt;1.6x your baseline) caused by euphoria after wins or desperation after losses.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "billing-no-refund-policy",
    category: "billing",
    question: "What is Tradinglekha's cancellation and refund policy?",
    shortSummary: "Strict No-Refund Policy: No refunds after payment. You can cancel anytime to prevent renewals; paid benefits continue until period end.",
    tags: ["refund", "cancellation", "billing", "policy", "no refunds", "non-refundable"],
    answer: (
      <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-muted-foreground">
        <p>
          <strong className="text-foreground">Strict No-Refund Policy:</strong> All subscription payments for Tradinglekha (Pro Monthly at ₹199/month and Premium Annual at ₹1,499/year) are final and strictly non-refundable upon payment. We do not provide prorated refunds or cash returns for active billing terms.
        </p>
        <p>
          <strong className="text-foreground">Cancellation &amp; Benefit Retention:</strong> You can cancel your subscription at any time directly in your account Settings to prevent future auto-renewal. When you cancel, your paid benefits remain fully active until the end of your paid billing month (for Pro) or paid billing year (for Premium). Basic user accounts revert immediately upon cancellation.
        </p>
        <p>
          Because Tradinglekha offers a perpetual Free tier and live feature previews, all digital service purchases are considered consumed upon activation and are non-refundable after successful payment.
        </p>
      </div>
    ),
  },
];

export default function SupportPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>("retention-sliding-window");

  const [subject, setSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState("Retention / Billing");
  const [priority, setPriority] = useState("Normal");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);

  const filteredFaqs = useMemo(() => {
    return FAQS.filter((faq) => {
      const matchesCat = selectedCategory === "all" || faq.category === selectedCategory;
      const query = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !query ||
        faq.question.toLowerCase().includes(query) ||
        faq.shortSummary.toLowerCase().includes(query) ||
        faq.tags.some((t) => t.includes(query));
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  const submitTicket = async () => {
    if (!subject || !description) return alert("Please fill in both the subject and description.");
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          subject: `[${priority}] [${ticketCategory}] ${subject}`, 
          description 
        }),
      });
      if (res.ok) {
        const ticketId = `TRD-${Math.floor(100000 + Math.random() * 900000)}`;
        setSubmittedTicketId(ticketId);
        setSubject("");
        setDescription("");
      } else {
        alert("Failed to submit ticket. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      
      {/* Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-secondary text-foreground border border-border">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Support Desk Active • Systems Operational</span>
          </div>
          <span className="text-xs text-muted-foreground hidden sm:inline">• Average Ticket Response: &lt; 2 Hours</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Help & Support
        </h1>
      </div>

      {/* TOP SECTION: MOST FREQUENTLY ASKED QUESTIONS (Common Questions Grid) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
            <Flame className="w-4 h-4 text-primary" />
            Most Frequently Asked Questions
          </h2>
          <span className="text-xs text-muted-foreground">Select a topic to view immediate answer</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {FAQS.slice(0, 6).map((faq) => {
            const isSelected = expandedId === faq.id;
            return (
              <div
                key={faq.id}
                onClick={() => {
                  setExpandedId(faq.id);
                  document.getElementById(faq.id)?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 group ${
                  isSelected
                    ? "border-primary bg-primary/5 shadow-xs"
                    : "border-border bg-card hover:border-foreground/30 hover:bg-secondary/20"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                    isSelected ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                  }`}>
                    {faq.category}
                  </span>
                  <ArrowRight className={`w-3.5 h-3.5 transition-transform ${
                    isSelected ? "text-primary translate-x-1" : "text-muted-foreground group-hover:translate-x-1"
                  }`} />
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
                  {faq.question}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {faq.shortSummary}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Search & Topic Filters */}
      <div className="space-y-4 pt-2">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search all questions (e.g. 90 days, 14-day grace, AI scan quotas, lifetime storage, CSV backup)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-3 rounded-2xl border border-border bg-card text-foreground placeholder:text-muted-foreground text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-foreground transition-all shadow-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3.5 top-3.5 p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Mobile Topic Carousel (<sm) */}
        <div className="flex sm:hidden w-full">
          <MobileCarousel
            items={[
              { id: "all", label: "All Topics" },
              { id: "billing", label: "Billing & Policy" },
              { id: "retention", label: "Data Retention" },
              { id: "ai", label: "AI Scans & OCR" },
              { id: "accounts", label: "Broker Sync" },
              { id: "general", label: "Risk & Verification" },
            ]}
            activeId={selectedCategory}
            onChange={(newCat) => setSelectedCategory(newCat)}
            layoutId="support-category-pill-mobile"
            showArrows={false}
            className="w-full"
          />
        </div>

        {/* Desktop Filter Chips (sm+) */}
        <div className="hidden sm:flex flex-wrap items-center gap-1.5 p-1 bg-secondary/70 rounded-2xl border border-border/80">
          {[
            { id: "all", label: "All Topics" },
            { id: "billing", label: "Billing & Cancellation" },
            { id: "retention", label: "Data Retention & Grace" },
            { id: "ai", label: "AI Scans & OCR" },
            { id: "accounts", label: "Broker Sync" },
            { id: "general", label: "Risk, Verification & Rules" },
          ].map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`relative px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? "text-background dark:text-foreground font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="support-category-pill"
                    className="absolute inset-0 bg-foreground dark:bg-card rounded-xl shadow-xs border border-transparent dark:border-border"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accordion FAQ Details */}
      <div className="space-y-3" id="faq-section">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-primary" />
          Detailed Answers ({filteredFaqs.length})
        </h2>

        {filteredFaqs.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border text-muted-foreground text-xs space-y-2 bg-card">
            <p className="font-semibold text-foreground text-sm">No matching questions found for "{searchQuery}"</p>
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
                    onClick={() => setExpandedId(isExpanded ? null : faq.id)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="font-bold text-xs sm:text-sm text-foreground">
                      {faq.question}
                    </span>
                    <span className="p-1.5 rounded-lg text-muted-foreground shrink-0 bg-secondary/50">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="px-5 pb-5 pt-1 border-t border-border/40"
                      >
                        {faq.answer}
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
            Our technical support team reviews inquiries 24/7. Pro and Premium members receive expedited priority routing.
          </p>
        </div>

        {submittedTicketId ? (
          <div className="p-6 sm:p-8 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 space-y-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-400" />
              <div>
                <h4 className="font-bold text-base text-foreground">Ticket Successfully Submitted!</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Reference Ticket ID: <strong className="font-mono text-emerald-400">{submittedTicketId}</strong>
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
              A confirmation email has been dispatched to your registered address. A support specialist will follow up shortly.
            </p>
            <button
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
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-1.5">Category</label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-secondary/40 text-foreground text-xs font-medium focus:outline-none focus:ring-1 focus:ring-foreground"
                >
                  <option value="Retention / Billing">Data Retention &amp; Plan Renewal</option>
                  <option value="AI Scan Issue">AI Vision OCR Screenshot Extraction</option>
                  <option value="Broker Sync">Broker API Sync &amp; Verification</option>
                  <option value="Multi-Account">Account Switching &amp; P&amp;L</option>
                  <option value="General Bug">Bug Report / Technical Support</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-1.5">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-secondary/40 text-foreground text-xs font-medium focus:outline-none focus:ring-1 focus:ring-foreground"
                >
                  <option value="Normal">Normal</option>
                  <option value="High">High (Active Trading Issue)</option>
                  <option value="Urgent">Urgent (Billing / Subscription)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase mb-1.5">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="E.g. Inquiring about 14-day grace countdown"
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-secondary/40 text-foreground text-xs font-medium focus:outline-none focus:ring-1 focus:ring-foreground placeholder:text-muted-foreground"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase mb-1.5">Detailed Description</label>
              <textarea
                className="w-full min-h-[120px] rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground placeholder:text-muted-foreground resize-none leading-relaxed"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Please describe your question or issue in detail. If reporting a trade scan or broker issue, please include the broker name and symbol."
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-border/50">
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <AlertCircle className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>Never share your broker password, trading PIN, or bank OTP.</span>
              </div>

              <Button
                onClick={submitTicket}
                isDisabled={submitting}
                className="bg-primary hover:opacity-90 text-primary-foreground font-bold text-xs px-6 py-2.5 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
              >
                {submitting ? "Submitting..." : "Submit Priority Ticket"}
              </Button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
