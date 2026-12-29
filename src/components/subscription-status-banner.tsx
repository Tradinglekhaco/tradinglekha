'use client';
import { useState, useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Clock, ShieldAlert, Sparkles, X, ChevronRight, Database, Lock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { dedupedFetch, invalidateClientCache } from "@/lib/client-cache";
import { playSound } from "@/lib/sound";

interface RetentionData {
  tier: "basic" | "pro" | "premium";
  retentionDays: number;
  isGracePeriod: boolean;
  graceDaysRemaining: number;
  retentionWindowText: string;
  planExpired: boolean;
  renewalUrgent: boolean;
  daysUntilExpiry: number | null;
  tradesAtRiskCount: number;
  lockedTradesCount?: number;
  lockedScreenshotsCount?: number;
  renewalBannerDismissed?: boolean;
}

export function SubscriptionStatusBanner() {
  const [data, setData] = useState<RetentionData | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStatus() {
      try {
        const json = await dedupedFetch<RetentionData>("/api/jobs/data-retention", {
          cacheTtlMs: 2 * 60 * 1000,
          tags: ["subscription", "retention"],
          silent401: true,
        });
        if (json && typeof json === "object" && "tier" in json) {
          setData(json);
          if (json.renewalBannerDismissed) {
            setDismissed(true);
          }
        } else {
          setData(null);
        }
      } catch (err: any) {
        // Silently ignore 401 Unauthorized or abort errors
        if (err?.message?.includes("401") || err?.status === 401) {
          setData(null);
          return;
        }
        console.warn("Could not check subscription retention status:", err?.message || err);
      } finally {
        setLoading(false);
      }
    }
    fetchStatus();
    const onDismissed = () => setDismissed(true);
    window.addEventListener("renewalBannerDismissed", onDismissed);
    return () => window.removeEventListener("renewalBannerDismissed", onDismissed);
  }, []);

  const handleDismiss = () => {
    playSound("click");
    setDismissed(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("renewalBannerDismissed"));
    }
    invalidateClientCache(["retention", "subscription", "profile"]);
    fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ renewalBannerDismissed: true }),
    }).catch(() => {});
  };

  if (loading || !data || dismissed) return null;

  // 1. Critical Grace Period Banner: Pro plan expired, 14-day data preservation countdown active
  if (data.isGracePeriod) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0 }}
          className="relative overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-amber-500/15 p-4 sm:p-5 shadow-lg backdrop-blur-md mb-6"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-500 shrink-0 border border-amber-500/30">
                <ShieldAlert className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-500/20 text-rose-400 border border-rose-500/30">
                    Plan Expired • Grace Period
                  </span>
                  <span className="text-xs font-semibold text-amber-300">
                    ⏳ {data.graceDaysRemaining} {data.graceDaysRemaining === 1 ? "day" : "days"} left to keep data alive
                  </span>
                </div>
                <h4 className="text-sm sm:text-base font-bold text-foreground">
                  Your Pro plan has finished. Your 2-year trade data is preserved for {data.graceDaysRemaining} more days!
                </h4>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-3xl">
                  You have reverted to the Basic plan. If you want us to continue storing your historical data beyond 90 days and keep your 2-year records alive, please renew your Pro plan before the 14-day grace period concludes.
                  {data.tradesAtRiskCount > 0 && (
                    <span className="text-amber-400 font-semibold block mt-1">
                      ⚠️ {data.tradesAtRiskCount} historical trades will be subject to 90-day rolling pruning once this window expires.
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center">
              <Link
                href="/pricing"
                onClick={() => playSound("click")}
                className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 active:scale-95 touch-manipulation"
              >
                <Sparkles className="w-4 h-4" />
                Renew Plan to Keep Data
              </Link>
              <Link
                href="/dashboard/support#retention-faq"
                onClick={() => playSound("click")}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary border border-border/60 transition-colors touch-manipulation"
              >
                Policy FAQ
              </Link>
              <button
                type="button"
                onClick={handleDismiss}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer touch-manipulation"
                aria-label="Dismiss renewal banner"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  // 2. Urgent Renewal Warning: Plan Ending Soon (<= 7 days)
  if (data.renewalUrgent && data.daysUntilExpiry !== null) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0 }}
          className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 shadow-sm mb-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20 text-amber-500 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-amber-500 uppercase tracking-wide">
                  Upcoming Renewal Alert
                </p>
                <p className="text-sm font-medium text-foreground">
                  Your {data.tier === "premium" ? "Premium" : "Pro"} Plan is about to end in{" "}
                  <span className="font-bold text-amber-400">
                    {data.daysUntilExpiry} {data.daysUntilExpiry === 1 ? "day" : "days"}
                  </span>
                  . Renew now to keep your plan benefits uninterrupted.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/pricing"
                onClick={() => playSound("click")}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-all shadow-sm active:scale-95 touch-manipulation"
              >
                Renew Plan
              </Link>
              <button
                type="button"
                onClick={handleDismiss}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer touch-manipulation"
                aria-label="Dismiss renewal banner"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  // 3. Historical Data Locked Banner (when user downgraded or exceeded retention window)
  const lockedTrades = data.lockedTradesCount ?? 0;
  const lockedShots = data.lockedScreenshotsCount ?? 0;
  if (lockedTrades > 0 || lockedShots > 0) {
    const parts: string[] = [];
    if (lockedTrades > 0) parts.push(`${lockedTrades} ${lockedTrades === 1 ? "trade" : "trades"}`);
    if (lockedShots > 0) parts.push(`${lockedShots} ${lockedShots === 1 ? "screenshot" : "screenshots"}`);

    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0 }}
          className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 shadow-sm mb-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20 text-amber-500 shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-amber-500 uppercase tracking-wide">
                  Historical Data Locked • {data.retentionWindowText}
                </p>
                <p className="text-sm font-medium text-foreground">
                  Showing your recent {data.retentionDays} days of data.{" "}
                  <span className="font-bold text-amber-500">{parts.join(" and ")}</span>{" "}
                  from earlier dates are safely stored and locked.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/pricing"
                onClick={() => playSound("click")}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-all shadow-sm active:scale-95 touch-manipulation flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Unlock Data
              </Link>
              <button
                type="button"
                onClick={handleDismiss}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer touch-manipulation"
                aria-label="Dismiss renewal banner"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  return null;
}
