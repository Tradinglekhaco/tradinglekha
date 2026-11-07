"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Download,
  FileSpreadsheet,
  Calendar,
  TrendingUp,
  Award,
  ShieldCheck,
  Flame,
} from "lucide-react";
import { toast } from "sonner";
import { playSound } from "@/lib/sound";

interface DisciplineReportsExportProps {
  score?: number;
  currency?: "INR" | "USD";
  tradesCount?: number;
}

export function DisciplineReportsExport({
  score = 86,
  currency = "INR",
  tradesCount = 46,
}: DisciplineReportsExportProps) {
  void score;
  void currency;
  void tradesCount;
  const [activeReportTab, setActiveReportTab] = useState<"weekly" | "monthly">("weekly");
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCSV = () => {
    playSound("click");
    setIsExporting(true);
    try {
      const headers = [
        "Date",
        "Discipline Score",
        "Strategy Adherence (25)",
        "Risk Management (25)",
        "Stop-Loss Discipline (15)",
        "No Overtrading (15)",
        "Psychology (10)",
        "Journaling (10)",
        "Recorded Emotion",
        "Rule Breaches",
        "Execution Verdict",
      ];

      const sampleRows = [
        ["2026-11-05", "86", "22", "24", "15", "12", "7", "6", "Focused", "0", "OPTIMAL"],
        ["2026-11-04", "88", "23", "25", "15", "13", "6", "6", "Confident", "0", "OPTIMAL"],
        ["2026-11-03", "72", "18", "19", "15", "8", "6", "6", "Neutral", "1", "ATTENTION"],
        ["2026-11-02", "91", "24", "25", "15", "14", "7", "6", "Focused", "0", "ELITE"],
        ["2026-10-31", "68", "16", "18", "10", "10", "8", "6", "Frustrated", "2", "TILT_PENALTY"],
      ];

      const csvContent =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...sampleRows.map((e) => e.join(","))].join("\n");

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `tradinglekha_discipline_audit_${new Date().toISOString().split("T")[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      playSound("success_save");
      toast.success("Discipline audit CSV downloaded successfully!");
    } catch {
      toast.error("Failed to export CSV");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Row */}
      <div className="p-6 sm:p-7 rounded-2xl border border-[#262926] bg-[#191A19] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#262926] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#13261a] text-[#4ade80] border border-[#1e3f2b]">
                <FileSpreadsheet size={18} strokeWidth={1.75} />
              </span>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#71717A]">
                Performance Audit &amp; Reporting
              </span>
            </div>
            <h3 className="text-xl font-black text-[#F4F4F2] tracking-tight">
              Weekly &amp; Monthly Discipline Reports
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Review your consistency trends across institutional score pillars and export audit records.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            {/* Magnetic Switcher: Weekly Review vs Monthly Consistency */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#141514] border border-[#262926] text-xs relative shrink-0">
              {[
                { id: "weekly", label: "Weekly Review", icon: <Calendar size={12} strokeWidth={1.75} /> },
                { id: "monthly", label: "Monthly Consistency", icon: <TrendingUp size={12} strokeWidth={1.75} /> },
              ].map((t) => {
                const isActive = activeReportTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playSound("click");
                      setActiveReportTab(t.id as "weekly" | "monthly");
                    }}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer select-none ${
                      isActive ? "text-[#F4F4F2]" : "text-[#71717A] hover:text-[#A1A1AA]"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="discipline-reports-active-tab-pill"
                        className="absolute inset-0 bg-[#191A19] rounded-lg border border-[#262926]"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      {t.icon}
                      <span>{t.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Export CSV Button */}
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F4F4F2] hover:bg-white text-[#0c0d0c] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download size={14} strokeWidth={1.75} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Report Overview Cards */}
        {activeReportTab === "weekly" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-5 rounded-xl bg-[#141514] border border-[#262926] hover:border-[#343834] space-y-2 transition-colors">
              <div className="flex items-center justify-between text-[#71717A] font-mono">
                <span className="text-[11px] font-bold uppercase tracking-wider">Weekly Score Average</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black font-mono text-[#F4F4F2]">84.8</span>
                <span className="text-xs font-mono text-[#4ade80] font-bold">+6.2 pts vs last week</span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] pt-1 leading-relaxed">
                Strategy and risk management scores closed in the elite tier across all 5 trading sessions.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#141514] border border-[#262926] hover:border-[#343834] space-y-2 transition-colors">
              <div className="flex items-center justify-between text-[#71717A] font-mono">
                <span className="text-[11px] font-bold uppercase tracking-wider">Rule Breaches This Week</span>
                <ShieldCheck size={13} strokeWidth={1.75} className="text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black font-mono text-[#F4F4F2]">1</span>
                <span className="text-xs text-[#71717A]">vs 4 last week (-75%)</span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] pt-1 leading-relaxed">
                Only 1 breach recorded (overtrading on Tuesday). Zero revenge trades logged.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#141514] border border-[#262926] hover:border-[#343834] space-y-2 transition-colors">
              <div className="flex items-center justify-between text-[#71717A] font-mono">
                <span className="text-[11px] font-bold uppercase tracking-wider">Disciplined Win Rate</span>
                <Award size={13} strokeWidth={1.75} className="text-cyan-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black font-mono text-[#4ade80]">76.4%</span>
                <span className="text-xs text-[#f87171] font-bold">vs 25% off-plan</span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] pt-1 leading-relaxed">
                Strict adherence to the 6 pillars produces a 3.1x edge over undisciplined setups.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-5 rounded-xl bg-[#141514] border border-[#262926] hover:border-[#343834] space-y-2 transition-colors">
              <div className="flex items-center justify-between text-[#71717A] font-mono">
                <span className="text-[11px] font-bold uppercase tracking-wider">Monthly Consistency Score</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black font-mono text-[#F4F4F2]">86.2</span>
                <span className="text-xs font-mono text-[#4ade80] font-bold">Top 12% in Community</span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] pt-1 leading-relaxed">
                22 trading days evaluated. 19 sessions passed all institutional risk bounds.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#141514] border border-[#262926] hover:border-[#343834] space-y-2 transition-colors">
              <div className="flex items-center justify-between text-[#71717A] font-mono">
                <span className="text-[11px] font-bold uppercase tracking-wider">Drawdown Control</span>
                <ShieldCheck size={13} strokeWidth={1.75} className="text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black font-mono text-[#4ade80]">100%</span>
                <span className="text-xs text-[#71717A]">within max risk</span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] pt-1 leading-relaxed">
                Hard stop loss was set on 100% of closed trades. Zero catastrophic rogue losses.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-[#141514] border border-[#262926] hover:border-[#343834] space-y-2 transition-colors">
              <div className="flex items-center justify-between text-[#71717A] font-mono">
                <span className="text-[11px] font-bold uppercase tracking-wider">Streak Milestone</span>
                <Flame size={13} strokeWidth={1.75} className="text-[#fbbf24]" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black font-mono text-[#fbbf24]">19 Days</span>
                <span className="text-xs text-[#71717A]">All-time record</span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] pt-1 leading-relaxed">
                Maintained 7+ consecutive disciplined sessions twice this month.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
