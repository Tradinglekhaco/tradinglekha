"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Check, TrendingUp } from "lucide-react";

export default function ProfileStep1() {
  const [selected, setSelected] = useState<string | null>(null);

  const options = [
    { id: "newbie", title: "Less than 1 Year", desc: "Beginner exploring strategies and markets", tag: "Novice" },
    { id: "climbing", title: "1 to 3 Years", desc: "Building consistent execution and risk rules", tag: "Intermediate" },
    { id: "ninja", title: "3 to 5 Years", desc: "Established track record and refined playbooks", tag: "Advanced" },
    { id: "veteran", title: "5+ Years", desc: "Full-time trader, fund manager, or prop trader", tag: "Veteran" },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-6">
      {/* Top Navigation & Step Indicator */}
      <div className="w-full max-w-xl flex items-center justify-between mb-8">
        <Link 
          href="/onboarding/congrats" 
          className="p-2 -ml-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider">Step 1 of 2</span>
          <div className="w-24 h-1.5 bg-secondary rounded-full overflow-hidden">
            <div className="w-1/2 h-full bg-emerald-500 rounded-full" />
          </div>
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-xl flex flex-col items-center"
      >
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3 text-center tracking-tight">
          How long have you been <span className="text-emerald-500">trading?</span>
        </h1>
        <p className="text-sm md:text-base text-muted-foreground mb-8 text-center max-w-md">
          Select your experience level to calibrate your risk metrics and benchmark expectations.
        </p>

        <div className="w-full flex flex-col gap-3 mb-8">
          {options.map((option) => {
            const isSelected = selected === option.id;
            return (
              <button
                key={option.id}
                onClick={() => setSelected(option.id)}
                className={`w-full flex items-center justify-between p-4.5 rounded-2xl border transition-all text-left cursor-pointer ${
                  isSelected 
                    ? "border-emerald-500 bg-emerald-500/5 shadow-xs" 
                    : "border-border bg-card hover:border-foreground/30"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    isSelected ? "bg-emerald-500 text-white" : "bg-secondary text-muted-foreground"
                  }`}>
                    {isSelected ? <Check size={18} /> : <TrendingUp size={18} />}
                  </div>
                  <div>
                    <div className="font-bold text-foreground text-base">{option.title}</div>
                    <div className="text-muted-foreground text-xs leading-relaxed">{option.desc}</div>
                  </div>
                </div>

                <span className={`text-[11px] font-mono font-medium px-2.5 py-1 rounded-md uppercase tracking-wider ${
                  isSelected 
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold" 
                    : "bg-secondary text-muted-foreground"
                }`}>
                  {option.tag}
                </span>
              </button>
            );
          })}
        </div>

        <Link href="/onboarding/profile/2" className="w-full sm:w-auto" passHref>
          <button 
            disabled={!selected}
            className={`w-full sm:w-[280px] py-3.5 px-8 rounded-full font-bold text-base transition-all ${
              selected 
                ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm cursor-pointer active:scale-95" 
                : "bg-muted text-muted-foreground cursor-not-allowed opacity-50"
            }`}
          >
            Continue
          </button>
        </Link>
      </motion.div>
    </div>
  );
}
