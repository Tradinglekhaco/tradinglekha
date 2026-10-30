"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Star, ShieldCheck, CheckCircle2, TrendingUp, Sparkles, Filter } from "lucide-react";

type Review = {
  name: string;
  role: string;
  desk: string;
  quote: string;
  rating: number;
  category: "fo" | "equity" | "prop" | "crypto";
  metric?: string;
  avatarSeed: string;
};

const allReviews: Review[] = [
  // Column 1
  {
    name: "Rahul Sharma",
    role: "Index Options Scalper • Mumbai",
    desk: "Zerodha Kite • F&O Desk",
    quote: "The discipline score completely stopped my revenge trading. Seeing a 14-day streak on my dashboard makes me respect my stop loss without second guessing. Best ₹1,499 invested in my career.",
    rating: 5,
    category: "fo",
    metric: "14-Day Streak",
    avatarSeed: "Rahul",
  },
  {
    name: "Sarah Mitchell",
    role: "Funded Trader • London",
    desk: "FTMO Pro Funded Desk",
    quote: "Tradinglekha identified that 80% of my monthly losses occurred after 1:30 PM. Sticking to my morning cutoff rule saved me over £4,200 last month alone.",
    rating: 5,
    category: "prop",
    metric: "Saved £4.2k",
    avatarSeed: "Sarah",
  },
  {
    name: "Rohan Mehta",
    role: "Nifty Scalper • Ahmedabad",
    desk: "AngelOne SuperTrader",
    quote: "Gross P&L vs Net P&L breakdown was an eye-opener. I was overtrading and giving away 35% of profits to STT and brokerage. Cleanest journal UI I've seen.",
    rating: 5,
    category: "fo",
    metric: "Cut STT Fees 35%",
    avatarSeed: "Rohan",
  },
  {
    name: "Marcus Vance",
    role: "Futures & Macro Trader • Chicago",
    desk: "Apex Trader Funding",
    quote: "Most journals give you 50 confusing charts. Tradinglekha focuses 100% on process and rule adherence. The daily habit tracker is pure gold for prop traders.",
    rating: 5,
    category: "prop",
    metric: "Topstep Passed",
    avatarSeed: "Marcus",
  },
  {
    name: "Kavita Reddy",
    role: "FinNifty Expiry Specialist • Hyderabad",
    desk: "Dhan Lightning Desk",
    quote: "I used to blow up on 0DTE Tuesdays. The automatic risk-guard alert triggers when my daily loss hits 2%, physically reminding me to close the browser.",
    rating: 5,
    category: "fo",
    metric: "Zero Blowups",
    avatarSeed: "Kavita",
  },
  {
    name: "Lucas Dubois",
    role: "Forex Swing Trader • Paris",
    desk: "Interactive Brokers",
    quote: "Tagging trades by playbook setup let me realize that my EUR/USD Asian range breakouts were losing money, while London opens yielded 3.2R consistently.",
    rating: 5,
    category: "equity",
    metric: "+3.2R Average",
    avatarSeed: "Lucas",
  },
  {
    name: "Aditya Roy",
    role: "MCX Crude & Natural Gas • Kolkata",
    desk: "Kotak Securities Neo",
    quote: "Commodity volatility requires ice in your veins. The discipline board acts as an unbiased accountability coach keeping my sizing strictly under 1.5%.",
    rating: 5,
    category: "equity",
    metric: "1.5% Max Risk",
    avatarSeed: "Aditya",
  },
  {
    name: "Hannah Schmidt",
    role: "Crypto Momentum Scalper • Berlin",
    desk: "Binance & Bybit",
    quote: "The screenshot annotator links charts directly to trade entries. Reviewing my weekend execution takes 15 minutes instead of 3 hours in spreadsheets.",
    rating: 5,
    category: "crypto",
    metric: "Saved 3h/week",
    avatarSeed: "Hannah",
  },

  // Column 2
  {
    name: "Priya Patel",
    role: "Equity Momentum Trader • Surat",
    desk: "Groww Active Desk",
    quote: "The calendar heatmap with daily net P&L gives me instant clarity on my weekly consistency. Manual entry is fast, smooth, and takes under 30 seconds per trade.",
    rating: 5,
    category: "equity",
    metric: "68% Win Rate",
    avatarSeed: "Priya",
  },
  {
    name: "Daniel Park",
    role: "Forex Day Trader • Singapore",
    desk: "FundedNext 200k Desk",
    quote: "I used to maintain a messy Excel sheet with broken macros. Tradinglekha gave me back my weekends. The trade tagging and playbook win rates are immaculate.",
    rating: 5,
    category: "prop",
    metric: "Funded 200k",
    avatarSeed: "Daniel",
  },
  {
    name: "Ananya Verma",
    role: "Swing Trader • Bengaluru",
    desk: "Zerodha Long-term Desk",
    quote: "The CA-friendly tax report export saved me days during tax filing season. Turnover and net realized P&L were formatted exactly how my accountant needed.",
    rating: 5,
    category: "equity",
    metric: "CA Tax Ready",
    avatarSeed: "Ananya",
  },
  {
    name: "David K.",
    role: "Breakout Trader • Sydney",
    desk: "Interactive Brokers Pro",
    quote: "The risk guard alert prevents me from exceeding my max daily loss. As soon as I hit my limit, the dashboard reminds me to step away. Truly life changing.",
    rating: 5,
    category: "prop",
    metric: "Protected Drawdown",
    avatarSeed: "David",
  },
  {
    name: "Manish Agarwal",
    role: "BankNifty Options Buyer • Jaipur",
    desk: "Fyers Web 3.0",
    quote: "As an option buyer, time decay is your worst enemy. The trade duration analytics showed me that trades held over 45 minutes were 72% net negative.",
    rating: 5,
    category: "fo",
    metric: "Cut Decay Loss",
    avatarSeed: "Manish",
  },
  {
    name: "Chloe Chen",
    role: "US Equities Day Trader • Taipei",
    desk: "TradeZero Pro",
    quote: "Pre-market pledge checklist is now part of my morning coffee. If I don't mark my key levels, I don't execute. Process has replaced impulse.",
    rating: 5,
    category: "equity",
    metric: "Process First",
    avatarSeed: "Chloe",
  },
  {
    name: "Tanmay Deshmukh",
    role: "Nifty Weekly Expiry Seller • Pune",
    desk: "Sensibull + Zerodha",
    quote: "Multi-account isolation is brilliant. I have my aggressive intraday scalps isolated from my positional theta strangles without mixing statistics.",
    rating: 5,
    category: "fo",
    metric: "Dual Profiles",
    avatarSeed: "Tanmay",
  },
  {
    name: "Alexei Volkov",
    role: "Crypto Derivatives • Dubai",
    desk: "Deribit Institutional",
    quote: "Fastest manual logging workflow in the game. Dark mode UI feels as responsive as an institutional Bloomberg terminal.",
    rating: 5,
    category: "crypto",
    metric: "Blazing Fast",
    avatarSeed: "Alexei",
  },

  // Column 3
  {
    name: "Vikram Singhania",
    role: "Commodity & Futures Trader • Delhi",
    desk: "MCX Gold / Silver Desk",
    quote: "The analytics revealed that my Monday setups had a 78% win rate while Friday afternoon trades were consistently negative. Simple tweaks made me profitable.",
    rating: 5,
    category: "equity",
    metric: "78% Mon Win Rate",
    avatarSeed: "Vikram",
  },
  {
    name: "James Okafor",
    role: "Forex Swing Trader • Toronto",
    desk: "Topstep Funded $150k",
    quote: "The playbook feature lets me organize my exact entry rules. If a trade doesn't match my setup checklist, I simply don't take it. That is true edge.",
    rating: 5,
    category: "prop",
    metric: "150k Funded",
    avatarSeed: "James",
  },
  {
    name: "Siddharth Nair",
    role: "BankNifty Expiry Specialist • Kochi",
    desk: "Kotak Securities Neo",
    quote: "Clean, responsive, and blazing fast. Whether on my phone during market hours or reviewing on my iPad in the evening, the UI feels world class.",
    rating: 5,
    category: "fo",
    metric: "Mobile Optimized",
    avatarSeed: "Siddharth",
  },
  {
    name: "Elena Rostova",
    role: "Quantitative Day Trader • Zurich",
    desk: "SwissQuote Desk",
    quote: "No gimmicks or fake promises. Just raw, actionable statistics on execution, hold times, and discipline streaks. Every serious trader needs this.",
    rating: 5,
    category: "equity",
    metric: "Pure Math",
    avatarSeed: "Elena",
  },
  {
    name: "Karan Johal",
    role: "Nifty Index Options • Chandigarh",
    desk: "Upstox Pro Desk",
    quote: "I've tried 4 different journaling apps. Tradinglekha is the only one that understands Indian market mechanics: lot sizes, STT, and strike pricing.",
    rating: 5,
    category: "fo",
    metric: "Indian Broker Ready",
    avatarSeed: "Karan",
  },
  {
    name: "Liam O'Connor",
    role: "Futures Scalper • Dublin",
    desk: "E-mini S&P 500",
    quote: "The R-multiple distribution chart proved to me that letting winners run to 2R while cutting losers at 1R generates consistent equity expansion.",
    rating: 5,
    category: "equity",
    metric: "+2.1R Multiplier",
    avatarSeed: "Liam",
  },
  {
    name: "Arjun Nambiar",
    role: "Smallcap Momentum • Chennai",
    desk: "Groww + TradingView",
    quote: "Being able to upload trade screenshots and annotate key support breakdowns in seconds makes my evening review something I actually look forward to.",
    rating: 5,
    category: "equity",
    metric: "Evening Routine",
    avatarSeed: "Arjun",
  },
  {
    name: "Mateo Silva",
    role: "Crypto Algorithmic Trader • São Paulo",
    desk: "Binance Futures Desk",
    quote: "The API sync is clean and the discipline metrics correlate 100% with my monthly drawdowns. Discipline is the only real edge.",
    rating: 5,
    category: "crypto",
    metric: "Edge Confirmed",
    avatarSeed: "Mateo",
  },
];

