"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight, Globe } from "lucide-react";
import { toast } from "sonner";
import { LivePersonaBackground } from "@/components/live-persona-backgrounds";

export default function OnboardingPersonaPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [headline, setHeadline] = useState("");
  const [theme, setTheme] = useState("aurora-silk");
  const [saving, setSaving] = useState(false);

  const handleSaveRightNow = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = username.trim().toLowerCase().replace(/^@+/, "");
    if (!/^[a-z0-9_]{3,24}$/.test(clean)) {
      toast.error("Enter a 3–24 character username (letters, numbers, underscores).");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: clean,
          publicProfileConfig: {
            enabled: true,
            headline: headline.trim() || "Disciplined Trader on TradingLekha",
            theme,
            showPnl: true,
            showWinRate: true,
            showProfitFactor: true,
            showDiscipline: true,
            showTrades: true,
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to save persona");
      toast.success(`Your Persona /@${clean} is ready!`);
      router.push("/dashboard?welcome=1");
    } catch (err: any) {
      toast.error(err.message || "Could not save persona");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 relative flex flex-col items-center justify-center px-4 sm:px-6 py-8 overflow-hidden">
      <LivePersonaBackground theme={theme} />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-lg rounded-3xl border border-border bg-card/85 backdrop-blur-xl p-6 sm:p-8 shadow-2xl space-y-5"
      >
        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto">
            <Globe size={20} />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            Create Your Trader Persona
          </h1>
          <p className="text-xs text-muted-foreground">
            Claim your unique <span className="font-mono text-foreground">/@username</span> page to share your verified stats — or skip for now.
          </p>
        </div>

        <form onSubmit={handleSaveRightNow} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Unique Username</label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-sm font-bold text-muted-foreground">@</span>
              <input
                type="text"
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24))
                }
                placeholder="vivektrades"
                className="w-full h-11 pl-8 pr-4 rounded-xl border border-border bg-secondary/50 text-sm font-mono text-foreground outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">Trading Headline (Optional)</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Systematic Breakout & Risk Trader"
              className="w-full h-11 px-3.5 rounded-xl border border-border bg-secondary/50 text-sm text-foreground outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Sparkles size={13} className="text-emerald-500" />
              Live Background Style
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "aurora-silk", label: "Aurora Silk" },
                { id: "dot-spotlight", label: "Dot Spotlight" },
                { id: "constellation", label: "Constellation" },
                { id: "swiss-paper", label: "Swiss Paper" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    theme === t.id
                      ? "border-emerald-500 bg-emerald-500/10 text-foreground font-bold"
                      : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => router.push("/dashboard?welcome=1")}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-semibold text-foreground cursor-pointer"
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
            >
              <span>{saving ? "Saving..." : "Right now — Save & Continue"}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
