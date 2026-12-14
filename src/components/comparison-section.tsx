"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  X,
  Minus,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { ScrollTextMorph } from "@/components/forgeui/text-morph";
import { PlanBadge } from "@/components/plan-identifier";
import { Logo } from "@/components/logo";
import { DEFAULT_PRICING_CONFIG, type DynamicPricingConfig } from "@/lib/pricing-defaults";

type CompetitorCell = "no" | "dash" | string;
type PlanTierBadge = "pro" | "premium" | null;

interface JournalCompareRow {
  feature: string;
  tradersync: CompetitorCell;
  edgewonk: CompetitorCell;
  tradezella: CompetitorCell;
  lekhaText: string;
  lekhaCheck?: boolean;
  lekhaPlan?: PlanTierBadge;
}

const COMPARE_ROWS: JournalCompareRow[] = [
  {
    feature: "Free plan, forever",
    tradersync: "no",
    edgewonk: "no",
    tradezella: "no",
    lekhaText: "Yes",
    lekhaCheck: true,
    lekhaPlan: null,
  },
  {
    feature: "Base price",
    tradersync: "$29.95/mo",
    edgewonk: "$16.40/mo",
    tradezella: "$29/mo",
    lekhaText: "Free / $3.49 mo",
    lekhaCheck: true,
    lekhaPlan: "pro",
  },
  {
    feature: "Lekha Alert (5-Trade Scan)",
    tradersync: "no",
    edgewonk: "no",
    tradezella: "no",
    lekhaText: "Free · Live Banner",
    lekhaCheck: true,
    lekhaPlan: null,
  },
  {
    feature: "6-Pillar Discipline Dial",
    tradersync: "dash",
    edgewonk: "Basic",
    tradezella: "Limited",
    lekhaText: "Full 6-Pillar",
    lekhaCheck: true,
    lekhaPlan: "pro",
  },
  {
    feature: "Automated Tilt & Revenge Detection",
    tradersync: "Limited",
    edgewonk: "dash",
    tradezella: "Limited",
    lekhaText: "Automated",
    lekhaCheck: true,
    lekhaPlan: "pro",
  },
  {
    feature: "6-Axis Execution Radar",
    tradersync: "dash",
    edgewonk: "dash",
    tradezella: "dash",
    lekhaText: "Live Radar",
    lekhaCheck: true,
    lekhaPlan: "pro",
  },
  {
    feature: "Trade Replay & AI Coach",
    tradersync: "Replay",
    edgewonk: "dash",
    tradezella: "Pro plan",
    lekhaText: "Full Suite",
    lekhaCheck: true,
    lekhaPlan: "premium",
  },
  {
    feature: "Verified Public Persona Card",
    tradersync: "dash",
    edgewonk: "dash",
    tradezella: "dash",
    lekhaText: "Shareable Link",
    lekhaCheck: true,
    lekhaPlan: null,
  },
  {
    feature: "What-If Rule Simulator",
    tradersync: "dash",
    edgewonk: "dash",
    tradezella: "dash",
    lekhaText: "Included",
    lekhaCheck: true,
    lekhaPlan: "pro",
  },
  {
    feature: "Multi-Account Isolation (Prop / Live)",
    tradersync: "Paid Tier",
    edgewonk: "Limited",
    tradezella: "Pro plan",
    lekhaText: "Up to 3 Profiles",
    lekhaCheck: true,
    lekhaPlan: "premium",
  },
];

function renderCompetitorCell(val: CompetitorCell) {
  if (val === "no") {
    return <X className="w-3.5 h-3.5 text-muted-foreground/55 mx-auto" strokeWidth={2.25} />;
  }
  if (val === "dash") {
    return <Minus className="w-3.5 h-3.5 text-muted-foreground/45 mx-auto" />;
  }
  return (
    <span className="text-[11px] sm:text-xs font-medium text-muted-foreground">
      {val}
    </span>
  );
}

function renderPlanPill(plan?: PlanTierBadge) {
  if (plan === "pro") {
    return <PlanBadge plan="pro" size="xs" className="mt-1" />;
  }
  if (plan === "premium") {
    return <PlanBadge plan="premium" size="xs" className="mt-1" />;
  }
  return null;
}

