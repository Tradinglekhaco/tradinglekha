"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  TrendingUp,
  Wallet,
  Building2,
  Binary,
  Coins,
  Sparkles,
  AtSign,
} from "lucide-react";
import { toast } from "sonner";
import { PERSONA_AVATAR_LIST } from "@/lib/persona-palettes";
import { Logo } from "@/components/logo";

export type OnboardingStepKey = "avatar" | "experience" | "markets" | "persona";

const STEPS: { key: OnboardingStepKey; label: string }[] = [
  { key: "avatar", label: "Profile Icon" },
  { key: "experience", label: "Experience" },
  { key: "markets", label: "Markets" },
  { key: "persona", label: "Persona" },
];

const EXPERIENCE_OPTIONS = [
  { id: "newbie", title: "Less than 1 Year", desc: "Exploring strategies & risk basics", tag: "Novice" },
  { id: "climbing", title: "1 to 3 Years", desc: "Building consistent execution rules", tag: "Intermediate" },
  { id: "ninja", title: "3 to 5 Years", desc: "Established track record & playbooks", tag: "Advanced" },
  { id: "veteran", title: "5+ Years", desc: "Full-time, fund, or prop trader", tag: "Veteran" },
];

const MARKET_OPTIONS = [
  { id: "personal", title: "Personal Capital", desc: "Zerodha, Angel, IBKR, Groww", icon: Wallet },
  { id: "prop", title: "Prop Firm Challenges", desc: "FTMO, Apex, TopStep evaluations", icon: Building2 },
  { id: "derivatives", title: "Futures, Options & Binary", desc: "Index options, futures & binary", icon: Binary },
  { id: "crypto_fx", title: "Crypto & Forex", desc: "Perps & major FX currency pairs", icon: Coins },
];

const STORY_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 32 : -32,
    scale: 0.98,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -32 : 32,
    scale: 0.98,
  }),
};

