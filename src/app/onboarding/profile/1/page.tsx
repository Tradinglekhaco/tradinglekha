"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

export default function ProfileStep1() {
  const [selected, setSelected] = useState<string | null>(null);

  const options = [
    { id: "newbie", title: "Newbie", desc: "< 1 year", emoji: "🐣" },
    { id: "climbing", title: "Climbing Ranks", desc: "1-3 years", emoji: "🧗‍♂️" },
    { id: "ninja", title: "Ninja Level", desc: "3-5 years", emoji: "🥷" },
    { id: "monk", title: "Monk Mode", desc: "5+ years", emoji: "🧘‍♂️" },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center py-6 bg-white dark:bg-zinc-950 px-6 h-full overflow-hidden">
      <div className="w-full max-w-2xl flex items-center justify-between mb-16 relative">
        <Link href="/onboarding/congrats" className="absolute left-0 text-zinc-400 hover:text-zinc-900 transition-colors">
          <ArrowLeft size={24} />
        </Link>
        <div className="flex-1 max-w-md mx-auto h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: "0%" }}
            animate={{ width: "33%" }}
            className="h-full bg-indigo-600 rounded-full"
          />
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl flex flex-col items-center"
      >
        <h1 className="text-3xl md:text-4xl font-bold text-zinc-900 dark:text-zinc-50 mb-10 text-center">
          How long have you been trading?
        </h1>

        <div className="w-full flex flex-col gap-4 mb-10">
          {options.map((option) => (
            <button
              key={option.id}
              onClick={() => setSelected(option.id)}
              className={`w-full flex items-center p-5 rounded-2xl border-2 transition-all ${
                selected === option.id 
                  ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-900/20" 
                  : "border-zinc-100 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-transparent"
              }`}
            >
              <div className="w-12 h-12 flex items-center justify-center text-3xl bg-zinc-100 dark:bg-zinc-800 rounded-full mr-5">
                {option.emoji}
              </div>
              <div className="text-left">
                <div className="font-bold text-zinc-900 dark:text-zinc-100 text-lg">{option.title}</div>
                <div className="text-zinc-500 dark:text-zinc-400 text-sm">{option.desc}</div>
              </div>
            </button>
          ))}
        </div>

        <Link href="/onboarding/profile/2" className="w-full sm:w-auto" passHref>
          <button 
            disabled={!selected}
            className={`w-full sm:w-[300px] py-4 rounded-xl font-semibold text-lg transition-all ${
              selected 
                ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/25 cursor-pointer" 
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed"
            }`}
          >
            Continue
          </button>
        </Link>
      </motion.div>
    </div>
  );
}
