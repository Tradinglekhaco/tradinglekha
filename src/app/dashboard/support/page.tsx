'use client';
import { useState, useMemo } from "react";
import {
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Send,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { motion, AnimatePresence } from "framer-motion";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    id: "what-is-tradinglekha",
    question: "What is TradingLekha and who should use it?",
    answer:
      "TradingLekha is a trading journal and analytics platform for traders who want to record their trades, review performance and build more consistent trading habits. It can help organise trading activity across supported markets and profiles. It does not provide trading capital, funded accounts, brokerage services or guaranteed returns.",
  },
  {
    id: "csv-import",
    question: "Why is my CSV file not importing correctly?",
    answer:
      "Check that your file follows the supported CSV template and contains the required column names and data formats. Remove blank rows, check date and number formats, and make sure the file is not corrupted. If the issue continues, contact support@tradinglekha.com and share the error message and a sample file with sensitive information removed.",
  },
  {
    id: "risk-calculator",
    question: "What is the Risk Calculator used for?",
    answer:
      "The Risk Calculator is intended to help you estimate risk and position sizing using the inputs you provide. Check every input and calculation before making a trading decision. It is an educational and planning aid, not a recommendation or a guarantee that a trade will stay within a particular loss amount.",
  },
  {
    id: "analytics-financial-advice",
    question: "Are TradingLekha's analytics or AI insights financial advice?",
    answer:
      "No. TradingLekha's analytics, AI-generated observations, risk estimates and educational tools are intended for information, journaling and self-review. They are not personalised investment advice, trade recommendations or a promise of results.",
  },
  {
    id: "broker-funds-execution",
    question: "Does TradingLekha hold my broker funds or execute trades?",
    answer:
      "No. TradingLekha is a trading journal and analytics platform. It does not accept or hold your brokerage funds, manage your investment account or provide trading capital. Do not assume that connecting a broker authorises TradingLekha to place or modify orders. Always review the permissions shown in the broker connection flow.",
  },
  {
    id: "contact-support",
    question: "How can I contact TradingLekha support?",
    answer:
      "For account, billing, CSV import or broker-sync assistance, email support@tradinglekha.com. Include a brief description of the issue and relevant screenshots or error messages. Never send your password, OTP, full payment-card details or broker secret keys.",
  },
  {
    id: "bug-incorrect-calculation",
    question: "What should I do if I find a bug or incorrect calculation?",
    answer:
      "Report the issue to support@tradinglekha.com with the page or feature name, the steps that led to the issue, the expected result and the result you saw. Include a screenshot or sample data with personal and sensitive information removed. Verify important trading figures against your broker statement while the issue is being reviewed.",
  },
  {
    id: "broker-sync-readonly",
    question: "Is broker sync read-only and safe?",
    answer:
      "Connecting a broker is always your choice, and the connection is read-only. Trading Lekha can read your trades, orders and positions, but it cannot place, change or cancel an order. We never ask for your broker login or trading password. Access tokens and read-only credentials are stored in encrypted form. You can disconnect at any time from your settings, and we then stop syncing and delete the stored token. Trades already imported stay in your journal under your plan's retention rules.",
  },
  {
    id: "psychology-tracker",
    question: "How does the Psychology Tracker work?",
    answer:
      "The Psychology Tracker is included in Pro and Premium. You record how you felt around a trade, for example with tags such as fear of missing out, hesitation or overconfidence. The Cognitive Radar then shows these patterns next to your results, so you can see which states go with your best and worst trades. It is a self-review tool and not psychological or medical advice.",
  },
];

export default function SupportPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [subject, setSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState("Retention / Billing");
  const [priority, setPriority] = useState("Normal");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);

  const filteredFaqs = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return FAQS;
    return FAQS.filter(
      (faq) =>
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query)
    );
  }, [searchQuery]);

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
    <div className="max-w-4xl space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Help &amp; Support
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Need help? Browse the FAQs below or email{" "}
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
          placeholder="Search questions..."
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

      {/* Simple Inline Dropdown FAQ */}
      <div className="space-y-3" id="faq-section">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-primary" />
          Frequently Asked Questions ({filteredFaqs.length})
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
                        <div className="px-5 pb-5 pt-3 border-t border-border/40 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                          {faq.answer}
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
                  placeholder="Brief summary of the issue"
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-secondary/40 text-foreground text-xs font-medium focus:outline-none focus:ring-1 focus:ring-foreground placeholder:text-muted-foreground"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase mb-1.5">
                Detailed Description
              </label>
              <textarea
                className="w-full min-h-[120px] rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-foreground placeholder:text-muted-foreground resize-none leading-relaxed"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include the page or feature name, steps that led to the issue, expected result, and result you saw."
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-border/50">
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <AlertCircle className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>
                  Never send your password, OTP, full payment-card details or broker secret keys.
                </span>
              </div>

              <Button
                onClick={submitTicket}
                isDisabled={submitting}
                className="bg-primary hover:opacity-90 text-primary-foreground font-bold text-xs px-6 py-2.5 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
              >
                {submitting ? "Submitting..." : "Submit Ticket"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
