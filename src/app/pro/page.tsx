"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit, Coins, Globe, ChevronRight, Check, LayoutDashboard, UploadCloud, ScanLine, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function ProShowcase() {
  // Demo 1: Multi-Currency State
  const [currency, setCurrency] = useState<"USD" | "INR" | "EUR">("USD");
  const currencyData = {
    USD: { symbol: "$", pnl: "+4,250.00", winRate: "62%", volume: "$124,000" },
    INR: { symbol: "₹", pnl: "+3,54,000.00", winRate: "62%", volume: "₹1,03,00,000" },
    EUR: { symbol: "€", pnl: "+3,890.00", winRate: "62%", volume: "€113,500" },
  };

  // Demo 2: Account Segregation State
  const [activeAccount, setActiveAccount] = useState<"options" | "equity">("options");
  const accountData = {
    options: { name: "Day Trading (Options)", trades: ["NIFTY 21400 CE", "BANKNIFTY 48000 PE", "FINNIFTY 21200 CE"], pnl: "+₹12,400" },
    equity: { name: "Swing (Equity)", trades: ["HDFCBANK", "RELIANCE", "TCS"], pnl: "+₹45,000" }
  };

  // Demo 3: AI OCR State
  const [ocrState, setOcrState] = useState<"idle" | "uploaded" | "scanning" | "done">("idle");

  const handleOcrDemo = () => {
    if (ocrState === "idle") setOcrState("uploaded");
    else if (ocrState === "uploaded") {
      setOcrState("scanning");
      setTimeout(() => setOcrState("done"), 2000);
    }
    else if (ocrState === "done") setOcrState("idle");
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#0a0a0a] text-zinc-900 dark:text-zinc-100 font-sans selection:bg-sky-500/30 overflow-x-hidden">
      
      {/* Navbar Minimal */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-md border-b border-black/5 dark:border-white/5">
        <Link href="/"><Logo /></Link>
        <div className="flex items-center gap-6">
          <ThemeToggle />
          <Link href="/pricing" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors">Pricing</Link>
          <Link href="/pricing/checkout?plan=pro&currency=USD&cycle=monthly" className="px-4 py-2 text-sm font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-sm">
            Get Pro
          </Link>
        </div>
      </nav>

      {/* Hero (Professional, Clean) */}
      <section className="pt-40 pb-20 px-6 max-w-4xl mx-auto text-center">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-4xl md:text-6xl font-semibold tracking-tight text-zinc-900 dark:text-white mb-6">
            Pro features.<br />
            <span className="text-zinc-500">Uncompromised clarity.</span>
          </h1>
          <p className="text-lg md:text-xl text-zinc-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            Eliminate manual data entry with AI Vision. Segregate your trading strategies into multiple accounts. Analyze your edge in any currency.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/pricing/checkout?plan=pro&currency=USD&cycle=monthly" className="w-full sm:w-auto px-6 py-3 text-sm font-semibold bg-sky-500 text-white rounded-lg hover:bg-sky-600 transition-colors shadow-sm flex items-center justify-center gap-2">
              Upgrade to Pro <ArrowRight size={16} />
            </Link>
            <Link href="#interactive-demos" className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors flex items-center justify-center">
              Try the interactive demos
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Interactive Demos Section */}
      <section id="interactive-demos" className="px-6 py-20 max-w-5xl mx-auto space-y-32">
        
        {/* Demo 1: Multi-Currency */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center mb-6">
              <Globe className="w-6 h-6 text-sky-500" />
            </div>
            <h2 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-4">Multi-Currency Architecture</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed text-sm">
              We maintain strict isolation for every currency ledger. Toggle between USD, INR, and EUR instantly without cross-conversion polluting your actual performance metrics.
            </p>
            
            {/* Interactive Controls */}
            <div className="flex items-center gap-2 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 w-max relative">
              {(["USD", "INR", "EUR"] as const).map((curr) => (
                <button
                  key={curr}
                  onClick={() => setCurrency(curr)}
                  className={`relative px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    currency === curr 
                      ? "text-zinc-900 dark:text-white" 
                      : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300"
                  }`}
                >
                  {currency === curr && (
                    <motion.div
                      layoutId="pro-page-currency"
                      className="absolute inset-0 bg-white dark:bg-zinc-800 shadow-sm border border-zinc-200 dark:border-zinc-700 rounded-md"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <span className="relative z-10">{curr}</span>
                </button>
              ))}
            </div>
          </div>
          
          {/* Simulation Output */}
          <div className="bg-white dark:bg-[#111] border border-zinc-200 dark:border-white/10 rounded-2xl p-8 shadow-sm">
            <div className="text-sm font-medium text-zinc-500 mb-2">Total Net P/L ({currency})</div>
            <div className="text-4xl font-semibold tracking-tight text-zinc-900 dark:text-white mb-8">
              {currencyData[currency].pnl}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800">
                <div className="text-xs text-zinc-500 mb-1">Win Rate</div>
                <div className="text-lg font-medium">{currencyData[currency].winRate}</div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800">
                <div className="text-xs text-zinc-500 mb-1">Total Volume</div>
                <div className="text-lg font-medium">{currencyData[currency].volume}</div>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-zinc-200 dark:border-zinc-800" />

        {/* Demo 2: Account Segregation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div className="order-2 md:order-1">
             {/* Simulation Output */}
             <div className="bg-white dark:bg-[#111] border border-zinc-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden flex flex-col h-[350px]">
                <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex justify-between items-center">
                  <div className="text-sm font-medium">{accountData[activeAccount].name}</div>
                  <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{accountData[activeAccount].pnl}</div>
                </div>
                <div className="p-4 flex-1 overflow-y-auto">
                  <div className="text-xs font-medium text-zinc-500 mb-3 uppercase tracking-wider">Recent Trades</div>
                  <div className="space-y-2">
                    {accountData[activeAccount].trades.map((trade, i) => (
                      <motion.div 
                        key={`${activeAccount}-${i}`}
                        initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                        className="flex items-center justify-between p-3 rounded-lg border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30"
                      >
                        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{trade}</span>
                        <span className="text-xs text-emerald-600 dark:text-emerald-500 font-medium">WIN</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
             </div>
          </div>

          <div className="order-1 md:order-2">
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center mb-6">
              <Coins className="w-6 h-6 text-sky-500" />
            </div>
            <h2 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-4">Account Segregation</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed text-sm">
              Keep your F&O, Equity, and Crypto trades entirely separate. Pro unlocks up to 2 distinct trading accounts, giving you isolated analytics for each strategy.
            </p>
            
            {/* Interactive Controls */}
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => setActiveAccount("options")}
                className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                  activeAccount === "options" 
                    ? "border-sky-500 bg-sky-500/5 shadow-sm" 
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                <div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-white">Day Trading (Options)</div>
                  <div className="text-xs text-zinc-500">Account 1</div>
                </div>
                {activeAccount === "options" && <Check className="w-4 h-4 text-sky-500" />}
              </button>
              
              <button 
                onClick={() => setActiveAccount("equity")}
                className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                  activeAccount === "equity" 
                    ? "border-sky-500 bg-sky-500/5 shadow-sm" 
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                <div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-white">Swing (Equity)</div>
                  <div className="text-xs text-zinc-500">Account 2</div>
                </div>
                {activeAccount === "equity" && <Check className="w-4 h-4 text-sky-500" />}
              </button>
            </div>
          </div>
        </div>

        <hr className="border-zinc-200 dark:border-zinc-800" />

        {/* Demo 3: AI Vision OCR */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-6">
              <BrainCircuit className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <h2 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-4">AI Vision OCR Logging</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed text-sm">
              Upload a screenshot of your broker. Our GPT-4o Vision model instantly extracts the ticker, entry price, side, size, and even auto-classifies the asset class. No more manual entry.
            </p>
            
            {/* Interactive Controls */}
            <div className="flex gap-4">
               {ocrState === "idle" && (
                 <button onClick={handleOcrDemo} className="px-5 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-semibold rounded-lg flex items-center gap-2 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors">
                   <UploadCloud size={18} /> Upload Screenshot
                 </button>
               )}
               {ocrState === "uploaded" && (
                 <button onClick={handleOcrDemo} className="px-5 py-2.5 bg-purple-600 text-white text-sm font-semibold rounded-lg flex items-center gap-2 hover:bg-purple-700 transition-colors">
                   <ScanLine size={18} /> Scan with AI
                 </button>
               )}
               {ocrState === "scanning" && (
                 <button disabled className="px-5 py-2.5 bg-zinc-200 dark:bg-zinc-800 text-zinc-500 text-sm font-semibold rounded-lg flex items-center gap-2 cursor-not-allowed">
                   Scanning...
                 </button>
               )}
               {ocrState === "done" && (
                 <button onClick={handleOcrDemo} className="px-5 py-2.5 bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-sm font-semibold rounded-lg flex items-center gap-2 hover:bg-zinc-300 dark:hover:bg-zinc-700 transition-colors">
                   Reset Demo
                 </button>
               )}
            </div>
          </div>
          
          {/* Simulation Output */}
          <div className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm flex flex-col h-[300px] relative overflow-hidden">
             
             <AnimatePresence mode="wait">
               {ocrState === "idle" && (
                 <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center text-zinc-400">
                   <UploadCloud size={40} className="mb-4 opacity-50" />
                   <p className="text-sm">Waiting for screenshot...</p>
                 </motion.div>
               )}

               {ocrState === "uploaded" && (
                 <motion.div key="uploaded" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 rounded-xl bg-white dark:bg-[#111] border border-zinc-200 dark:border-white/10 flex items-center justify-center p-4">
                    <div className="w-full h-full border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg flex items-center justify-center bg-zinc-50 dark:bg-zinc-900/50">
                       <span className="font-mono text-xs text-zinc-400">screenshot_broker_1.png</span>
                    </div>
                 </motion.div>
               )}

               {ocrState === "scanning" && (
                 <motion.div key="scanning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 rounded-xl bg-white dark:bg-[#111] border border-purple-500/50 flex flex-col items-center justify-center relative overflow-hidden">
                    <div className="font-mono text-xs text-purple-600 dark:text-purple-400 mb-4 z-10 flex items-center gap-2">
                      <BrainCircuit size={14} className="animate-pulse" /> Extracting Data...
                    </div>
                    {/* Laser Scanner Line */}
                    <motion.div 
                      animate={{ top: ["0%", "100%", "0%"] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                      className="absolute left-0 right-0 h-0.5 bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,1)] z-20"
                    />
                 </motion.div>
               )}

               {ocrState === "done" && (
                 <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 rounded-xl bg-white dark:bg-[#111] border border-zinc-200 dark:border-white/10 p-5 flex flex-col justify-center">
                    <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-4 flex items-center gap-2">
                      <Check size={14} /> Extraction Complete
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-2">
                        <span className="text-sm text-zinc-500">Symbol</span>
                        <span className="text-sm font-semibold text-zinc-900 dark:text-white">NIFTY 21400 CE</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-2">
                        <span className="text-sm text-zinc-500">Side / Size</span>
                        <span className="text-sm font-semibold text-zinc-900 dark:text-white">BUY / 500</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-zinc-500">Asset Class</span>
                        <span className="text-sm font-semibold text-zinc-900 dark:text-white">Options (F&O)</span>
                      </div>
                    </div>
                 </motion.div>
               )}
             </AnimatePresence>

          </div>
        </div>

      </section>

      {/* Final CTA */}
      <section className="py-24 text-center px-6">
        <h2 className="text-3xl md:text-4xl font-semibold mb-6 text-zinc-900 dark:text-white tracking-tight">Stop manually logging trades.</h2>
        <Link href="/pricing" className="inline-flex items-center justify-center px-8 py-3.5 text-sm font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-sm">
          View Pricing Plans
        </Link>
      </section>
    </div>
  );
}
