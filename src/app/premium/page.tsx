"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Network, ShieldCheck, ChevronRight, Check, MessageSquare, Plus, RefreshCw, Lock, Link as LinkIcon, Server } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function PremiumShowcase() {
  
  // Demo 1: Unlimited Accounts State
  const [accounts, setAccounts] = useState(["Apex Funded 1", "Personal Crypto"]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAccName, setNewAccName] = useState("");

  const handleAddAccount = () => {
    if (newAccName.trim()) {
      setAccounts([...accounts, newAccName]);
      setNewAccName("");
      setShowAddModal(false);
    }
  };

  // Demo 2: Broker Sync State
  const [brokerState, setBrokerState] = useState<"disconnected" | "connecting" | "connected">("disconnected");
  
  const handleConnectBroker = () => {
    setBrokerState("connecting");
    setTimeout(() => setBrokerState("connected"), 1500);
  };

  // Demo 3: AI Chat State
  const [chatMessages, setChatMessages] = useState([
    { role: "ai", text: "I noticed you tend to size up after 2 consecutive losses. In the past 90 days, revenge trading has cost you $4,120." }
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
        setChatMessages(prev => [...prev, { role: "ai", text: "Terminal locked via API. Step away from the screens. We'll alert you when the cooldown is over." }]);
      }, 1000);
    } else {
      setChatMessages(prev => [...prev, { role: "user", text: "Show me the pattern data." }]);
      setTimeout(() => {
        setChatMessages(prev => [...prev, { role: "ai", text: "Generating risk profile report... Your average hold time drops by 60% during these periods." }]);
      }, 1000);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#0a0a0a] text-zinc-900 dark:text-zinc-100 font-sans selection:bg-emerald-500/30 overflow-x-hidden">
      
      {/* Navbar Minimal */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-md border-b border-black/5 dark:border-white/5">
        <Link href="/"><Logo /></Link>
        <div className="flex items-center gap-6">
          <ThemeToggle />
          <Link href="/pricing" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors">Pricing</Link>
          <Link href="/pricing/checkout?plan=premium&currency=USD&cycle=yearly" className="px-4 py-2 text-sm font-semibold bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors shadow-sm">
            Get Premium
          </Link>
        </div>
      </nav>

      {/* Hero (Professional, Clean) */}
      <section className="pt-40 pb-20 px-6 max-w-4xl mx-auto text-center">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h1 className="text-4xl md:text-6xl font-semibold tracking-tight text-zinc-900 dark:text-white mb-6">
            For the top 1%.<br />
            <span className="text-zinc-500">Absolute edge.</span>
          </h1>
          <p className="text-lg md:text-xl text-zinc-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            Unlimited accounts. Priority broker integrations. Custom AI behavioral training. Built for funded traders, prop firms, and private trading desks.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/pricing/checkout?plan=premium&currency=USD&cycle=yearly" className="w-full sm:w-auto px-6 py-3 text-sm font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors shadow-sm flex items-center justify-center gap-2">
              Join Premium <ChevronRight size={16} />
            </Link>
            <Link href="#interactive-demos" className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors flex items-center justify-center">
              Try the interactive demos
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Interactive Demos Section */}
      <section id="interactive-demos" className="px-6 py-20 max-w-5xl mx-auto space-y-32">
        
        {/* Demo 1: Unlimited Accounts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6">
              <Server className="w-6 h-6 text-emerald-600 dark:text-emerald-500" />
            </div>
            <h2 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-4">Unlimited Accounts</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed text-sm">
              Trading for multiple prop firms? Managing different investor capitals? Premium removes all caps. Create infinite accounts across all asset classes and manage them from a single command center.
            </p>
            
            <button 
              onClick={() => setShowAddModal(true)}
              className="px-5 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-semibold rounded-lg flex items-center gap-2 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
            >
              <Plus size={18} /> Add New Account
            </button>
          </div>
          
          {/* Simulation Output */}
          <div className="bg-white dark:bg-[#111] border border-zinc-200 dark:border-white/10 rounded-2xl p-6 shadow-sm relative min-h-[300px]">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-zinc-100 dark:border-zinc-800">
              <span className="font-semibold text-sm text-zinc-900 dark:text-white">Active Accounts</span>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded">Limitless</span>
            </div>
            
            <div className="space-y-2">
              <AnimatePresence>
                {accounts.map((acc, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between p-3 rounded-lg border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30"
                  >
                    <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{acc}</span>
                    <Check size={16} className="text-emerald-500" />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Mock Modal */}
            <AnimatePresence>
              {showAddModal && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute inset-4 bg-white dark:bg-[#111] border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-xl p-5 flex flex-col z-10"
                >
                  <h4 className="text-sm font-semibold mb-4 text-zinc-900 dark:text-white">Create New Account</h4>
                  <input 
                    type="text" 
                    value={newAccName}
                    onChange={(e) => setNewAccName(e.target.value)}
                    placeholder="e.g. Topstep 50k"
                    className="w-full p-2.5 mb-4 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  <div className="mt-auto flex gap-2">
                    <button onClick={() => setShowAddModal(false)} className="flex-1 py-2 text-sm font-medium border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-zinc-600 dark:text-zinc-400">Cancel</button>
                    <button onClick={handleAddAccount} className="flex-1 py-2 text-sm font-medium bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors">Create</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <hr className="border-zinc-200 dark:border-zinc-800" />

        {/* Demo 2: Priority Broker Sync */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div className="order-2 md:order-1">
             {/* Simulation Output */}
             <div className="bg-white dark:bg-[#111] border border-zinc-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden flex flex-col h-[320px]">
                <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex justify-between items-center">
                  <div className="text-sm font-medium">Broker Connections</div>
                  <div className="text-xs font-semibold text-zinc-500 flex items-center gap-2">
                    {brokerState === "connected" && <><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live Sync Active</>}
                    {brokerState === "disconnected" && "Offline"}
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col items-center justify-center relative">
                  
                  {brokerState === "disconnected" && (
                    <div className="text-center text-zinc-400">
                      <LinkIcon size={32} className="mx-auto mb-3 opacity-50" />
                      <p className="text-sm">No broker connected.</p>
                    </div>
                  )}

                  {brokerState === "connecting" && (
                    <div className="text-center text-zinc-400">
                      <RefreshCw size={32} className="mx-auto mb-3 animate-spin opacity-50 text-emerald-500" />
                      <p className="text-sm">Establishing secure API link...</p>
                    </div>
                  )}

                  {brokerState === "connected" && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full h-full flex flex-col">
                       <div className="flex items-center gap-3 mb-6 p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                         <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                           <Check size={16} className="text-emerald-600 dark:text-emerald-400" />
                         </div>
                         <div>
                           <div className="text-sm font-semibold text-zinc-900 dark:text-white">Zerodha API</div>
                           <div className="text-xs text-zinc-500">Connected to 1 account</div>
                         </div>
                       </div>
                       
                       <div className="flex-1 space-y-3 overflow-hidden relative">
                         {/* Faked live incoming trades */}
                         <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex justify-between items-center p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-100 dark:border-zinc-800">
                           <span className="text-sm font-mono text-zinc-600 dark:text-zinc-300">BUY 100 RELIANCE</span>
                           <span className="text-xs text-zinc-400">Just now</span>
                         </motion.div>
                         <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="flex justify-between items-center p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-100 dark:border-zinc-800">
                           <span className="text-sm font-mono text-zinc-600 dark:text-zinc-300">SELL 50 TCS</span>
                           <span className="text-xs text-zinc-400">12s ago</span>
                         </motion.div>
                       </div>
                    </motion.div>
                  )}

                </div>
             </div>
          </div>

          <div className="order-1 md:order-2">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6">
              <Network className="w-6 h-6 text-emerald-600 dark:text-emerald-500" />
            </div>
            <h2 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-4">Priority Broker Sync</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed text-sm">
              Skip the manual entry. Premium users get priority access to our direct broker API integrations, pulling your trades into the journal the exact millisecond they execute.
            </p>
            
            <div className="flex gap-4">
               <button 
                 onClick={handleConnectBroker}
                 disabled={brokerState !== "disconnected"}
                 className="px-5 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-semibold rounded-lg flex items-center gap-2 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
               >
                 <LinkIcon size={18} /> {brokerState === "connected" ? "Connected" : "Connect Zerodha"}
               </button>
               {brokerState === "connected" && (
                 <button onClick={() => setBrokerState("disconnected")} className="px-5 py-2.5 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-sm font-semibold rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors">
                   Disconnect
                 </button>
               )}
            </div>
          </div>
        </div>

        <hr className="border-zinc-200 dark:border-zinc-800" />

        {/* Demo 3: Custom AI Training */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-6">
              <ShieldCheck className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <h2 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-4">Custom AI Behavioral Training</h2>
            <p className="text-zinc-500 mb-8 leading-relaxed text-sm">
              The AI doesn't just read your trades; it learns your specific psychological triggers. Premium gives you a dedicated instance of our behavioral model trained strictly on your journal history. It acts as your personalized trading psychologist.
            </p>
            
            {/* Interactive Controls */}
            <div className="flex flex-col gap-3">
              <button onClick={() => handleUserAction("pattern")} className="text-left p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-purple-500/50 hover:bg-purple-500/5 transition-all flex items-center justify-between text-sm font-medium text-zinc-700 dark:text-zinc-300">
                "Show me the pattern data." <ChevronRight size={16} />
              </button>
              <button onClick={() => handleUserAction("lock")} className="text-left p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-red-500/50 hover:bg-red-500/5 transition-all flex items-center justify-between text-sm font-medium text-zinc-700 dark:text-zinc-300">
                <span className="flex items-center gap-2"><Lock size={16} className="text-red-500" /> "Lock my terminal for 2 hours."</span> <ChevronRight size={16} />
              </button>
            </div>
          </div>
          
          {/* Simulation Output */}
          <div className="bg-white dark:bg-[#111] border border-zinc-200 dark:border-white/10 rounded-2xl shadow-sm flex flex-col h-[350px]">
             <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex items-center gap-3">
               <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                 <MessageSquare size={14} className="text-emerald-600 dark:text-emerald-400" />
               </div>
               <div>
                 <div className="text-sm font-semibold text-zinc-900 dark:text-white">AI Psychologist</div>
                 <div className="text-xs text-emerald-600 dark:text-emerald-500 font-medium">Online</div>
               </div>
             </div>
             
             <div ref={chatScrollRef} className="flex-1 p-4 overflow-y-auto flex flex-col gap-4">
               <AnimatePresence>
                 {chatMessages.map((msg, i) => (
                   <motion.div 
                     key={i}
                     initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                     className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                   >
                     <div className={`max-w-[85%] p-3 rounded-xl text-sm leading-relaxed ${
                       msg.role === "user" 
                         ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-br-sm" 
                         : "bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 rounded-bl-sm"
                     }`}>
                       {msg.text}
                     </div>
                   </motion.div>
                 ))}
               </AnimatePresence>
             </div>
          </div>
        </div>

      </section>

      {/* Final CTA */}
      <section className="py-24 text-center px-6">
        <h2 className="text-3xl md:text-4xl font-semibold mb-6 text-zinc-900 dark:text-white tracking-tight">Dominate the markets.</h2>
        <Link href="/pricing" className="inline-flex items-center justify-center px-8 py-3.5 text-sm font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-sm">
          View Pricing Plans
        </Link>
      </section>
    </div>
  );
}
