'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

const cards = [
  {
    title: 'Dive deeper into your strategy',
    description: 'Over 50+ reports to help you visualize your trading performance.',
    icon: '📊',
  },
  {
    title: 'Understand your trading behaviors',
    description: 'Gain key insights in your trading behaviors by digging deeper into over 50+ reports.',
    icon: '🧠',
  },
  {
    title: 'Get a summary of whats working for you',
    description: 'Curated summaries for you to understand your strengths and weaknesses as a trader.',
    icon: '🎯',
  },
  {
    title: 'Automated Journaling',
    description: 'Easy methods like broker sync, file upload, or even manual trade adds. Everything is automated.',
    icon: '⚡',
  },
  {
    title: 'Unlimited Accounts',
    description: 'Stay on top of your progress with unlimited trading accounts, seamlessly connected in one place.',
    icon: '♾️',
  },
  {
    title: 'Automated Statistics',
    description: 'No more manual calculations. We\'ll automatically present your trading stats in an easy way.',
    icon: '📈',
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
    <section ref={targetRef} className="relative h-[400vh]">
      <div className="sticky top-0 h-screen w-full flex flex-col justify-center overflow-hidden py-24">
        
        <div className="w-full max-w-[1200px] mx-auto px-6 mb-12">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground max-w-2xl">Everything you need to trade like a <span className="text-emerald-500">professional.</span></h2>
        </div>

        <div className="w-full overflow-hidden">
          {/* Scrollable Container */}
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
  );
}