function StarRating() {
  return (
    <div className="flex gap-1 text-amber-400 mb-2.5" aria-label="5 out of 5 stars">
      {[...Array(5)].map((_, i) => (
        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
      ))}
    </div>
  );
}

export function WallOfLove() {
  const [filter, setFilter] = useState<"all" | "fo" | "equity" | "prop" | "crypto">("all");

  const filtered = useMemo(() => {
    if (filter === "all") return allReviews;
    return allReviews.filter((r) => r.category === filter);
  }, [filter]);

  // Split filtered reviews into 3 columns
  const col1 = useMemo(() => filtered.filter((_, i) => i % 3 === 0), [filtered]);
  const col2 = useMemo(() => filtered.filter((_, i) => i % 3 === 1), [filtered]);
  const col3 = useMemo(() => filtered.filter((_, i) => i % 3 === 2), [filtered]);

  return (
    <section
      id="wall-of-love"
      className="w-full max-w-[1240px] mx-auto px-6 py-28 flex flex-col items-center border-t border-black/5 dark:border-white/10 relative z-20"
    >
      <div className="mb-12 max-w-2xl text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4 border border-emerald-500/20">
          <ShieldCheck className="w-3.5 h-3.5" /> 1,200+ Verified Traders Worldwide
        </div>
        <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
          Less guessing, more{" "}
          <span className="text-emerald-500">consistent discipline.</span>
        </h2>
        <p className="text-muted-foreground text-base md:text-lg leading-relaxed">
          Read verified feedback from active F&O scalpers, equity swing traders, and prop desk professionals who rely on Tradinglekha every market session.
        </p>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-8 bg-black/[0.03] dark:bg-white/[0.03] p-1.5 rounded-full border border-black/5 dark:border-white/5">
          {[
            { id: "all", label: "All Reviews (24+)" },
            { id: "fo", label: "F&O Traders" },
            { id: "equity", label: "Equity & Swing" },
            { id: "prop", label: "Prop Funded" },
            { id: "crypto", label: "Forex & Crypto" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                filter === tab.id
                  ? "bg-emerald-500 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Vertical Infinite Floating Wall */}
      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-5 h-[800px] overflow-hidden relative w-full"
        style={{
          maskImage: "linear-gradient(to bottom, transparent, black 6%, black 94%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 6%, black 94%, transparent)",
        }}
      >
        {/* Column 1 */}
        <motion.div
          animate={{ y: [0, -1400] }}
          transition={{ repeat: Infinity, duration: 32, ease: "linear" }}
          className="flex flex-col gap-5"
        >
          {[...col1, ...col1].map((review, i) => (
            <ReviewCard key={`col1-${i}-${review.name}`} review={review} />
          ))}
        </motion.div>

        {/* Column 2 */}
        <motion.div
          animate={{ y: [-700, -2100] }}
          transition={{ repeat: Infinity, duration: 36, ease: "linear" }}
          className="flex flex-col gap-5"
        >
          {[...col2, ...col2].map((review, i) => (
            <ReviewCard key={`col2-${i}-${review.name}`} review={review} />
          ))}
        </motion.div>

        {/* Column 3 */}
        <motion.div
          animate={{ y: [0, -1400] }}
          transition={{ repeat: Infinity, duration: 30, ease: "linear" }}
          className="flex flex-col gap-5 hidden md:flex"
        >
          {[...col3, ...col3].map((review, i) => (
            <ReviewCard key={`col3-${i}-${review.name}`} review={review} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <div className="bg-white/80 dark:bg-zinc-950/80 border border-black/5 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:border-emerald-500/30 transition-all backdrop-blur-md flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <StarRating />
          {review.metric && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              {review.metric}
            </span>
          )}
        </div>

        <p className="text-foreground text-xs md:text-[13px] leading-relaxed font-medium mb-5">
          "{review.quote}"
        </p>
      </div>

      <div className="flex items-center gap-3 pt-3 border-t border-black/5 dark:border-white/5">
        <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-black text-xs flex items-center justify-center shrink-0">
          {review.name.charAt(0)}
        </div>
        <div className="truncate">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-xs text-foreground truncate">{review.name}</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          </div>
          <span className="text-[11px] text-muted-foreground block truncate">{review.desk}</span>
        </div>
      </div>
    </div>
  );
}
