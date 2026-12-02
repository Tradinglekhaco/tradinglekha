"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Minus, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";

type CellVal = string | boolean;

interface QuickCompareRow {
  feature: string;
  essential: CellVal;
  proMonthly: CellVal;
  proYearly: CellVal;
  premium: CellVal;
}

const QUICK_COMPARE_ROWS: QuickCompareRow[] = [
  { feature: "Trading profiles", essential: "1", proMonthly: "2", proYearly: "2", premium: "3" },
  { feature: "Trade history", essential: "90 days", proMonthly: "2 years", proYearly: "2 years", premium: "Lifetime" },
  { feature: "Screenshots per month", essential: "10", proMonthly: "100", proYearly: "100", premium: "Unlimited*" },
  { feature: "Dashboard, trade log and calendar", essential: true, proMonthly: true, proYearly: true, premium: true },
  { feature: "Leaderboard and achievements", essential: true, proMonthly: true, proYearly: true, premium: true },
  { feature: "Advanced analytics", essential: false, proMonthly: true, proYearly: true, premium: true },
  { feature: "Discipline Board", essential: false, proMonthly: true, proYearly: true, premium: true },
  { feature: "Risk Calculator", essential: false, proMonthly: true, proYearly: true, premium: true },
  { feature: "Psychology Tracker", essential: false, proMonthly: true, proYearly: true, premium: true },
  { feature: "Playbook setups", essential: "1", proMonthly: "10", proYearly: "10", premium: "Unlimited*" },
  { feature: "Trade Replay", essential: false, proMonthly: false, proYearly: false, premium: true },
  { feature: "Coach platform", essential: false, proMonthly: false, proYearly: false, premium: true },
  { feature: "P&L card", essential: false, proMonthly: false, proYearly: false, premium: true },
  { feature: "Support", essential: "Email", proMonthly: "Email", proYearly: "Email", premium: "Priority" },
];

function renderCell(val: CellVal) {
  if (val === true) {
    return <Check className="w-4 h-4 text-emerald-500 mx-auto" strokeWidth={2.5} />;
  }
  if (val === false) {
    return <Minus className="w-4 h-4 text-muted-foreground/50 mx-auto" />;
  }
  return <span className="text-xs font-semibold text-foreground">{val}</span>;
}

export function ComparisonSection() {
  const [isExpanded, setIsExpanded] = useState(false);
  const initialRows = QUICK_COMPARE_ROWS.slice(0, 7);
  const extraRows = QUICK_COMPARE_ROWS.slice(7);

  return (
    <section id="matrix" className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-16 sm:py-24 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* LEFT COLUMN: Original sticky headline, subtitle & CTA */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-28">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground leading-[1.12]">
            Every other journal <br className="hidden sm:inline" />
            sees a losing trade. <br />
            <span className="text-emerald-500">Tradinglekha sees why you took it.</span>
          </h2>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            The main differences at a glance. Need every detail? Open the{" "}
            <Link href="/pricing#full-feature-list" className="font-semibold text-emerald-500 hover:underline">
              full feature list
            </Link>
            .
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

        {/* RIGHT COLUMN: Original Table Design with Quick Compare Content */}
        <div className="lg:col-span-8 overflow-x-auto no-scrollbar -mx-4 sm:mx-0 px-4 sm:px-0">
          <div className="min-w-[680px] relative">
            <table className="w-full text-left border-collapse table-fixed">
              <thead>
                <tr>
                  <th className="py-4 px-4 text-xs font-bold text-muted-foreground uppercase tracking-wider w-[36%]">
                    Feature
                  </th>
                  <th className="py-4 px-2 text-center text-xs font-bold text-foreground w-[15%]">
                    Essential
                    <span className="block text-[10px] font-normal text-muted-foreground">Free</span>
                  </th>
                  <th className="py-4 px-2 text-center text-xs font-bold text-foreground w-[16%]">
                    Pro Monthly
                    <span className="block text-[10px] font-normal text-muted-foreground">₹299/mo</span>
                  </th>
                  <th className="py-4 px-2 text-center text-xs font-bold text-foreground w-[16%]">
                    Pro Yearly
                    <span className="block text-[10px] font-normal text-muted-foreground">₹2,499/yr</span>
                  </th>
                  <th className="py-4 px-3 text-center text-xs font-bold text-emerald-500 w-[17%] bg-emerald-500/10 rounded-t-2xl border-t border-x border-emerald-500/20">
                    Premium
                    <span className="block text-[10px] font-normal text-emerald-600 dark:text-emerald-400">Coming Soon</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {initialRows.map((row, idx) => (
                  <tr
                    key={row.feature}
                    className={`border-t border-border/60 ${idx % 2 === 0 ? "bg-card/40" : "bg-transparent"}`}
                  >
                    <td className="py-3.5 px-4 text-xs sm:text-sm font-medium text-foreground">
                      {row.feature}
                    </td>
                    <td className="py-3.5 px-2 text-center">{renderCell(row.essential)}</td>
                    <td className="py-3.5 px-2 text-center">{renderCell(row.proMonthly)}</td>
                    <td className="py-3.5 px-2 text-center">{renderCell(row.proYearly)}</td>
                    <td className="py-3.5 px-3 text-center bg-emerald-500/5 border-x border-emerald-500/20">
                      {renderCell(row.premium)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <AnimatePresence initial={false}>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <table className="w-full text-left border-collapse table-fixed">
                    <colgroup>
                      <col className="w-[36%]" />
                      <col className="w-[15%]" />
                      <col className="w-[16%]" />
                      <col className="w-[16%]" />
                      <col className="w-[17%]" />
                    </colgroup>
                    <tbody>
                      {extraRows.map((row, idx) => (
                        <tr
                          key={row.feature}
                          className={`border-t border-border/60 ${(idx + initialRows.length) % 2 === 0 ? "bg-card/40" : "bg-transparent"}`}
                        >
                          <td className="py-3.5 px-4 text-xs sm:text-sm font-medium text-foreground">
                            {row.feature}
                          </td>
                          <td className="py-3.5 px-2 text-center">{renderCell(row.essential)}</td>
                          <td className="py-3.5 px-2 text-center">{renderCell(row.proMonthly)}</td>
                          <td className="py-3.5 px-2 text-center">{renderCell(row.proYearly)}</td>
                          <td className="py-3.5 px-3 text-center bg-emerald-500/5 border-x border-emerald-500/20">
                            {renderCell(row.premium)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setIsExpanded((e) => !e)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                <span>
                  {isExpanded ? "Show less" : `Show all ${QUICK_COMPARE_ROWS.length} comparison rows`}
                </span>
                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
