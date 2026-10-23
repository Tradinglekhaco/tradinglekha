"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  Target,
  Trophy,
  Activity,
  Lock,
  Eye,
  EyeOff,
  UserCheck,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Flame,
  BrainCircuit,
  BookOpen,
  TrendingUp,
  Award,
  ChevronRight,
  Info,
  Sliders,
  Check,
  Plus
} from "lucide-react";
import { toast } from "sonner";
import { Tooltip, TooltipTrigger } from "@/components/lightswind/tooltip";
import { MagicCard } from "@/components/ui/magic-card";
import { AddRuleForm } from "@/app/dashboard/discipline-board/add-rule-form";

interface Pillar {
  key: string;
  label: string;
  weight: number;
  score: number;
  desc: string;
}

interface UserDisciplineData {
  score: number;
  tier: { label: string; color: string; badge: string };
  visibility: "PUBLIC" | "ANONYMOUS" | "PRIVATE";
  tradeCount: number;
  sessionCount: number;
  isEligible: boolean;
  tradesNeeded: number;
  sessionsNeeded: number;
  userRank: number | null;
  totalRankedTraders: number;
  pillars: Pillar[];
}

interface RankedTrader {
  rank: number;
  userId: string;
  isCurrentUser: boolean;
  name: string;
  avatarUrl: string | null;
  isAnonymous: boolean;
  isVerified: boolean;
  disciplineScore: number;
  riskScore: number;
  rulesScore: number;
  psychologyScore: number;
  journalScore: number;
  consistencyScore: number;
  improvementScore: number;
  tradeCount: number;
  sessionCount: number;
  isEligible: boolean;
  tier: { label: string; color: string; badge: string };
}

interface DisciplineApiResponse {
  userDiscipline: UserDisciplineData;
  leaderboard: RankedTrader[];
  userRules: { id: string; text: string }[];
}

const DEFAULT_PLEDGE = [
  "Daily loss limit is strictly written down",
  "Key support/resistance levels for today are marked",
  "Hard cutoff time to stop trading is set",
  "Position size & risk per trade are determined prior to entry",
  "Economic news calendar checked, no gambling through FOMC/CPI",
];

