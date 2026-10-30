'use client';

import { useState, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Check, ShieldAlert, Flame, Target, Sparkles, TrendingUp, AlertTriangle } from 'lucide-react';

const ruleCards = [
  {
    rule: 'Hard stop-loss entered before order confirmation',
    status: 'Followed',
    streak: '16 days',
    saved: 'Saved ₹18,400',
    type: 'risk',
  },
  {
    rule: 'Risk strictly under 1.5% of total capital per trade',
    status: 'Followed',
    streak: '12 days',
    saved: 'Protected',
    type: 'risk',
  },
  {
    rule: 'Maximum 3 trades/day — zero overtrading in chop',
    status: 'Followed',
    streak: '9 days',
    saved: 'Saved ₹12,800',
    type: 'habit',
  },
  {
    rule: 'Two consecutive losses → mandatory 30m screen cutoff',
    status: 'Followed',
    streak: '21 days',
    saved: 'Zero Tilt',
    type: 'psychology',
  },
];

const habitMetrics = [
  { name: 'Setup Quality & Triggers', score: 94, color: 'bg-emerald-500' },
  { name: 'Emotional & Tilt Control', score: 91, color: 'bg-teal-500' },
  { name: 'Risk & Sizing Adherence', score: 98, color: 'bg-emerald-400' },
  { name: 'Pre-Market Routine', score: 88, color: 'bg-sky-500' },
];

export function DisciplineScoreRing() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: '-100px' });
  const [pledges, setPledges] = useState([true, true, true, true]);

  const togglePledge = (idx: number) => {
    setPledges(prev => {
      const next = [...prev];
      next[idx] = !next[idx];
      return next;
    });
  };

  const radius = 76;
  const circumference = 2 * Math.PI * radius;
  const scorePercent = 92;

  return (
    <section className="w-full max-w-[1200px] mx-auto px-6 py-28 relative z-20">
      <div className="flex flex-col gap-12" ref={containerRef}>
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4 border border-emerald-500/20">
              <Target className="w-3.5 h-3.5" /> Plan-Adherence Engine
            </div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground leading-[1.15]">
              Discipline <span className="text-emerald-500">over everything.</span>
            </h2>
            <p className="text-muted-foreground text-base md:text-lg mt-3 leading-relaxed">
              Traders don't blow accounts from bad charts. They fail by breaking their own rules. Tradinglekha measures execution discipline independently from random P&L outcomes.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2.5 rounded-2xl w-fit">
            <Flame className="w-5 h-5 text-emerald-500" />
            <div>
              <span className="text-xs text-muted-foreground font-semibold block">Active Streak</span>
              <span className="text-sm font-bold text-foreground">14 Days Perfect Rules</span>
            </div>
          </div>
        </div>

        {/* Board Simulation Container */}
        <div className="rounded-[2.5rem] border border-black/10 dark:border-white/10 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl p-6 md:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left 4 Cols: Adherence Score Gauge + Habits */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              {/* Circular Gauge Card */}
              <div className="p-6 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 flex flex-col items-center text-center">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-4">
                  Today's Discipline Score
                </span>

                <div className="relative w-48 h-48 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90 filter drop-shadow-[0_0_15px_rgba(16,185,129,0.25)]">
                    <circle
                      cx="96" cy="96" r={radius}
                      stroke="currentColor"
                      strokeWidth="10"
                      className="text-black/5 dark:text-white/10"
                      fill="none"
                    />
                    <motion.circle
                      cx="96" cy="96" r={radius}
                      stroke="url(#discRingGrad)"
                      strokeWidth="10"
                      fill="none"
                      strokeDasharray={circumference}
                      initial={{ strokeDashoffset: circumference }}
                      animate={isInView ? { strokeDashoffset: circumference * (1 - scorePercent / 100) } : { strokeDashoffset: circumference }}
                      transition={{ duration: 2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="discRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#34d399" />
                      </linearGradient>
                    </defs>
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-5xl font-black text-foreground tracking-tighter">
                      {scorePercent}<span className="text-2xl text-emerald-500">%</span>
                    </span>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mt-1">
                      Grade A • Consistent
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-black/5 dark:border-white/5 w-full flex justify-between text-xs">
                  <span className="text-muted-foreground">Monthly Rule Honor</span>
                  <span className="font-bold text-foreground">94.8%</span>
                </div>
              </div>

              {/* Habit Metrics Card */}
              <div className="p-6 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 flex flex-col gap-4">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                  Discipline Index by Category
                </span>
                {habitMetrics.map((hm) => (
                  <div key={hm.name} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-foreground">{hm.name}</span>
                      <span className="text-emerald-500 font-bold">{hm.score}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${hm.color}`}
                        initial={{ width: 0 }}
                        animate={isInView ? { width: `${hm.score}%` } : { width: 0 }}
                        transition={{ duration: 1.2, delay: 0.4 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 8 Cols: Real Rule Compliance Matrix & Leaks Guard */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              
              {/* Cost of Broken Rules Savings Banner */}
              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500 text-white shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Cost of Rule Violations: ₹0 today</h3>
                    <p className="text-xs text-muted-foreground">
                      You saved an estimated <strong className="text-emerald-500">₹31,200</strong> this month simply by honoring stop-loss criteria.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold px-3 py-1 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 rounded-full border border-emerald-500/30 whitespace-nowrap">
                  100% Rules Followed
                </span>
              </div>

              {/* Active Rules List */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                    Your Core Trading Rules
                  </span>
                  <span className="text-xs text-muted-foreground">Interactive Adherence Matrix</span>
                </div>

                {ruleCards.map((rc, i) => (
                  <motion.div
                    key={rc.rule}
                    initial={{ opacity: 0, y: 15 }}
                    animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 15 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                    className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-emerald-500/30 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-full bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 shrink-0">
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </div>
                      <span className="text-sm font-semibold text-foreground">{rc.rule}</span>
                    </div>

                    <div className="flex items-center gap-3 pl-8 sm:pl-0">
                      <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 whitespace-nowrap">
                        {rc.saved}
                      </span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {rc.streak}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Daily Pre-Market Routine Checklist */}
              <div className="p-5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-bold text-foreground uppercase tracking-widest">
                      Pre-Session Commitment Pledge
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">Click to toggle pledge</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {[
                    'Key S/R & VWAP levels marked before market open',
                    'Maximum loss threshold set and written on desk',
                    'Economic calendar & major earnings checked',
                    'Zero positions on open — waited for first 15m candle',
                  ].map((text, idx) => (
                    <button
                      key={text}
                      type="button"
                      onClick={() => togglePledge(idx)}
                      className={`flex items-center gap-2.5 p-3 rounded-xl text-left text-xs font-medium transition-all border ${
                        pledges[idx]
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-foreground'
                          : 'bg-transparent border-black/5 dark:border-white/5 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                          pledges[idx]
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-zinc-400 bg-transparent'
                        }`}
                      >
                        {pledges[idx] && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className="line-clamp-1">{text}</span>
                    </button>
                  ))}
                </div>
              </div>

            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
