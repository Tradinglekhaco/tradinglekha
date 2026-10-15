"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export default function CongratsPage() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center relative overflow-hidden bg-white dark:bg-zinc-950">
      {/* Soft gradient background similar to image */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-100 via-purple-50 to-emerald-50 dark:from-indigo-950 dark:via-zinc-950 dark:to-emerald-950 opacity-70" />
      
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 flex flex-col items-center text-center max-w-xl px-6"
      >
        {/* Abstract/Logo Icon container */}
        <div className="w-24 h-24 md:w-32 md:h-32 bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl flex items-center justify-center mb-10 p-4 border border-zinc-100 dark:border-zinc-800">
          <img src="/images/logo.png" alt="Icon" className="w-full h-full object-contain" />
        </div>

        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 mb-6">
          Welcome to Tradinglekha
        </h1>
        
        <p className="text-lg md:text-xl text-zinc-600 dark:text-zinc-400 mb-12">
          The only tool you need to become a profitable trader.
        </p>

        <Link href="/onboarding/profile/1" className="w-full sm:w-auto">
          <button className="w-full sm:w-[300px] py-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-lg transition-all hover:scale-[1.02] active:scale-95 shadow-lg shadow-indigo-500/25">
            Continue
          </button>
        </Link>
      </motion.div>
    </div>
  );
}