export function OnboardingStoryFlow({
  initialStep = "avatar",
}: {
  initialStep?: OnboardingStepKey;
}) {
  const router = useRouter();
  const initialIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === initialStep)
  );

  const [stepIdx, setStepIdx] = useState(initialIdx);
  const [direction, setDirection] = useState(1);

  // Step 1: Profile Icon
  const [genderTab, setGenderTab] = useState<"male" | "female">("male");
  const [selectedAvatar, setSelectedAvatar] = useState<string>(
    `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(PERSONA_AVATAR_LIST[0]?.seed || "Felix")}`
  );

  // Step 2: Experience
  const [experience, setExperience] = useState<string | null>(null);

  // Step 3: Markets
  const [markets, setMarkets] = useState<string[]>(["personal"]);

  // Step 4: Persona
  const [username, setUsername] = useState("");
  const [headline, setHeadline] = useState("");
  const [saving, setSaving] = useState(false);

  const currentStep = STEPS[stepIdx];
  const isDarkCard = stepIdx === 0 || stepIdx === 3;

  const goToStep = (nextIdx: number) => {
    setDirection(nextIdx >= stepIdx ? 1 : -1);
    setStepIdx(nextIdx);
  };

  const finishOnboarding = () => {
    router.push("/dashboard?welcome=1");
  };

  const handleSkip = () => {
    if (stepIdx < STEPS.length - 1) {
      goToStep(stepIdx + 1);
    } else {
      finishOnboarding();
    }
  };

  const handleBack = () => {
    if (stepIdx > 0) {
      goToStep(stepIdx - 1);
    }
  };

  const handleContinueAvatar = async () => {
    setSaving(true);
    try {
      if (selectedAvatar) {
        await fetch("/api/user/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ avatarUrl: selectedAvatar }),
        }).catch(() => {});
      }
    } finally {
      setSaving(false);
      goToStep(1);
    }
  };

  const handleContinueExperience = () => {
    if (typeof window !== "undefined" && experience) {
      try {
        localStorage.setItem("tradinglekha_onboarding_exp", experience);
      } catch {}
    }
    goToStep(2);
  };

  const handleContinueMarkets = () => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("tradinglekha_onboarding_markets", JSON.stringify(markets));
      } catch {}
    }
    goToStep(3);
  };

  const handleFinishPersona = async () => {
    const clean = username.trim().toLowerCase().replace(/^@+/, "");
    if (clean && !/^[a-z0-9_]{3,24}$/.test(clean)) {
      toast.error("Username must be 3–24 characters (letters, numbers, underscores).");
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, any> = {};
      if (selectedAvatar) payload.avatarUrl = selectedAvatar;
      if (clean) {
        payload.username = clean;
        payload.publicProfileConfig = {
          enabled: true,
          headline: headline.trim() || "Disciplined Trader on TradingLekha",
          theme: "swiss-paper",
          showPnl: true,
          showWinRate: true,
          showProfitFactor: true,
          showDiscipline: true,
          showTrades: true,
        };
      }

      if (Object.keys(payload).length > 0) {
        const res = await fetch("/api/user/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          throw new Error(json.error || "Could not save profile");
        }
      }
      toast.success("Welcome to TradingLekha!");
      finishOnboarding();
    } catch (err: any) {
      toast.error(err.message || "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  const toggleMarket = (id: string) => {
    setMarkets((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center sm:p-6 bg-zinc-950/5 dark:bg-zinc-950">
      {/* Story Card Container: Full-screen on mobile, crisp story frame on desktop */}
      <div
        className={`relative w-full min-h-[100dvh] sm:min-h-[680px] sm:max-h-[760px] sm:max-w-[440px] sm:rounded-[34px] flex flex-col justify-between p-5 sm:p-6 transition-colors duration-500 overflow-hidden sm:border sm:shadow-[0_28px_80px_-20px_rgba(0,0,0,0.35)] ${
          isDarkCard
            ? "bg-[#0c1713] text-white sm:border-white/10"
            : "bg-[#f6f4ee] text-zinc-900 sm:border-black/10"
        }`}
      >
        {/* Top Story Progress Bars & Header */}
        <div className="relative z-10 space-y-3.5">
          {/* Segmented Progress Bars */}
          <div className="grid grid-cols-4 gap-1.5">
            {STEPS.map((s, idx) => {
              const isPast = idx < stepIdx;
              const isActive = idx === stepIdx;
              return (
                <div
                  key={s.key}
                  className={`h-1 rounded-full overflow-hidden ${
                    isDarkCard ? "bg-white/20" : "bg-black/15"
                  }`}
                >
                  <motion.div
                    initial={false}
                    animate={{ width: isPast || isActive ? "100%" : "0%" }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full rounded-full ${
                      isDarkCard ? "bg-[#c8f169]" : "bg-zinc-900"
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Header Bar: Brand + Step Pill + Back/Skip */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {stepIdx > 0 && (
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="Previous step"
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    isDarkCard
                      ? "hover:bg-white/10 text-white/80"
                      : "hover:bg-black/5 text-zinc-700"
                  }`}
                >
                  <ArrowLeft size={16} />
                </button>
              )}
              <Logo className="h-5 w-auto" />
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  isDarkCard
                    ? "bg-white/10 text-white/80"
                    : "bg-black/5 text-zinc-700"
                }`}
              >
                {stepIdx + 1}/{STEPS.length} · {currentStep.label}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSkip}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                isDarkCard
                  ? "text-white/75 hover:text-white hover:bg-white/10"
                  : "text-zinc-600 hover:text-zinc-950 hover:bg-black/5"
              }`}
            >
              Skip
            </button>
          </div>
        </div>

        {/* Animated Step Body */}
        <div className="relative z-10 flex-1 flex flex-col justify-center py-5 overflow-y-auto no-scrollbar">
          <AnimatePresence mode="wait" custom={direction}>
            {currentStep.key === "avatar" && (
              <motion.div
                key="step-avatar"
                custom={direction}
                variants={STORY_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="space-y-1.5">
                  <h1 className="text-3xl sm:text-[34px] font-bold tracking-tight leading-[1.08]">
                    Pick your trader icon.
                  </h1>
                  <p className="text-sm text-white/70">
                    Choose an avatar for your dashboard and public persona.
                  </p>
                </div>

                {/* Selected Avatar Preview + Gender Switcher */}
                <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-white/5 border border-white/10">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedAvatar}
                      alt="Selected Avatar"
                      className="w-14 h-14 rounded-full bg-white/10 border-2 border-[#c8f169] object-cover"
                    />
                    <div>
                      <div className="text-xs font-bold text-[#c8f169] uppercase tracking-wider">
                        Selected
                      </div>
                      <div className="text-sm font-medium text-white/90">
                        Profile Avatar
                      </div>
                    </div>
                  </div>

                  <div className="flex p-1 rounded-full bg-white/10 border border-white/10 text-xs">
                    {(["male", "female"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGenderTab(g)}
                        className={`px-3 py-1 rounded-full font-semibold capitalize transition-colors cursor-pointer ${
                          genderTab === g
                            ? "bg-[#c8f169] text-zinc-950"
                            : "text-white/75 hover:text-white"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Avatar Grid */}
                <div className="grid grid-cols-4 gap-2.5 max-h-[240px] overflow-y-auto pr-1">
                  {PERSONA_AVATAR_LIST.filter((a) => a.gender === genderTab)
                    .slice(0, 12)
                    .map((av) => {
                      const url = `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(
                        av.seed
                      )}${av.gender === "female" ? "&beardProbability=0" : ""}`;
                      const isSelected = selectedAvatar === url;
                      return (
                        <button
                          key={av.seed}
                          type="button"
                          onClick={() => setSelectedAvatar(url)}
                          className={`relative rounded-2xl p-1.5 border transition-all cursor-pointer ${
                            isSelected
                              ? "border-[#c8f169] bg-white/15 scale-[1.03]"
                              : "border-white/10 bg-white/5 hover:border-white/30"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={url}
                            alt={av.name}
                            className="w-full aspect-square rounded-xl object-cover"
                          />
                          {isSelected && (
                            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#c8f169] text-zinc-950 flex items-center justify-center shadow">
                              <Check size={12} strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </motion.div>
            )}

            {currentStep.key === "experience" && (
              <motion.div
                key="step-experience"
                custom={direction}
                variants={STORY_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="space-y-1.5">
                  <h1 className="text-3xl sm:text-[34px] font-bold tracking-tight leading-[1.08] text-zinc-900">
                    How long have you been trading?
                  </h1>
                  <p className="text-sm text-zinc-600">
                    We calibrate your risk benchmarks around your stage.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {EXPERIENCE_OPTIONS.map((opt) => {
                    const isSelected = experience === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setExperience(opt.id)}
                        className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                            : "border-black/10 bg-white text-zinc-900 hover:border-black/25"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isSelected
                                ? "bg-[#c8f169] text-zinc-950"
                                : "bg-zinc-100 text-zinc-600"
                            }`}
                          >
                            {isSelected ? <Check size={16} /> : <TrendingUp size={16} />}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">{opt.title}</div>
                            <div
                              className={`text-xs truncate ${
                                isSelected ? "text-white/75" : "text-zinc-500"
                              }`}
                            >
                              {opt.desc}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ml-2 ${
                            isSelected
                              ? "bg-white/15 text-[#c8f169]"
                              : "bg-zinc-100 text-zinc-600"
                          }`}
                        >
                          {opt.tag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {currentStep.key === "markets" && (
              <motion.div
                key="step-markets"
                custom={direction}
                variants={STORY_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="space-y-1.5">
                  <h1 className="text-3xl sm:text-[34px] font-bold tracking-tight leading-[1.08] text-zinc-900">
                    What do you trade?
                  </h1>
                  <p className="text-sm text-zinc-600">
                    Select all that apply—separate profiles stay isolated.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {MARKET_OPTIONS.map((opt) => {
                    const isSelected = markets.includes(opt.id);
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleMarket(opt.id)}
                        className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                            : "border-black/10 bg-white text-zinc-900 hover:border-black/25"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isSelected
                                ? "bg-[#c8f169] text-zinc-950"
                                : "bg-zinc-100 text-zinc-600"
                            }`}
                          >
                            <Icon size={16} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold truncate">{opt.title}</div>
                            <div
                              className={`text-xs truncate ${
                                isSelected ? "text-white/75" : "text-zinc-500"
                              }`}
                            >
                              {opt.desc}
                            </div>
                          </div>
                        </div>

                        <div
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ml-2 ${
                            isSelected
                              ? "bg-[#c8f169] border-[#c8f169] text-zinc-950"
                              : "border-zinc-300"
                          }`}
                        >
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {currentStep.key === "persona" && (
              <motion.div
                key="step-persona"
                custom={direction}
                variants={STORY_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[#c8f169] text-[11px] font-semibold">
                    <Sparkles size={12} />
                    <span>Final Step</span>
                  </div>
                  <h1 className="text-3xl sm:text-[34px] font-bold tracking-tight leading-[1.08]">
                    Claim your handle.
                  </h1>
                  <p className="text-sm text-white/70">
                    Share your verified TradingLekha Persona, or skip and set it up later.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-white/80 block">
                      Username (Optional)
                    </label>
                    <div className="relative flex items-center">
                      <AtSign size={15} className="absolute left-3.5 text-white/50" />
                      <input
                        type="text"
                        value={username}
                        onChange={(e) =>
                          setUsername(
                            e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24)
                          )
                        }
                        placeholder="vivektrades"
                        className="w-full h-11 pl-9 pr-4 rounded-xl bg-white/10 border border-white/15 text-sm font-mono text-white placeholder:text-white/40 outline-none focus:border-[#c8f169]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-white/80 block">
                      Trading Headline (Optional)
                    </label>
                    <input
                      type="text"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="e.g. Systematic Breakout & Risk Trader"
                      className="w-full h-11 px-3.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-white/40 outline-none focus:border-[#c8f169]"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom CTA Footer */}
        <div className="relative z-10 pt-3">
          {currentStep.key === "avatar" && (
            <button
              type="button"
              disabled={saving}
              onClick={handleContinueAvatar}
              className="w-full py-3.5 px-6 rounded-full bg-[#c8f169] hover:bg-[#d4f781] text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
            >
              <span>{saving ? "Saving..." : "Continue"}</span>
              <ArrowRight size={16} />
            </button>
          )}

          {currentStep.key === "experience" && (
            <button
              type="button"
              onClick={handleContinueExperience}
              className="w-full py-3.5 px-6 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight size={16} />
            </button>
          )}

          {currentStep.key === "markets" && (
            <button
              type="button"
              onClick={handleContinueMarkets}
              className="w-full py-3.5 px-6 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight size={16} />
            </button>
          )}

          {currentStep.key === "persona" && (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinishPersona}
              className="w-full py-3.5 px-6 rounded-full bg-[#c8f169] hover:bg-[#d4f781] text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
            >
              <span>{saving ? "Saving..." : "Enter Dashboard"}</span>
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
