"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, X, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { PlanCheckoutModal } from "@/components/plan-checkout-modal";

interface ComparisonRow {
  feature: string;
  subfeature?: string;
  traderSync: string | React.ReactNode;
  edgewonk: string | React.ReactNode;
  tradeZella: string | React.ReactNode;
  trademetria: string | React.ReactNode;
  tradinglekha: string;
  badge?: string;
}

const COMPARISON_DATA: ComparisonRow[] = [
  {
    feature: "Free Indian Broker sync, no limit",
    subfeature: "Zerodha, Dhan, AngelOne, Fyers, Upstox",
    traderSync: <X className="w-4 h-4 text-muted-foreground/60 mx-auto" />,
    edgewonk: <X className="w-4 h-4 text-muted-foreground/60 mx-auto" />,
    tradeZella: <X className="w-4 h-4 text-muted-foreground/60 mx-auto" />,
    trademetria: "30 orders a month",
    tradinglekha: "Yes, Unlimited",
  },
  {
    feature: "Free plan, forever",
    subfeature: "Full daily journaling with 90-day retention",
    traderSync: <X className="w-4 h-4 text-muted-foreground/60 mx-auto" />,
    edgewonk: <X className="w-4 h-4 text-muted-foreground/60 mx-auto" />,
    tradeZella: <X className="w-4 h-4 text-muted-foreground/60 mx-auto" />,
    trademetria: "Limited",
    tradinglekha: "Yes, Forever",
  },
  {
    feature: "Base price",
    subfeature: "Transparent pricing without hidden lock-ins",
    traderSync: "$29.95/mo",
    edgewonk: "$197/16mo",
    tradeZella: "$35/mo",
    trademetria: "Free / $19.95/mo",
    tradinglekha: "Free / ₹199/mo",
  },
  {
    feature: "AI Coach & Execution Audits",
    subfeature: "Reviews your full psychological journey",
    traderSync: "Yes",
    edgewonk: "–",
    tradeZella: "Yes",
    trademetria: "Pro plan",
    tradinglekha: "Reads your whole journal",
    badge: "Coach",
  },
  {
    feature: "AI cites your real trade records",
    subfeature: "Direct evidence links to timestamps & tickets",
    traderSync: "Partly",
    edgewonk: "–",
    tradeZella: "Yes",
    trademetria: "–",
    tradinglekha: "Key claims linked",
    badge: "Audit",
  },
  {
    feature: "Prop desk consistency & payout rules",
    subfeature: "Apex, Topstep, FundedNext drawdown buffer",
    traderSync: "Limited",
    edgewonk: "–",
    tradeZella: "Consistency",
    trademetria: "–",
    tradinglekha: "Each firm's own rules",
  },
  {
    feature: "Multi-Account Isolation",
    subfeature: "Independent Indian F&O, Forex & Prop slots",
    traderSync: "–",
    edgewonk: "–",
    tradeZella: "–",
    trademetria: "–",
    tradinglekha: "2 to 3 Isolated Profiles",
    badge: "Profiles",
  },
  {
    feature: "Indian CA Tax & STT Reports",
    subfeature: "Automated turnover & STT breakdown for ITR-3",
    traderSync: "–",
    edgewonk: "–",
    tradeZella: "–",
    trademetria: "–",
    tradinglekha: "Clean CSV + CA Tax PDF",
  },
  {
    feature: "AI Vision Screenshot Scanner",
    subfeature: "Parses broker P&L screenshots instantly",
    traderSync: "–",
    edgewonk: "–",
    tradeZella: "–",
    trademetria: "–",
    tradinglekha: "150 - 1,000 / mo",
  },
  {
    feature: "Behavioral Leak Waterfall",
    subfeature: "Quantifies exact rupee cost of FOMO & Revenge",
    traderSync: "Partly",
    edgewonk: "–",
    tradeZella: "Yes",
    trademetria: "–",
    tradinglekha: "Automated Leak Radar",
    badge: "Habits",
  },
  {
    feature: "Interactive P&L Calendar",
    subfeature: "Daily win rate, trade volume, and returns",
    traderSync: "Yes",
    edgewonk: "Yes",
    tradeZella: "Yes",
    trademetria: "Yes",
    tradinglekha: "Yes, Interactive",
  },
  {
    feature: "Trade Replay & Backtesting",
    subfeature: "Bar-by-bar historical market playback",
    traderSync: "–",
    edgewonk: "–",
    tradeZella: "Yes",
    trademetria: "–",
    tradinglekha: "Yes (Premium)",
  },
];

