"use client";

import { motion } from "framer-motion";
import { Star, ShieldCheck } from "lucide-react";

const col1Reviews = [
  {
    name: "Rahul Sharma",
    role: "Index Options Trader • Mumbai",
    desk: "Zerodha / F&O Desk",
    quote: "The discipline score completely stopped my revenge trading. Seeing a 14-day streak on my dashboard makes me respect my stop loss without second guessing.",
    rating: 5
  },
  {
    name: "Sarah Mitchell",
    role: "Funded Trader • London",
    desk: "PropDesk UK",
    quote: "Tradinglekha identified that 80% of my monthly losses occurred after 1:30 PM. Sticking to my morning cutoff rule saved me over £4,000 last month alone.",
    rating: 5
  },
  {
    name: "Rohan Mehta",
    role: "Nifty Scalper • Ahmedabad",
    desk: "AngelOne F&O",
    quote: "Gross P&L vs Net P&L breakdown was an eye-opener. I was overtrading and giving away 35% of profits to STT and brokerage. Cleanest journal UI I've seen.",
    rating: 5
  },
  {
    name: "Marcus Vance",
    role: "Futures & Macro Trader • Chicago",
    desk: "Apex Trader Funding",
    quote: "Most journals give you 50 confusing charts. Tradinglekha focuses 100% on process and rule adherence. The daily habit tracker is pure gold.",
    rating: 5
  }
];

const col2Reviews = [
  {
    name: "Priya Patel",
    role: "Equity Momentum Trader • Surat",
    desk: "Groww Active Desk",
    quote: "The calendar heatmap with daily net P&L gives me instant clarity on my weekly consistency. Manual entry is fast, smooth, and takes under 30 seconds per trade.",
    rating: 5
  },
  {
    name: "Daniel Park",
    role: "Crypto & Forex Day Trader • Singapore",
    desk: "FTMO Pro",
    quote: "I used to maintain a messy Excel sheet with broken macros. Tradinglekha gave me back my weekends. The trade tagging and playbook win rates are immaculate.",
    rating: 5
  },
  {
    name: "Ananya Verma",
    role: "Swing Trader • Bengaluru",
    desk: "Dhan SuperTrader",
    quote: "The CA-friendly tax report export saved me days during tax filing season. Turnover and net realized P&L were formatted exactly how my accountant needed.",
    rating: 5
  },
  {
    name: "David K.",
    role: "Swing & Breakout Trader • Sydney",
    desk: "Interactive Brokers",
    quote: "The risk guard alert prevents me from exceeding my max daily loss. As soon as I hit my limit, the dashboard reminds me to step away. Truly life changing.",
    rating: 5
  }
];

const col3Reviews = [
  {
    name: "Vikram Singhania",
    role: "Commodity & Futures Trader • Delhi",
    desk: "MCX Gold/Crude Desk",
    quote: "The analytics revealed that my Monday setups had a 78% win rate while Friday afternoon trades were consistently negative. Simple tweaks made me profitable.",
    rating: 5
  },
  {
    name: "James Okafor",
    role: "Forex Swing Trader • Toronto",
    desk: "Topstep Funded",
    quote: "The playbook feature lets me organize my exact entry rules. If a trade doesn't match my setup checklist, I simply don't take it. That is true edge.",
    rating: 5
  },
  {
    name: "Siddharth Nair",
    role: "BankNifty Expiry Specialist • Kochi",
    desk: "Kotak Securities",
    quote: "Clean, responsive, and blazing fast. Whether on my phone during market hours or reviewing on my iPad in the evening, the UI feels world class.",
    rating: 5
  },
  {
    name: "Elena Rostova",
    role: "Quantitative Day Trader • Zurich",
    desk: "SwissQuote Desk",
    quote: "No gimmicks or fake promises. Just raw, actionable statistics on execution, hold times, and discipline streaks. Every serious trader needs this.",
    rating: 5
  }
];

function StarRating() {
  return (
    <div className="flex gap-1 text-amber-400 mb-3" aria-label="5 out of 5 stars">
      {[...Array(5)].map((_, i) => (
        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
      ))}
    </div>
  );
}

export function WallOfLove() {
  return (
    <section
      id="wall-of-love"
      className="force-light w-full max-w-[1200px] mx-auto px-6 py-28 flex flex-col items-center border-t border-border/50"
    >
      <div className="mb-14 max-w-2xl text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4 border border-emerald-500/20">
          <ShieldCheck className="w-3.5 h-3.5" /> Verified Trader Community
        </div>
        <h2 className="text-4xl md:text-5xl font-bold dark:text-white tracking-tight text-foreground mb-4">
          Less guessing, more{" "}
          <span className="text-emerald-500">consistent discipline.</span>
        </h2>
        <p className="text-muted-foreground text-lg">
          Join hundreds of active Indian and international traders who measure process over random profit.
        </p>
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[720px] overflow-hidden relative w-full"
        style={{
          maskImage: "linear-gradient(to bottom, transparent, black 8%, black 92%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 8%, black 92%, transparent)",
        }}
      >
        {/* Column 1 */}
        <motion.div
          animate={{ y: [0, -1100] }}
          transition={{ repeat: Infinity, duration: 28, ease: "linear" }}
          className="flex flex-col gap-5"
        >
          {[...col1Reviews, ...col1Reviews].map((r, i) => (
            <div
              key={`col1-${i}`}
              className="bg-card shadow-sm border border-border p-6 rounded-2xl hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-muted-foreground">{r.desk}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500">VERIFIED</span>
              </div>
              <StarRating />
              <p className="text-[14px] text-foreground mb-5 leading-relaxed font-medium">
                "{r.quote}"
              </p>
              <div>
                <p className="text-sm font-bold text-foreground">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.role}</p>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Column 2 */}
        <motion.div
          animate={{ y: [-1100, 0] }}
          transition={{ repeat: Infinity, duration: 32, ease: "linear" }}
          className="flex flex-col gap-5"
        >
          {[...col2Reviews, ...col2Reviews].map((r, i) => (
            <div
              key={`col2-${i}`}
              className="bg-card shadow-sm border border-border p-6 rounded-2xl hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-muted-foreground">{r.desk}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500">VERIFIED</span>
              </div>
              <StarRating />
              <p className="text-[14px] text-foreground mb-5 leading-relaxed font-medium">
                "{r.quote}"
              </p>
              <div>
                <p className="text-sm font-bold text-foreground">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.role}</p>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Column 3 */}
        <motion.div
          animate={{ y: [0, -1100] }}
          transition={{ repeat: Infinity, duration: 25, ease: "linear" }}
          className="flex flex-col gap-5 hidden md:flex"
        >
          {[...col3Reviews, ...col3Reviews].map((r, i) => (
            <div
              key={`col3-${i}`}
              className="bg-card shadow-sm border border-border p-6 rounded-2xl hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-muted-foreground">{r.desk}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500">VERIFIED</span>
              </div>
              <StarRating />
              <p className="text-[14px] text-foreground mb-5 leading-relaxed font-medium">
                "{r.quote}"
              </p>
              <div>
                <p className="text-sm font-bold text-foreground">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.role}</p>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