export function DisciplineBoardClient() {
  const [activeTab, setActiveTab] = useState<"engine" | "board" | "rules">("engine");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DisciplineApiResponse | null>(null);
  const [updatingVisibility, setUpdatingVisibility] = useState(false);

  // Pre-session pledge state
  const [pledgeChecked, setPledgeChecked] = useState<boolean[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const today = new Date().toISOString().split("T")[0];
        const saved = localStorage.getItem(`tradinglekha_pledge_${today}`);
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return [true, true, false, false, false];
  });

  const fetchDisciplineData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/discipline");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Failed to fetch discipline data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisciplineData();
  }, []);

  const handleVisibilityChange = async (newVisibility: "PUBLIC" | "ANONYMOUS" | "PRIVATE") => {
    if (!data) return;
    setUpdatingVisibility(true);
    try {
      const res = await fetch("/api/discipline", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: newVisibility }),
      });
      if (res.ok) {
        setData({
          ...data,
          userDiscipline: {
            ...data.userDiscipline,
            visibility: newVisibility,
          },
        });
        toast.success(`Discipline Board visibility updated to ${newVisibility.toLowerCase()}`);
        fetchDisciplineData();
      }
    } catch {
      toast.error("Failed to update visibility setting");
    } finally {
      setUpdatingVisibility(false);
    }
  };

  const handleTogglePledge = (idx: number) => {
    const updated = [...pledgeChecked];
    updated[idx] = !updated[idx];
    setPledgeChecked(updated);
    if (typeof window !== "undefined") {
      const today = new Date().toISOString().split("T")[0];
      localStorage.setItem(`tradinglekha_pledge_${today}`, JSON.stringify(updated));
    }
  };

  const userDisc = data?.userDiscipline;
  const pledgeCompletedCount = pledgeChecked.filter(Boolean).length;
  const isPledgeReady = pledgeCompletedCount === DEFAULT_PLEDGE.length;

  return (
    <div className="space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <ShieldCheck className="text-emerald-500" size={26} />
              Discipline Engine & Board
            </h1>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-secondary text-muted-foreground border border-border">
              Process-Weighted Scoring
            </span>
          </div>
          <p className="text-muted-foreground text-xs sm:text-sm mt-1 max-w-2xl">
            Ranks execution discipline, risk limits, and journal quality instead of raw monetary profit. Your financial balance is never exposed.
          </p>
        </div>

        {/* Visibility Setting & Refresh */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          {userDisc && (
            <div className="flex items-center gap-1.5 bg-secondary/80 p-1 rounded-xl border border-border relative">
              <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground px-2">Visibility:</span>
              {(["PUBLIC", "ANONYMOUS", "PRIVATE"] as const).map((v) => {
                const isActive = userDisc.visibility === v;
                return (
                  <button
                    key={v}
                    disabled={updatingVisibility}
                    onClick={() => handleVisibilityChange(v)}
                    className={`relative px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? "text-foreground font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                    title={
                      v === "PUBLIC"
                        ? "Show your username & score on public board"
                        : v === "ANONYMOUS"
                        ? "Show on board as Trader #XXXX (keeps identity private)"
                        : "Hide completely from public board"
                    }
                  >
                    {isActive && (
                      <motion.div
                        layoutId="discipline-visibility-pill"
                        className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center">
                      {v === "PUBLIC" && <Eye size={12} className="inline mr-1" />}
                      {v === "ANONYMOUS" && <EyeOff size={12} className="inline mr-1" />}
                      {v === "PRIVATE" && <Lock size={12} className="inline mr-1" />}
                      <span className="capitalize">{v.toLowerCase()}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            onClick={fetchDisciplineData}
            disabled={loading}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary border border-border transition-colors disabled:opacity-50"
            title="Refresh Discipline Stats"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/80 pb-2">
        {[
          { id: "engine", label: "My Discipline Engine (6 Pillars)", icon: <Activity size={15} /> },
          { 
            id: "board", 
            label: "The Discipline Board (Rankings)", 
            icon: <Trophy size={15} className="text-amber-500" />,
            badge: data?.leaderboard ? data.leaderboard.length : undefined
          },
          { id: "rules", label: "Rule Playbook & Pre-Session Pledge", icon: <Target size={15} /> },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`relative flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="discipline-maintab-pill"
                  className="absolute inset-0 bg-secondary rounded-lg border border-border shadow-xs"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-background border border-border">
                    {tab.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="flex flex-col items-center justify-center py-20 text-center rounded-xl border border-border bg-card">
          <div className="w-8 h-8 border-2 border-border border-t-foreground rounded-full animate-spin mb-3" />
          <h3 className="font-semibold text-foreground text-sm">Evaluating 6 Discipline Pillars...</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Calculating risk limits, rule adherence, psychology tilt, and journal completeness.
          </p>
        </div>
      )}

      {/* TAB 1: MY DISCIPLINE ENGINE */}
      {activeTab === "engine" && userDisc && (
        <div className="space-y-6">
          {/* Hero Score & Anti-Gaming Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Overall Discipline Score (0-100) */}
            <div className="p-6 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground tracking-wider">
                  Discipline Score
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${userDisc.tier.badge}`}>
                  {userDisc.tier.label}
                </span>
              </div>

              <div className="flex items-center gap-6 my-auto">
                <div className="relative flex items-center justify-center">
                  <div className="w-24 h-24 rounded-full border-4 border-secondary flex items-center justify-center relative">
                    <span className="text-4xl font-black tracking-tight text-foreground">
                      {userDisc.score}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono absolute -bottom-1">/ 100</span>
                  </div>
                </div>

                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Community Rank:</span>
                    <span className="text-sm font-bold text-foreground">
                      {userDisc.userRank ? `#${userDisc.userRank}` : "Unranked"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Weighted across Risk (25%), Rules (20%), Psychology (15%), Journal (15%), Consistency (15%), and Improvement (10%).
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-border/70 flex items-center justify-between text-[11px] text-muted-foreground mt-4">
                <span>Active Profile: {userDisc.visibility}</span>
                <span>{userDisc.tradeCount} trades analyzed</span>
              </div>
            </div>

            {/* Right: Anti-Gaming Guardrail & Activity Requirements (2 Columns) */}
            <div className="lg:col-span-2 p-6 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <ShieldCheck size={16} className={userDisc.isEligible ? "text-emerald-500" : "text-amber-500"} />
                    Anti-Gaming Process Guardrail
                  </h3>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    userDisc.isEligible 
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 font-bold"
                      : "bg-amber-500/10 text-amber-500 border-amber-500/20 font-bold"
                  }`}>
                    {userDisc.isEligible ? "Ranking Eligible" : "Activity Required"}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  To prevent gaming the board through a handful of cherry-picked trades, traders must document at least <strong>10 trades</strong> across at least <strong>3 distinct trading sessions</strong> before appearing on the public Discipline Board.
                </p>
              </div>

              {/* Progress bars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4">
                <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-foreground">Trade Sample Count</span>
                    <span className="font-mono text-muted-foreground">{userDisc.tradeCount} / 10 min</span>
                  </div>
                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (userDisc.tradeCount / 10) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/60 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-foreground">Session Consistency</span>
                    <span className="font-mono text-muted-foreground">{userDisc.sessionCount} / 3 min</span>
                  </div>
                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (userDisc.sessionCount / 3) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                <span>
                  {userDisc.isEligible 
                    ? "✓ Both activity benchmarks achieved. Verified process discipline." 
                    : `⚠️ Complete ${userDisc.tradesNeeded} more trades across ${userDisc.sessionsNeeded} session(s) to unlock verified board ranking.`}
                </span>
                <span className="font-mono font-bold text-foreground">
                  {userDisc.totalRankedTraders} Ranked Traders in Community
                </span>
              </div>
            </div>
          </div>

          {/* 6 Pillars Breakdown Grid */}
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Sliders size={16} className="text-primary" />
                The 6 Process Pillars (100% Weighted Total)
              </h2>
              <p className="text-xs text-muted-foreground">
                Evaluated automatically on every trade log without exposing financial balances.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {userDisc.pillars.map((pillar) => (
                <div
                  key={pillar.key}
                  className="p-5 rounded-xl border border-border bg-card flex flex-col justify-between space-y-3 hover:border-foreground/30 transition-all shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-secondary text-foreground border border-border">
                        {pillar.weight}% WEIGHT
                      </span>
                      <span className={`text-base font-black font-mono ${
                        pillar.score >= 80 ? "text-emerald-500" : pillar.score >= 65 ? "text-amber-500" : "text-rose-500"
                      }`}>
                        {pillar.score} / 100
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-foreground">
                      {pillar.label}
                    </h3>

                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1 pt-2 border-t border-border/50">
                    <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          pillar.score >= 80 ? "bg-emerald-500" : pillar.score >= 65 ? "bg-amber-500" : "bg-rose-500"
                        }`}
                        style={{ width: `${pillar.score}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: THE DISCIPLINE BOARD (COMMUNITY RANKINGS) */}
      {activeTab === "board" && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-border bg-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <span className="font-bold text-foreground block">
                Process-Only Community Rankings
              </span>
              <p className="text-muted-foreground text-[11px]">
                Traders are ranked strictly on verified rule discipline, risk limits, and journal completion. Raw profit and account balance are hidden.
              </p>
            </div>
            <div className="text-[11px] font-mono text-muted-foreground shrink-0 bg-card px-3 py-1.5 rounded-lg border border-border">
              Min 10 trades required for ranking
            </div>
          </div>

          <div className="border border-border rounded-xl bg-card overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-secondary/60 border-b border-border text-[10px] uppercase font-mono text-muted-foreground">
                  <tr>
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Trader</th>
                    <th className="py-3 px-4 text-center">Discipline Score</th>
                    <th className="py-3 px-4 text-center">Tier</th>
                    <th className="py-3 px-4 text-center">Risk Mgmt (25%)</th>
                    <th className="py-3 px-4 text-center">Rule Adh. (20%)</th>
                    <th className="py-3 px-4 text-center">Journal (15%)</th>
                    <th className="py-3 px-4 text-center">Consistency (15%)</th>
                    <th className="py-3 px-4 text-right">Sample</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data?.leaderboard && data.leaderboard.length > 0 ? (
                    data.leaderboard.map((trader) => (
                      <tr
                        key={trader.userId}
                        className={`hover:bg-secondary/20 transition-colors ${
                          trader.isCurrentUser ? "bg-primary/5 font-semibold" : ""
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono font-bold text-sm">
                          {trader.rank === 1 ? (
                            <span className="text-amber-500 flex items-center gap-1">🥇 #1</span>
                          ) : trader.rank === 2 ? (
                            <span className="text-slate-400 flex items-center gap-1">🥈 #2</span>
                          ) : trader.rank === 3 ? (
                            <span className="text-amber-700 flex items-center gap-1">🥉 #3</span>
                          ) : (
                            `#${trader.rank}`
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-secondary border border-border flex items-center justify-center text-xs font-bold shrink-0">
                              {trader.avatarUrl ? (
                                <img src={trader.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
                              ) : (
                                trader.name.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="text-foreground font-bold truncate block">
                                {trader.name}
                                {trader.isCurrentUser && (
                                  <span className="ml-1.5 text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-primary text-primary-foreground">
                                    You
                                  </span>
                                )}
                              </span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {trader.isVerified && (
                                  <span className="text-[9px] font-bold text-emerald-500 flex items-center gap-0.5">
                                    <ShieldCheck size={10} /> Verified
                                  </span>
                                )}
                                {trader.isAnonymous && (
                                  <span className="text-[9px] text-muted-foreground flex items-center gap-0.5">
                                    <EyeOff size={10} /> Anonymous
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="text-base font-black font-mono text-foreground">
                            {trader.disciplineScore}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${trader.tier.badge}`}>
                            {trader.tier.label}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center font-mono">
                          {trader.riskScore}%
                        </td>

                        <td className="py-3.5 px-4 text-center font-mono">
                          {trader.rulesScore}%
                        </td>

                        <td className="py-3.5 px-4 text-center font-mono">
                          {trader.journalScore}%
                        </td>

                        <td className="py-3.5 px-4 text-center font-mono">
                          {trader.consistencyScore}%
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-muted-foreground text-[11px]">
                          {trader.tradeCount} trades
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-xs text-muted-foreground">
                        No ranked traders yet. Complete 10 trades to lead the board!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RULE PLAYBOOK & PRE-SESSION PLEDGE */}
      {activeTab === "rules" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Daily Pre-Session Checklist Pledge */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-primary" />
                  Pre-Session Discipline Pledge
                </h3>
                <p className="text-xs text-muted-foreground">
                  Check off daily rituals before executing your first order.
                </p>
              </div>

              <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                isPledgeReady
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                  : "bg-secondary text-muted-foreground border-border"
              }`}>
                {pledgeCompletedCount} / {DEFAULT_PLEDGE.length} Ready
              </span>
            </div>

            <div className="space-y-2.5">
              {DEFAULT_PLEDGE.map((item, idx) => {
                const checked = pledgeChecked[idx] || false;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTogglePledge(idx)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                      checked
                        ? "bg-secondary/50 border-emerald-500/30 text-foreground"
                        : "bg-card border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                      checked ? "bg-emerald-500 border-emerald-500 text-white" : "border-border"
                    }`}>
                      {checked && <Check size={12} strokeWidth={3} />}
                    </div>
                    <span className="text-xs font-medium">{item}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-3 rounded-xl bg-secondary/30 text-[11px] text-muted-foreground">
              {isPledgeReady ? (
                <span className="text-emerald-500 font-semibold">
                  ✓ Pre-session protocol complete. You are cleared for disciplined execution.
                </span>
              ) : (
                <span>Complete the full checklist prior to order transmission to maintain psychological composure.</span>
              )}
            </div>
          </div>

          {/* Configured Trading Rules Manager */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4 shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Target size={16} className="text-primary" />
                Configured Discipline Rules
              </h3>
              <p className="text-xs text-muted-foreground">
                Your non-negotiables scored in Pillar 2 (Rule Adherence).
              </p>
            </div>

            <AddRuleForm />

            <div className="space-y-2 pt-2">
              {data?.userRules && data.userRules.length > 0 ? (
                data.userRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="p-3 rounded-xl border border-border bg-secondary/20 flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-foreground">{rule.text}</span>
                    <span className="text-[10px] font-mono text-emerald-500 font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                      Active
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  No custom rules set yet. Use the form above to configure your rule playbook.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