export function PricingComparison() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"basic" | "pro" | "premium">("pro");

  const visibleRows = isExpanded ? COMPARISON_DATA : COMPARISON_DATA.slice(0, 7);

  const handleOpenPlan = (plan: "basic" | "pro" | "premium") => {
    setSelectedPlan(plan);
    setIsModalOpen(true);
  };

  return (
    <section id="matrix" className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-16 sm:py-24 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* ========================================================================= */}
        {/* LEFT COLUMN: TITLE, SUBTITLE & CTA BUTTON (Matching reference image)      */}
        {/* ========================================================================= */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-28">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground leading-[1.12]">
            Every other journal <br className="hidden sm:inline" />
            sees a losing trade. <br />
            <span className="text-emerald-500">Tradinglekha sees why you took it.</span>
          </h2>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Every price below was read off that company&apos;s own pricing page, not off a review site. The journal itself is free here, and stays free.
          </p>

          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-foreground text-background text-xs sm:text-sm font-bold shadow-md hover:bg-foreground/90 transition-all cursor-pointer group active:scale-95"
            >
              <span>Open the journal</span>
              <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: COMPARISON TABLE WITH ELEVATED TRADINGLEKHA COLUMN */}
        {/* ========================================================================= */}
        <div className="lg:col-span-8 overflow-x-auto no-scrollbar -mx-4 sm:mx-0 px-4 sm:px-0">
          <div className="min-w-[720px] relative">
            <table className="w-full text-left border-collapse table-fixed">
              <thead>
                <tr className="border-b border-border/80">
                  <th className="w-[30%] pb-4 pl-3 font-semibold text-sm text-muted-foreground">Feature</th>
                  <th className="w-[14%] pb-4 text-center font-semibold text-sm text-muted-foreground">TraderSync</th>
                  <th className="w-[14%] pb-4 text-center font-semibold text-sm text-muted-foreground">Edgewonk</th>
                  <th className="w-[14%] pb-4 text-center font-semibold text-sm text-muted-foreground">TradeZella</th>
                  <th className="w-[14%] pb-4 text-center font-semibold text-sm text-muted-foreground">Trademetria</th>
                  <th className="w-[24%] p-0">
                    <div className="rounded-t-2xl bg-blue-600 dark:bg-blue-600 text-white p-3.5 sm:p-4 text-center shadow-lg border-t border-x border-blue-400/40">
                      <div className="text-base sm:text-lg font-black tracking-tight text-white">
                        Tradinglekha
                      </div>
                      <span className="inline-block mt-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-200">
                        Live Platform
                      </span>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {visibleRows.map((row, idx) => (
                  <tr key={idx} className="group hover:bg-secondary/40 transition-colors">
                    {/* Feature Name */}
                    <td className="py-4 pl-3 pr-3 align-middle">
                      <div className="font-bold text-sm sm:text-base text-foreground leading-snug">
                        {row.feature}
                      </div>
                      {row.subfeature && (
                        <div className="text-xs text-muted-foreground mt-1 font-normal leading-tight">
                          {row.subfeature}
                        </div>
                      )}
                    </td>

                    {/* Competitor Columns */}
                    <td className="py-4 px-2 text-center text-muted-foreground font-semibold text-xs sm:text-sm align-middle">
                      {row.traderSync}
                    </td>
                    <td className="py-4 px-2 text-center text-muted-foreground font-semibold text-xs sm:text-sm align-middle">
                      {row.edgewonk}
                    </td>
                    <td className="py-4 px-2 text-center text-muted-foreground font-semibold text-xs sm:text-sm align-middle">
                      {row.tradeZella}
                    </td>
                    <td className="py-4 px-2 text-center text-muted-foreground font-semibold text-xs sm:text-sm align-middle">
                      {row.trademetria}
                    </td>

                    {/* Aligned Native Tradinglekha Column Cell */}
                    <td className="p-0 bg-blue-600 dark:bg-blue-600 border-x border-blue-400/30 align-middle">
                      <div className="px-3 py-3.5 flex flex-col items-center justify-center text-center">
                        <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold text-white leading-tight">
                          <Check size={15} className="stroke-[3] text-white shrink-0" />
                          <span>{row.tradinglekha}</span>
                        </div>
                        {row.badge && (
                          <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/20 text-white border border-white/30">
                            {row.badge}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={5} className="py-3" />
                  <td className="p-0">
                    <div className="rounded-b-2xl bg-blue-600 dark:bg-blue-600 p-3.5 text-center shadow-xl border-b border-x border-blue-400/40">
                      <button
                        type="button"
                        onClick={() => handleOpenPlan("pro")}
                        className="w-full py-2.5 px-3 rounded-xl bg-white hover:bg-blue-50 text-blue-700 font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer"
                      >
                        Start for free
                      </button>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Bottom Controls: Expand rows toggle & Disclaimers */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 mt-3 border-t border-border/80">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-xs sm:text-sm font-bold text-foreground transition-colors cursor-pointer w-fit shadow-xs"
            >
              <span>{isExpanded ? "Show less" : `Show all ${COMPARISON_DATA.length} comparison rows`}</span>
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            <p className="text-xs text-muted-foreground/80 leading-relaxed max-w-lg">
              Pricing and features checked against each company&apos;s own site, 2026. &quot;–&quot; means we could not find it on their site or they lack it. A Tradinglekha cell indicates free access or plan inclusion. Spot something out of date? Tell us and we will fix it.
            </p>
          </div>
        </div>
      </div>

      <PlanCheckoutModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialPlan={selectedPlan}
      />
    </section>
  );
}