"use client";

import React, { useState, useEffect, useRef } from "react";
import { Lock, ArrowRight, ShieldCheck, Users, BookOpen, Target, MessageSquare, Award, TrendingUp } from "lucide-react";
import Link from "next/link";

interface CoachFutureClientProps {
  userEmail?: string;
  userName?: string;
  isPro?: boolean;
}

export function CoachFutureClient({
  userEmail = "",
  userName = "Trader",
  isPro = false,
}: CoachFutureClientProps) {
  const [email, setEmail] = useState(userEmail);
  const [isNotified, setIsNotified] = useState(false);
  const [tampered, setTampered] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Anti-Tamper Protection:
  // Detects if a user attempts to delete, hide, or manipulate the blur overlay in DevTools
  useEffect(() => {
    const container = containerRef.current;
    const overlay = overlayRef.current;
    if (!container || !overlay) return;

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "childList") {
          let overlayRemoved = false;
          mutation.removedNodes.forEach((node) => {
            if (node === overlay || (node instanceof HTMLElement && node.contains(overlay))) {
              overlayRemoved = true;
            }
          });
          if (overlayRemoved) {
            setTampered(true);
            return;
          }
        }

        if (mutation.type === "attributes") {
          if (mutation.target === overlay) {
            const computedStyle = window.getComputedStyle(overlay);
            if (
              computedStyle.display === "none" ||
              computedStyle.visibility === "hidden" ||
              parseFloat(computedStyle.opacity || "1") < 0.8
            ) {
              setTampered(true);
              return;
            }
          }
        }
      }
    });

    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class", "hidden"],
    });

    const interval = setInterval(() => {
      if (!document.body.contains(overlay)) {
        setTampered(true);
      } else {
        const computed = window.getComputedStyle(overlay);
        if (
          computed.display === "none" ||
          computed.visibility === "hidden" ||
          parseFloat(computed.opacity || "1") < 0.8
        ) {
          setTampered(true);
        }
      }
    }, 400);

    return () => {
      observer.disconnect();
      clearInterval(interval);
    };
  }, []);

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsNotified(true);
  };

  if (tampered) {
    return (
      <div className="relative w-full h-[calc(100vh-100px)] rounded-xl border border-border bg-card flex flex-col items-center justify-center p-8 text-center">
        <div className="w-10 h-10 rounded-lg bg-foreground text-background flex items-center justify-center mb-4">
          <Lock size={18} />
        </div>
        <h2 className="text-lg font-bold text-foreground mb-1">
          Feature Locked
        </h2>
        <p className="text-xs text-muted-foreground max-w-sm mb-4">
          Coach Platform is in final development. Inspect element modifications are disabled.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-lg bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-all cursor-pointer"
        >
          Reload Page
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full h-[calc(100vh-100px)] overflow-hidden rounded-xl border border-border bg-background">
      {/* 
        Background Layer:
        Realistic Coaching Workspace Simulation with subtle, recognizable blur (2.5px)
      */}
      <div
        className="w-full h-full pointer-events-none select-none filter blur-[2.5px] opacity-70 p-6 flex flex-col gap-6"
        aria-hidden="true"
      >
        {/* Mock Coach Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-foreground text-background font-bold flex items-center justify-center text-sm">
              CP
            </div>
            <div>
              <div className="text-sm font-bold text-foreground">Elite Trader Mentorship Cohort</div>
              <div className="text-xs text-muted-foreground">32 Active Students • 142 Reviewed Trades this week</div>
            </div>
          </div>
          <div className="flex gap-2">
            <span className="px-3 py-1.5 rounded-lg bg-secondary border border-border text-xs font-semibold">Live Review Queue (4)</span>
            <span className="px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-semibold">+ Assign Homework</span>
          </div>
        </div>

        {/* Mock Analytics & Student Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-card border border-border">
            <div className="text-xs text-muted-foreground">Cohort Win Rate</div>
            <div className="text-2xl font-bold text-foreground mt-1">68.4%</div>
            <div className="text-[11px] text-emerald-500 mt-1 flex items-center gap-1">
              <TrendingUp size={12} /> +4.2% vs last month
            </div>
          </div>
          <div className="p-4 rounded-xl bg-card border border-border">
            <div className="text-xs text-muted-foreground">Rule Compliance Avg</div>
            <div className="text-2xl font-bold text-foreground mt-1">91.8%</div>
            <div className="text-[11px] text-emerald-500 mt-1">Discipline score index</div>
          </div>
          <div className="p-4 rounded-xl bg-card border border-border">
            <div className="text-xs text-muted-foreground">P&L Generated</div>
            <div className="text-2xl font-bold text-foreground mt-1">$48,250.00</div>
            <div className="text-[11px] text-muted-foreground mt-1">Net cumulative</div>
          </div>
          <div className="p-4 rounded-xl bg-card border border-border">
            <div className="text-xs text-muted-foreground">Pending Trade Reviews</div>
            <div className="text-2xl font-bold text-foreground mt-1">7 Trades</div>
            <div className="text-[11px] text-orange-500 mt-1">Requires video debrief</div>
          </div>
        </div>

        {/* Mock Feed Table */}
        <div className="flex-1 rounded-xl bg-card border border-border p-5 flex flex-col gap-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Recent Submissions for Critique</div>
          <div className="space-y-2">
            <div className="p-3 rounded-lg bg-secondary/50 border border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold">AK</div>
                <div>
                  <div className="text-xs font-semibold text-foreground">Aman K. • NIFTY24OCT Short Setup</div>
                  <div className="text-[11px] text-muted-foreground">Execution at 24,850 • Trailed to Target 1</div>
                </div>
              </div>
              <span className="text-xs font-semibold px-2 py-1 rounded bg-secondary text-foreground">Awaiting Feedback</span>
            </div>
            <div className="p-3 rounded-lg bg-secondary/50 border border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold">JD</div>
                <div>
                  <div className="text-xs font-semibold text-foreground">John D. • BTCUSDT 15m Breakout</div>
                  <div className="text-[11px] text-muted-foreground">Stopped out prematurely • Suspected revenge trade</div>
                </div>
              </div>
              <span className="text-xs font-semibold px-2 py-1 rounded bg-secondary text-rose-500">Flagged Tilt</span>
            </div>
          </div>
        </div>
      </div>

      {/* 
        Foreground Overlay Film:
        Subtle frosted veil with clean, solid, premium card
      */}
      <div
        ref={overlayRef}
        id="coach-lock-overlay"
        className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-background/50 backdrop-blur-[5px]"
        style={{ opacity: 1, display: "flex", visibility: "visible" }}
      >
        <div className="w-full max-w-lg rounded-xl border border-border bg-card p-7 sm:p-9 shadow-2xl text-center flex flex-col items-center animate-in fade-in zoom-in-95 duration-200">
          {/* Solid Premium Badge */}
          <div className="flex items-center gap-2 mb-4">
            <span className="bg-foreground text-background font-mono font-bold text-[10px] uppercase tracking-widest px-2.5 py-1 rounded">
              COMING SOON
            </span>
            <span className="text-[11px] text-muted-foreground font-mono font-medium">
              PRO MENTORSHIP
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight mb-2.5">
            Coach Platform
          </h2>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-md mb-6">
            A dedicated workspace for trading educators and mentors to review student journals, annotate execution mistakes, and teach structured playbooks.
          </p>

          {/* Solid 4-Box Feature Grid */}
          <div className="grid grid-cols-2 gap-2.5 w-full text-left mb-6">
            <div className="p-3.5 rounded-lg bg-secondary border border-border flex items-start gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-foreground shrink-0 mt-1.5" />
              <div>
                <span className="font-semibold text-xs text-foreground block">Student Trade Logs</span>
                <span className="text-[11px] text-muted-foreground block">Real-time trade inspection & review</span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-secondary border border-border flex items-start gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-foreground shrink-0 mt-1.5" />
              <div>
                <span className="font-semibold text-xs text-foreground block">Discipline Audit</span>
                <span className="text-[11px] text-muted-foreground block">Quantify revenge trades & tilt</span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-secondary border border-border flex items-start gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-foreground shrink-0 mt-1.5" />
              <div>
                <span className="font-semibold text-xs text-foreground block">Direct Feedback</span>
                <span className="text-[11px] text-muted-foreground block">Voice & text annotations on charts</span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-secondary border border-border flex items-start gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-foreground shrink-0 mt-1.5" />
              <div>
                <span className="font-semibold text-xs text-foreground block">Curated Playbooks</span>
                <span className="text-[11px] text-muted-foreground block">Publish setups to your cohort</span>
              </div>
            </div>
          </div>

          {/* Solid Waitlist / Notify Box */}
          {isNotified ? (
            <div className="w-full p-3.5 rounded-lg bg-secondary border border-border text-foreground text-xs font-medium inline-flex items-center justify-center gap-2">
              <ShieldCheck size={16} className="text-emerald-500" />
              You're on the early access list. We will notify you at launch.
            </div>
          ) : (
            <form onSubmit={handleNotifySubmit} className="w-full flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required
                placeholder="Enter email to get notified on launch"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 bg-secondary border border-border rounded-lg px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-foreground/50 transition-colors"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-foreground text-background hover:opacity-90 font-semibold text-xs shadow-xs transition-all shrink-0 cursor-pointer"
              >
                <span>Notify Me</span>
                <ArrowRight size={13} />
              </button>
            </form>
          )}

          <div className="mt-4 flex items-center justify-between w-full text-[11px] text-muted-foreground pt-3 border-t border-border">
            <span>Exclusive for Pro members</span>
            {!isPro && (
              <Link href="/pricing" className="text-foreground font-semibold hover:underline">
                Upgrade to Pro →
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
