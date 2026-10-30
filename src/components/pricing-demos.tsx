"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, ShieldCheck, Lock, LayoutDashboard, Check } from "lucide-react";

export function PricingDemos() {
  // Demo 1: Multi-Currency
  const [currency, setCurrency] = useState<"USD" | "INR" | "EUR">("USD");
  const currencyData = {
    USD: { pnl: "+4,250.00", volume: "$124k" },
    INR: { pnl: "+3,54,000.00", volume: "₹1.03Cr" },
    EUR: { pnl: "+3,890.00", volume: "€113k" },
  };

  // Demo 2: Account Segregation State
  const [activeAccount, setActiveAccount] = useState<"options" | "equity">("options");
  const accountData = {
    options: { name: "Day Trading (Options)", pnl: "+₹12,400" },
    equity: { name: "Swing (Equity)", pnl: "+₹45,000" }
  };

  // Demo 3: AI Chat State
  const [chatMessages, setChatMessages] = useState([
    { role: "ai", text: "I noticed you tend to size up after 2 consecutive losses. Revenge trading has cost you $4,120." }
  ]);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  const handleUserAction = (action: string) => {
    if (action === "lock") {
      setChatMessages(prev => [...prev, { role: "user", text: "Lock my terminal for 2 hours." }]);
      setTimeout(() => {
        setChatMessages(prev => [...prev, { role: "ai", text: "Terminal locked via API. Step away from the screens." }]);
      }, 1000);
    } else {
      setChatMessages(prev => [...prev, { role: "user", text: "Show me the pattern data." }]);
      setTimeout(() => {
        setChatMessages(prev => [...prev, { role: "ai", text: "Generating risk profile report... Average hold time drops by 60%." }]);
      }, 1000);
    }
  };

  return (
    <section className="w-full max-w-[1200px] mx-auto px-6 py-20 border-t border-border/50">
      <div className="text-center mb-16">
        <h2 className="text-3xl font-bold text-foreground mb-4">Experience the Edge</h2>
        <p className="text-muted-foreground max-w-2xl mx-auto">Interact with our features below. See exactly why top traders upgrade to Pro and Premium.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Pro Demo: Multi-Currency */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-4">
            <Globe className="w-5 h-5 text-emerald-500" />
            <h3 className="font-semibold text-foreground">Multi-Currency</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-6">Pro isolates your ledgers.</p>
          
          <div className="mt-auto bg-muted/30 rounded-xl p-4 border border-border relative overflow-hidden">
             <div className="flex items-center gap-1 mb-4 bg-background p-1 rounded-md border border-border w-max relative">
               {(["USD", "INR", "EUR"] as const).map((curr) => (
                 <button
                   key={curr}
                   onClick={() => setCurrency(curr)}
                   className={`relative px-3 py-1 rounded text-xs font-semibold transition-colors ${currency === curr ? 'text-white' : 'text-muted-foreground hover:text-foreground'}`}
                 >
                   {currency === curr && (
                     <motion.div
                       layoutId="pricing-demo-currency"
                       className="absolute inset-0 bg-emerald-500 rounded"
                       transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                     />
                   )}
                   <span className="relative z-10">{curr}</span>
                 </button>
               ))}
             </div>
             <div className="text-xs text-muted-foreground mb-1">Net P/L ({currency})</div>
             <div className="text-2xl font-bold text-foreground">{currencyData[currency].pnl}</div>
          </div>
        </div>

        {/* Pro Demo: Segregation */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-4">
            <LayoutDashboard className="w-5 h-5 text-emerald-500" />
            <h3 className="font-semibold text-foreground">Account Segregation</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-6">Pro unlocks multiple distinct accounts.</p>
          
          <div className="mt-auto flex flex-col gap-2">
            <button onClick={() => setActiveAccount("options")} className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${activeAccount === "options" ? "border-emerald-500 bg-emerald-500/5" : "border-border hover:border-muted-foreground/30"}`}>
               <span className="text-sm font-semibold">{accountData.options.name}</span>
               {activeAccount === "options" && <Check className="w-4 h-4 text-emerald-500" />}
            </button>
            <button onClick={() => setActiveAccount("equity")} className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${activeAccount === "equity" ? "border-emerald-500 bg-emerald-500/5" : "border-border hover:border-muted-foreground/30"}`}>
               <span className="text-sm font-semibold">{accountData.equity.name}</span>
               {activeAccount === "equity" && <Check className="w-4 h-4 text-emerald-500" />}
            </button>
            <div className="mt-2 text-center text-xs font-bold text-emerald-500 bg-emerald-500/10 py-1.5 rounded-lg border border-emerald-500/20">
               Live PnL: {accountData[activeAccount].pnl}
            </div>
          </div>
        </div>

        {/* Premium Demo: AI Coach */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 mb-4">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h3 className="font-semibold text-foreground">AI Behavioral Coach</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-6">Premium AI actively manages your risk.</p>
          
          <div className="mt-auto bg-muted/20 border border-border rounded-xl shadow-inner flex flex-col h-[200px]">
             <div className="flex-1 p-3 overflow-y-auto flex flex-col gap-2" ref={chatScrollRef}>
               <AnimatePresence>
                 {chatMessages.map((msg, i) => (
                   <motion.div key={i} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                     <div className={`max-w-[90%] p-2 rounded-lg text-xs leading-relaxed ${msg.role === "user" ? "bg-emerald-600 text-white rounded-br-none" : "bg-background border border-border text-foreground rounded-bl-none"}`}>
                       {msg.text}
                     </div>
                   </motion.div>
                 ))}
               </AnimatePresence>
             </div>
             <div className="p-2 border-t border-border grid grid-cols-2 gap-2 bg-background rounded-b-xl">
               <button onClick={() => handleUserAction("pattern")} className="py-1.5 text-[10px] font-semibold border border-border rounded hover:bg-muted transition-colors">Show Patterns</button>
               <button onClick={() => handleUserAction("lock")} className="py-1.5 text-[10px] font-semibold border border-red-500/30 text-red-500 bg-red-500/5 rounded hover:bg-red-500/10 transition-colors flex items-center justify-center gap-1"><Lock size={10} /> Lock Terminal</button>
             </div>
          </div>
        </div>

      </div>
    </section>
  );
}
