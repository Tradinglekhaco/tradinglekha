'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  BarChart3,
  Brain,
  Target,
  Zap,
  Layers,
  TrendingUp,
} from 'lucide-react';

const cards = [
  {
    title: 'Dive deeper into your strategy',
    description: 'Over 50+ visual reports to help you dissect your setups, win rates, and profit factors.',
    icon: <BarChart3 className="w-8 h-8 text-emerald-500" />,
  },
  {
    title: 'Understand your trading behaviors',
    description: 'Gain key insights into revenge trading, overtrading, and FOMO patterns across your trading days.',
    icon: <Brain className="w-8 h-8 text-emerald-500" />,
  },
  {
    title: "Get a summary of what's working",
    description: 'Data-driven summaries identifying your highest expectancy setups and biggest leakages.',
    icon: <Target className="w-8 h-8 text-emerald-500" />,
  },
  {
    title: 'Streamlined Trade Journaling',
    description: '1-Click broker CSV imports or lightning-fast manual trade entries. Structured in seconds.',
    icon: <Zap className="w-8 h-8 text-emerald-500" />,
  },
  {
    title: 'Multi-Account Segregation',
    description: 'Manage distinct trading portfolios—Intraday F&O, Swing, and Long Term—clearly segregated.',
    icon: <Layers className="w-8 h-8 text-emerald-500" />,
  },
  {
    title: 'Automated Statistics & Tax Prep',
    description: 'No more manual Excel math. Real Net P&L, turnover, STT, and CA-ready tax breakdowns.',
    icon: <TrendingUp className="w-8 h-8 text-emerald-500" />,
  }
];

export function PremiumFeatureCards() {
  const targetRef = useRef<HTMLDivElement>(null);
  
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start start', 'end end'],
  });

  const x = useTransform(scrollYProgress, [0, 1], ['0%', '-83.33%']);

  return (
    <>
      {/* Desktop view: sticky horizontal card track */}
      <section ref={targetRef} className="hidden md:block relative h-[400vh]">
        <div className="sticky top-0 h-screen w-full flex flex-col justify-center overflow-hidden py-24">
          <div className="w-full max-w-[1200px] mx-auto px-6 mb-12">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground max-w-2xl">
              Everything you need to trade like a <span className="text-emerald-500">professional.</span>
            </h2>
          </div>

          <div className="w-full overflow-hidden">
            <motion.div style={{ x }} className="flex gap-6 px-6 md:px-[max(1.5rem,calc((100vw-1200px)/2))] w-max">
              {cards.map((card, idx) => {
                return (
                  <div key={idx} className="w-[85vw] sm:w-[450px] bg-secondary rounded-[24px] border border-border p-2 shadow-sm shrink-0">
                    <div className="bg-card rounded-[20px] border border-border shadow-sm p-8 md:p-12 h-[400px] relative overflow-hidden flex flex-col justify-between">
                      <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl flex items-center justify-center text-3xl mb-8 border border-emerald-100 dark:border-emerald-500/20">
                        {card.icon}
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold mb-4 tracking-tight leading-tight text-foreground">{card.title}</h3>
                        <p className="text-muted-foreground leading-relaxed font-medium">{card.description}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Mobile view: natural stacked vertical grid (zero horizontal overflow or trapped scroll) */}
      <section className="block md:hidden py-12 px-4 max-w-full">
        <div className="mb-6">
          <h2 className="text-3xl font-bold tracking-tight text-foreground leading-tight">
            Everything you need to trade like a <span className="text-emerald-500">professional.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3.5">
          {cards.map((card, idx) => (
            <div key={idx} className="w-full bg-secondary rounded-2xl border border-border p-1.5 shadow-sm">
              <div className="bg-card rounded-xl border border-border p-5 flex flex-col justify-between">
                <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl flex items-center justify-center mb-3.5 border border-emerald-100 dark:border-emerald-500/20">
                  {card.icon}
                </div>
                <div>
                  <h3 className="text-lg font-bold mb-1.5 tracking-tight leading-snug text-foreground">{card.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
