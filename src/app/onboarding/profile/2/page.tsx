"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

export default function ProfileStep2() {
  const [selected, setSelected] = useState<string[]>([]);

  const options = [
    { id: "personal", title: "Personal Capital" },
    { id: "prop", title: "Prop Firm Account" },
    { id: "not_started", title: "I haven't started yet" },
  ];

  const toggleOption = (id: string) => {
    setSelected((prev) => 
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center py-6 bg-white dark:bg-zinc-950 px-6 h-full overflow-hidden">
      <div className="w-full max-w-2xl flex items-center justify-between mb-16 relative">
        <Link href="/onboarding/profile/1" className="absolute left-0 text-zinc-400 hover:text-zinc-900 transition-colors">
          <ArrowLeft size={24} />
        </Link>
        <div className="flex-1 max-w-md mx-auto h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: "33%" }}
            animate={{ width: "66%" }}
            className="h-full bg-indigo-600 rounded-full"
          />
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl flex flex-col items-center"
      >
        <h1 className="text-3xl md:text-4xl font-bold text-zinc-900 dark:text-zinc-50 mb-2 text-center">
          What do you use to Trade:
        </h1>
        <p className="text-zinc-500 mb-10">Select all that apply</p>

        <div className="w-full flex flex-col gap-4 mb-10">
          {options.map((option) => (
            <button
              key={option.id}
              onClick={() => toggleOption(option.id)}
              className={`w-full flex items-center justify-center py-5 px-6 rounded-2xl border-2 transition-all ${
                selected.includes(option.id)
                  ? "border-indigo-600 text-indigo-700 font-bold bg-indigo-50/50 dark:bg-indigo-900/20 dark:text-indigo-400" 
                  : "border-zinc-100 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-transparent text-zinc-700 dark:text-zinc-300 font-semibold"
              }`}
            >
              <div className="text-center text-lg">{option.title}</div>
            </button>
          ))}
        </div>

        {/* Redirect to pricing since onboarding is done */}
        <Link href="/pricing" className="w-full sm:w-auto" passHref>
          <button 
            disabled={selected.length === 0}
            className={`w-full sm:w-[300px] py-4 rounded-xl font-semibold text-lg transition-all ${
              selected.length > 0 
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