export function ComparisonSection() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [proBilling, setProBilling] = useState<"monthly" | "yearly">("monthly");
  const [dynamicPricing, setDynamicPricing] = useState<DynamicPricingConfig>(DEFAULT_PRICING_CONFIG);

  useEffect(() => {
    const syncPricing = () => {
      fetch("/api/pricing", { cache: "no-store", headers: { "Cache-Control": "no-cache" } })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.config) setDynamicPricing(data.config);
        })
        .catch(() => {});
    };
    syncPricing();
    window.addEventListener("pricingUpdated", syncPricing);
    return () => window.removeEventListener("pricingUpdated", syncPricing);

    const onBilling = (e: any) => {
      const next = e?.detail?.billing;
      if (next === "monthly" || next === "yearly") setProBilling(next);
    };
    window.addEventListener("pricingBillingChanged", onBilling);
    return () => window.removeEventListener("pricingBillingChanged", onBilling);
  }, []);

  const dynamicBasePriceText =
    proBilling === "yearly"
      ? `Free / $${Number(dynamicPricing.proYearly.usdAmount || 26.99).toFixed(2)} yr`
      : `Free / $${Number(dynamicPricing.proMonthly.usdAmount || 3.49).toFixed(2)} mo`;

  const resolvedRows = COMPARE_ROWS.map((row) =>
    row.feature === "Base price" ? { ...row, lekhaText: dynamicBasePriceText } : row
  );
  const initialRows = resolvedRows.slice(0, 7);
  const extraRows = resolvedRows.slice(7);

  return (
    <section
      id="matrix"
      className="w-full max-w-full overflow-x-hidden px-2 sm:px-3 md:px-5 py-6 sm:py-10 font-sans"
    >
      {/* Pure Frosted Glass Outer Container */}
      <div className="relative w-full mx-auto rounded-2xl border border-white/55 dark:border-white/15 bg-white/35 dark:bg-zinc-950/35 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.45)] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-white/10 dark:from-white/[0.06] dark:via-transparent dark:to-transparent"
        />

        <div className="relative z-10 px-4 sm:px-8 md:px-12 lg:px-14 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* LEFT COLUMN */}
            <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-28 min-w-0">
              <h2 className="text-[28px] sm:text-4xl md:text-[42px] font-bold tracking-tight text-foreground leading-[1.12] break-words">
                <ScrollTextMorph text="Every other journal" />{" "}
                <ScrollTextMorph text="sees a losing trade." delay={0.12} />{" "}
                <span className="text-emerald-500">
                  <ScrollTextMorph
                    text="TradingLekha sees why you took it."
                    delay={0.22}
                  />
                </span>
              </h2>

              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Every comparison below reflects real journal capabilities. The core journal itself is free here, and stays free.
              </p>

              <div className="pt-1">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs sm:text-sm font-bold shadow-[0_8px_24px_rgba(16,185,129,0.28)] transition-all cursor-pointer group active:scale-95"
                >
                  <span>Open the journal</span>
                  <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                    <ArrowRight
                      size={12}
                      className="group-hover:translate-x-0.5 transition-transform"
                    />
                  </span>
                </Link>
              </div>
            </div>

            {/* RIGHT COLUMN: Comparison Table with Bold Raised Emerald TradingLekha Column */}
            <div className="lg:col-span-8 min-w-0 max-w-full">
              <div className="w-full overflow-x-auto no-scrollbar py-4">
                <div className="min-w-[640px] relative">
                  <table className="w-full text-left border-separate border-spacing-0 table-fixed">
                    <thead>
                      <tr>
                        <th className="py-4 px-3 text-xs font-semibold text-muted-foreground w-[31%]" />
                        <th className="py-4 px-2 text-center text-xs font-semibold text-foreground/80 w-[14%]">
                          TraderSync
                        </th>
                        <th className="py-4 px-2 text-center text-xs font-semibold text-foreground/80 w-[14%]">
                          Edgewonk
                        </th>
                        <th className="py-4 px-2 text-center text-xs font-semibold text-foreground/80 w-[14%]">
                          TradeZella
                        </th>
                        <th className="py-3 px-2 text-center w-[27%] bg-white/95 dark:bg-zinc-900/95 border-t border-x border-black/15 dark:border-white/20 rounded-t-2xl">
                          <div className="h-9 sm:h-10 flex items-center justify-center overflow-hidden">
                            <Logo className="h-9 sm:h-10 w-auto scale-[1.45] sm:scale-[1.6]" />
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {initialRows.map((row, idx) => {
                        const isLast = !isExpanded && idx === initialRows.length - 1;
                        return (
                          <tr key={row.feature}>
                            <td className="py-3.5 px-3 text-xs sm:text-[13px] font-medium text-foreground/90 border-t border-black/[0.07] dark:border-white/[0.08]">
                              {row.feature}
                            </td>
                            <td className="py-3.5 px-2 text-center border-t border-black/[0.07] dark:border-white/[0.08]">
                              {renderCompetitorCell(row.tradersync)}
                            </td>
                            <td className="py-3.5 px-2 text-center border-t border-black/[0.07] dark:border-white/[0.08]">
                              {renderCompetitorCell(row.edgewonk)}
                            </td>
                            <td className="py-3.5 px-2 text-center border-t border-black/[0.07] dark:border-white/[0.08]">
                              {renderCompetitorCell(row.tradezella)}
                            </td>
                            <td
                              className={`py-3.5 px-3 text-center bg-white/95 dark:bg-zinc-900/95 text-foreground border-t border-x border-black/15 dark:border-white/20 transition-[border-radius] duration-200 ${
                                isLast ? "rounded-b-2xl border-b" : ""
                              }`}
                            >
                              <div className="flex flex-col items-center justify-center">
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground">
                                  {row.lekhaCheck && (
                                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" strokeWidth={2.75} />
                                  )}
                                  <span>{row.lekhaText}</span>
                                </span>
                                {renderPlanPill(row.lekhaPlan)}
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      <AnimatePresence initial={false}>
                        {isExpanded &&
                          extraRows.map((row, idx) => {
                            const isLast = idx === extraRows.length - 1;
                            const anim = {
                              initial: { opacity: 0, height: 0 },
                              animate: { opacity: 1, height: "auto" },
                              exit: { opacity: 0, height: 0 },
                              transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
                            };
                            return (
                              <tr key={row.feature}>
                                <td className="p-0 border-t border-black/[0.07] dark:border-white/[0.08]">
                                  <motion.div {...anim} className="overflow-hidden">
                                    <div className="py-3.5 px-3 text-xs sm:text-[13px] font-medium text-foreground/90">
                                      {row.feature}
                                    </div>
                                  </motion.div>
                                </td>
                                <td className="p-0 text-center border-t border-black/[0.07] dark:border-white/[0.08]">
                                  <motion.div {...anim} className="overflow-hidden">
                                    <div className="py-3.5 px-2">
                                      {renderCompetitorCell(row.tradersync)}
                                    </div>
                                  </motion.div>
                                </td>
                                <td className="p-0 text-center border-t border-black/[0.07] dark:border-white/[0.08]">
                                  <motion.div {...anim} className="overflow-hidden">
                                    <div className="py-3.5 px-2">
                                      {renderCompetitorCell(row.edgewonk)}
                                    </div>
                                  </motion.div>
                                </td>
                                <td className="p-0 text-center border-t border-black/[0.07] dark:border-white/[0.08]">
                                  <motion.div {...anim} className="overflow-hidden">
                                    <div className="py-3.5 px-2">
                                      {renderCompetitorCell(row.tradezella)}
                                    </div>
                                  </motion.div>
                                </td>
                                <td
                                  className={`p-0 text-center bg-white/95 dark:bg-zinc-900/95 text-foreground border-t border-x border-black/15 dark:border-white/20 ${
                                    isLast ? "rounded-b-2xl border-b" : ""
                                  }`}
                                >
                                  <motion.div {...anim} className="overflow-hidden">
                                    <div className="py-3.5 px-3 flex flex-col items-center justify-center">
                                      <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground">
                                        {row.lekhaCheck && (
                                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" strokeWidth={2.75} />
                                        )}
                                        <span>{row.lekhaText}</span>
                                      </span>
                                      {renderPlanPill(row.lekhaPlan)}
                                    </div>
                                  </motion.div>
                                </td>
                              </tr>
                            );
                          })}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bottom Toggle & Footnote */}
              <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-full border border-black/15 dark:border-white/20 bg-white/75 dark:bg-zinc-900/75 hover:bg-white dark:hover:bg-zinc-900 text-xs font-semibold text-foreground transition-all cursor-pointer shadow-xs shrink-0"
                >
                  {isExpanded ? (
                    <>
                      <span>Show less</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Show all {COMPARE_ROWS.length} rows</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>

                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  &ldquo;–&rdquo; means not found on the provider&apos;s public pricing page. A TradingLekha cell names the plan it requires (Pro or Premium); no tag means included in the Free Essential plan.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
