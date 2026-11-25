"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Check, Wallet, Building2, Binary, Coins, ShieldCheck } from "lucide-react";
import { LegalDrawer } from "@/components/legal-drawer";

export default function ProfileStep2() {
  const [selected, setSelected] = useState<string[]>(["personal"]);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<"terms" | "refund">("terms");

  const options = [
    { 
      id: "personal", 
      title: "Personal Capital", 
      desc: "Self-funded retail brokerages (Zerodha, Angel, Interactive Brokers, Groww)",
      icon: Wallet
    },
    { 
      id: "prop", 
      title: "Prop Firm Challenges", 
      desc: "Funded evaluations and simulated capital accounts (FTMO, Apex, TopStep)",
      icon: Building2
    },
    { 
      id: "derivatives", 
      title: "Futures, Options & Binary", 
      desc: "Index options (Nifty/BankNifty), futures contracts, and binary setups",
      icon: Binary
    },
    { 
      id: "crypto_fx", 
      title: "Crypto & Forex", 
      desc: "Digital perps (Binance, Bybit) and major international FX currency pairs",
      icon: Coins
    },
  ];

  const toggleOption = (id: string) => {
    setSelected((prev) => 
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleOpenLegal = (tab: "terms" | "refund") => {
    setLegalTab(tab);
    setLegalOpen(true);
  };

  const canContinue = selected.length > 0 && agreeTerms;

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-6 font-sans">
      {/* In-Place Slide-Out Legal Panel */}
      <LegalDrawer
        isOpen={legalOpen}
        onClose={() => setLegalOpen(false)}
        initialTab={legalTab}
        onAccept={() => setAgreeTerms(true)}
      />

      {/* Top Navigation & Step Indicator */}
      <div className="w-full max-w-xl flex items-center justify-between mb-8">
        <Link 
          href="/onboarding/profile/1" 
          className="p-2 -ml-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono font-medium text-muted-foreground uppercase tracking-wider">Step 2 of 2</span>
          <div className="w-24 h-1.5 bg-secondary rounded-full overflow-hidden">
            <div className="w-full h-full bg-emerald-500 rounded-full" />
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
          What do you use to <span className="text-emerald-500">trade?</span>
        </h1>
        <p className="text-sm md:text-base text-muted-foreground mb-8 text-center max-w-md">
          Select all that apply. You can configure dedicated profiles for each in your workspace.
        </p>

        <div className="w-full flex flex-col gap-3 mb-6">
          {options.map((option) => {
            const isSelected = selected.includes(option.id);
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                onClick={() => toggleOption(option.id)}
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
                    <Icon size={18} />
                  </div>
                  <div>
                    <div className="font-bold text-foreground text-base">{option.title}</div>
                    <div className="text-muted-foreground text-xs leading-relaxed">{option.desc}</div>
                  </div>
                </div>

                <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ml-3 ${
                  isSelected 
                    ? "bg-emerald-500 border-emerald-500 text-white" 
                    : "border-border bg-transparent"
                }`}>
                  {isSelected && <Check size={14} className="stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Seamless Terms and Conditions Checkbox */}
        <div className="w-full p-4 mb-6 rounded-2xl border border-border bg-card text-left">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-border text-emerald-600 focus:ring-emerald-500 accent-emerald-500 cursor-pointer"
            />
            <div className="text-xs text-muted-foreground leading-relaxed">
              <span>I confirm that I agree to Tradinglekha&apos;s </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  handleOpenLegal("terms");
                }}
                className="text-foreground font-semibold underline underline-offset-2 hover:text-emerald-500 transition-colors cursor-pointer"
              >
                Terms of Service
              </button>
              <span> and </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  handleOpenLegal("refund");
                }}
                className="text-foreground font-semibold underline underline-offset-2 hover:text-emerald-500 transition-colors cursor-pointer"
              >
                Cancellation &amp; 7-Day Refund Policy
              </button>
              <span> (includes 24-hr review SLA and 1-click cancellation).</span>
            </div>
          </label>
        </div>

        {/* Continue to Persona setup */}
        <Link href="/onboarding/persona" className="w-full sm:w-auto" passHref>
          <button 
            disabled={!canContinue}
            className={`w-full sm:w-[280px] py-3.5 px-8 rounded-full font-bold text-base transition-all ${
              canContinue 
                ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm cursor-pointer active:scale-95" 
                : "bg-muted text-muted-foreground cursor-not-allowed opacity-50"
            }`}
          >
            Complete Setup
          </button>
        </Link>
      </motion.div>
    </div>
  );
}
