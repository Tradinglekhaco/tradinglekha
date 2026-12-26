"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Wallet,
  Building2,
  Binary,
  Coins,
  AtSign,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { PERSONA_AVATAR_LIST } from "@/lib/persona-palettes";
import { COUNTRIES, CountryOption } from "@/lib/countries";
import { CountryFlag } from "@/components/country-flag";

export type OnboardingStepKey =
  | "welcome"
  | "country"
  | "avatar"
  | "experience"
  | "markets"
  | "persona"
  | "ready";

const STEPS: { key: OnboardingStepKey; label: string }[] = [
  { key: "welcome", label: "Welcome" },
  { key: "country", label: "Country" },
  { key: "experience", label: "Experience" },
  { key: "markets", label: "Markets" },
  { key: "avatar", label: "Profile Icon" },
  { key: "persona", label: "Persona" },
  { key: "ready", label: "Ready" },
];

const EXPERIENCE_OPTIONS = [
  {
    id: "newbie",
    emoji: "🌱",
    title: "Less than 1 Year",
    desc: "Exploring strategies & risk basics",
  },
  {
    id: "climbing",
    emoji: "📈",
    title: "1 to 3 Years",
    desc: "Building consistent execution rules",
  },
  {
    id: "ninja",
    emoji: "⚡",
    title: "3 to 5 Years",
    desc: "Established track record & playbooks",
  },
  {
    id: "veteran",
    emoji: "🏆",
    title: "5+ Years",
    desc: "Full-time, fund, or prop trader",
  },
];

const MARKET_OPTIONS = [
  {
    id: "personal",
    title: "Personal Capital",
    desc: "Zerodha, Angel, IBKR, Groww",
    icon: Wallet,
  },
  {
    id: "prop",
    title: "Prop Firm Challenges",
    desc: "FTMO, Apex, TopStep evaluations",
    icon: Building2,
  },
  {
    id: "derivatives",
    title: "Futures & Options",
    desc: "Nifty, BankNifty, index & stock F&O",
    icon: Binary,
  },
  {
    id: "crypto_fx",
    title: "Crypto, Gold & Forex",
    desc: "Perps, XAUUSD & major FX pairs",
    icon: Coins,
  },
];

const SLIDE_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 28 : -28,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -28 : 28,
  }),
};

export function OnboardingStoryFlow({
  initialStep = "welcome",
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

  // Quiz & Profile State
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(COUNTRIES[0]);
  const [countrySearch, setCountrySearch] = useState("");
  const [experience, setExperience] = useState<string | null>(null);
  const [markets, setMarkets] = useState<string[]>(["personal"]);
  const [genderTab, setGenderTab] = useState<"male" | "female">("male");
  const [selectedAvatar, setSelectedAvatar] = useState<string>(
    `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(
      PERSONA_AVATAR_LIST[0]?.seed || "Felix"
    )}&backgroundColor=transparent`
  );
  const [username, setUsername] = useState("");
  const [headline, setHeadline] = useState("");
  const [saving, setSaving] = useState(false);

  const currentStep = STEPS[stepIdx];
  const progressPct = Math.round((stepIdx / (STEPS.length - 1)) * 100);

  const goToStep = (nextIdx: number) => {
    setDirection(nextIdx >= stepIdx ? 1 : -1);
    setStepIdx(nextIdx);
  };

  const syncClientAvatar = (url: string) => {
    if (typeof window === "undefined" || !url) return;
    try {
      const raw = localStorage.getItem("tradinglekha_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        localStorage.setItem("tradinglekha_user", JSON.stringify({ ...parsed, avatarUrl: url }));
      }
      window.dispatchEvent(new CustomEvent("userProfileUpdated", { detail: { avatarUrl: url } }));
    } catch {}
  };

  const finishOnboarding = async () => {
    const profilePayload: Record<string, any> = {};
    if (selectedAvatar) profilePayload.avatarUrl = selectedAvatar;
    if (selectedCountry?.code) {
      profilePayload.countryCode = selectedCountry.code;
      profilePayload.countryName = selectedCountry.name;
    }
    if (Object.keys(profilePayload).length > 0) {
      await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profilePayload),
      }).catch(() => {});
      if (selectedAvatar) syncClientAvatar(selectedAvatar);
    }
    router.refresh();
    window.location.assign("/dashboard?welcome=1");
  };

  const handleBack = () => {
    if (stepIdx > 0) goToStep(stepIdx - 1);
  };

  const handleSkip = () => {
    if (stepIdx < STEPS.length - 1) {
      goToStep(stepIdx + 1);
    } else {
      finishOnboarding();
    }
  };

  const handleContinueCountry = async () => {
    setSaving(true);
    try {
      await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countryCode: selectedCountry.code,
          countryName: selectedCountry.name,
        }),
      }).catch(() => {});
    } finally {
      setSaving(false);
      goToStep(stepIdx + 1);
    }
  };

  const handleSelectExperience = (id: string) => {
    setExperience(id);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("tradinglekha_onboarding_exp", id);
      } catch {}
    }
    setTimeout(() => goToStep(stepIdx + 1), 160);
  };

  const handleContinueMarkets = () => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("tradinglekha_onboarding_markets", JSON.stringify(markets));
      } catch {}
    }
    goToStep(stepIdx + 1);
  };

  const handleContinueAvatar = async () => {
    setSaving(true);
    try {
      if (selectedAvatar) {
        const res = await fetch("/api/user/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ avatarUrl: selectedAvatar }),
        });
        if (res.ok) {
          syncClientAvatar(selectedAvatar);
        }
      }
    } catch {
      // Non-blocking: finishOnboarding will retry saving selectedAvatar
    } finally {
      setSaving(false);
      goToStep(stepIdx + 1);
    }
  };

  const handleContinuePersona = async () => {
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
      goToStep(stepIdx + 1);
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

  const filteredAvatars = PERSONA_AVATAR_LIST.filter(
    (a) => a.gender === genderTab
  ).slice(0, 12);

  return (
    <div className="flex-1 w-full flex items-center justify-center bg-[#F3F1EC] dark:bg-[#0B0B0E] sm:px-6 sm:py-3 lg:px-8 relative overflow-x-clip">
      <div className="w-full max-w-[1380px] mx-auto flex items-center justify-center gap-6 xl:gap-10">
        {/* Left Desktop Images (balanced, staggered, responsive) */}
        <div className="hidden lg:flex flex-col gap-6 w-52 xl:w-64 shrink-0 select-none pointer-events-none">
          <div className="w-44 xl:w-52 self-end rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-lg -rotate-3 opacity-90">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/dashboard-light.png"
              alt="TradingLekha Dashboard"
              className="w-full aspect-[16/10] object-cover object-top block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/dashboard-dark.png"
              alt="TradingLekha Dashboard"
              className="w-full aspect-[16/10] object-cover object-top hidden dark:block"
            />
          </div>

          <div className="w-44 xl:w-52 self-start rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-lg rotate-2 opacity-90">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/trade-replay.png"
              alt="Trade Replay"
              className="w-full aspect-[16/10] object-cover object-center"
            />
          </div>
        </div>

        {/* Main Tactile Onboarding Card (Fits 100% inside viewport on mobile & desktop without hiding CTA) */}
        <div className="relative z-10 w-full h-[100dvh] sm:h-[min(640px,calc(100dvh-6.25rem))] sm:max-w-[450px] md:max-w-[470px] shrink-0 bg-[#F3F1EC] dark:bg-[#121216] text-zinc-900 dark:text-zinc-100 sm:rounded-[34px] flex flex-col justify-between overflow-hidden sm:border sm:border-black/[0.07] dark:sm:border-white/10 sm:shadow-[0_32px_90px_-24px_rgba(0,0,0,0.22)]">
        {/* Top Progress Header (Hidden on Welcome screen, just like reference) */}
        {currentStep.key !== "welcome" ? (
          <div className="shrink-0 px-5 sm:px-7 pt-5 sm:pt-6 pb-2 flex items-center gap-3.5">
            <button
              type="button"
              onClick={handleBack}
              className="p-1.5 -ml-1.5 rounded-full text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Go back"
            >
              <ArrowLeft size={18} />
            </button>

            {/* Thin Coral-Orange Progress Track */}
            <div className="flex-1 h-1 rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${Math.max(15, progressPct)}%` }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="h-full rounded-full bg-[#FF5A36]"
              />
            </div>

            <button
              type="button"
              onClick={handleSkip}
              className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Skip
            </button>
          </div>
        ) : (
          <div className="h-3 sm:h-4 shrink-0" />
        )}

        {/* Step Body */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden px-5 sm:px-7 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] sm:pb-6">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentStep.key}
              custom={direction}
              variants={SLIDE_VARIANTS}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 min-h-0 flex flex-col justify-between overflow-y-auto"
            >
              {/* STEP 0: WELCOME HERO (Peeking Site Cards + Bold Centered Copy) */}
              {currentStep.key === "welcome" && (
                <div className="flex-1 flex flex-col justify-between relative pt-4">
                  {/* Peeking Tilted TradingLekha Cards (using site's own images) */}
                  <div className="relative h-52 sm:h-56 w-full flex items-center justify-center">
                    {/* Left Card: Dashboard */}
                    <div className="absolute -left-6 sm:-left-4 top-6 w-40 sm:w-44 rounded-2xl overflow-hidden border-[3px] border-amber-200 dark:border-amber-500/40 bg-white dark:bg-zinc-900 shadow-lg -rotate-12">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/dashboard-light.png"
                        alt="TradingLekha Analytics"
                        className="w-full h-24 object-cover object-top block dark:hidden"
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/dashboard-dark.png"
                        alt="TradingLekha Analytics"
                        className="w-full h-24 object-cover object-top hidden dark:block"
                      />
                      <div className="px-2.5 py-1.5 text-[10px] font-bold text-zinc-700 dark:text-zinc-200">
                        Live Analytics
                      </div>
                    </div>

                    {/* Right Card: Discipline Tracker */}
                    <div className="absolute -right-6 sm:-right-4 top-0 w-44 sm:w-48 rounded-2xl overflow-hidden border-[3px] border-emerald-300 dark:border-emerald-500/40 bg-white dark:bg-zinc-900 shadow-xl rotate-12">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/discipline-board-light.png"
                        alt="Discipline Tracker"
                        className="w-full h-28 object-cover object-top block dark:hidden"
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/discipline-board-dark.png"
                        alt="Discipline Tracker"
                        className="w-full h-28 object-cover object-top hidden dark:block"
                      />
                      <div className="px-2.5 py-1.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                        Discipline Score
                      </div>
                    </div>

                    {/* Center-Bottom Mini Card: Trade Replay */}
                    <div className="relative z-10 mt-20 w-40 rounded-2xl overflow-hidden border-[3px] border-[#FF5A36]/60 bg-white dark:bg-zinc-900 shadow-xl -rotate-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/trade-replay.png"
                        alt="Trade Replay"
                        className="w-full h-20 object-cover object-center"
                      />
                      <div className="px-2.5 py-1 text-[10px] font-bold text-zinc-800 dark:text-zinc-100 flex items-center justify-between">
                        <span>Trade Replay</span>
                        <span className="text-[#FF5A36]">●</span>
                      </div>
                    </div>
                  </div>

                  {/* Center Brand + Headline */}
                  <div className="text-center space-y-3 my-auto py-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/logo.png?v=20261206"
                      alt="TradingLekha"
                      className="h-10 w-auto mx-auto object-contain block dark:hidden"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/logo1.png?v=20261206"
                      alt="TradingLekha"
                      className="h-10 w-auto mx-auto object-contain hidden dark:block"
                    />
                    <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-[1.1] text-zinc-900 dark:text-white">
                      Trade With
                      <br />
                      Discipline
                    </h1>
                    <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-xs mx-auto font-medium">
                      Journal every execution, eliminate tilt, and track your real edge.
                    </p>
                  </div>

                  {/* Bottom Solid Pill CTA */}
                  <div className="space-y-3 pt-2">
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="w-full py-3.5 px-6 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-lg hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      Get Started
                    </button>
                    <button
                      type="button"
                      onClick={finishOnboarding}
                      className="w-full text-center text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      Already set up?{" "}
                      <span className="text-[#FF5A36] font-semibold">Go to Dashboard</span>
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 1: COUNTRY SELECTION */}
              {currentStep.key === "country" && (
                <div className="flex-1 flex flex-col justify-between pt-4 min-h-0">
                  <div className="space-y-4 min-h-0 flex flex-col flex-1">
                    <div className="text-center space-y-1">
                      <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-tight">
                        Where are you
                        <br />
                        trading from?
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Your country flag appears on your profile.
                      </p>
                    </div>

                    <input
                      type="text"
                      value={countrySearch}
                      onChange={(e) => setCountrySearch(e.target.value)}
                      placeholder="Search country..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-zinc-900 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#FF5A36]/50"
                    />

                    <div className="flex-1 min-h-0 max-h-[260px] overflow-y-auto divide-y divide-zinc-200/70 dark:divide-white/10 pr-1 custom-scrollbar">
                      {COUNTRIES.filter((c) => {
                        const q = countrySearch.trim().toLowerCase();
                        return !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
                      }).map((c) => {
                        const active = selectedCountry.code === c.code;
                        return (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => setSelectedCountry(c)}
                            className="w-full py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04] px-1 rounded-lg cursor-pointer"
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <CountryFlag code={c.code} name={c.name} size="md" />
                              <span className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                                {c.name}
                              </span>
                            </span>
                            <span
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                active
                                  ? "border-[#FF5A36] bg-[#FF5A36]"
                                  : "border-zinc-300 dark:border-white/25 bg-transparent"
                              }`}
                            >
                              {active && <span className="w-2 h-2 rounded-full bg-white" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleContinueCountry}
                      className="w-full py-3.5 px-6 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-lg hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                    >
                      {!saving && <CountryFlag code={selectedCountry.code} name={selectedCountry.name} size="xs" />}
                      <span>{saving ? "Saving..." : `Continue with ${selectedCountry.name}`}</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: EXPERIENCE (Tactile White Pill Cards) */}
              {currentStep.key === "experience" && (
                <div className="flex-1 flex flex-col justify-between pt-4">
                  <div className="space-y-6">
                    <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-center leading-tight">
                      How long have you
                      <br />
                      been trading?
                    </h2>

                    <div className="space-y-2.5">
                      {EXPERIENCE_OPTIONS.map((opt) => {
                        const active = experience === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleSelectExperience(opt.id)}
                            className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-left border transition-all cursor-pointer active:scale-[0.99] ${
                              active
                                ? "bg-white dark:bg-zinc-900 border-[#FF5A36] ring-2 ring-[#FF5A36]/20 shadow-sm"
                                : "bg-white/95 dark:bg-zinc-900/80 border-black/[0.06] dark:border-white/10 hover:border-black/15 dark:hover:border-white/25 shadow-2xs"
                            }`}
                          >
                            <span className="text-xl shrink-0">{opt.emoji}</span>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-bold text-zinc-900 dark:text-white">
                                {opt.title}
                              </div>
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                {opt.desc}
                              </div>
                            </div>
                            {active && <Check size={16} className="text-[#FF5A36] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-5">
                    <button
                      type="button"
                      onClick={() => goToStep(stepIdx + 1)}
                      className="w-full py-3.5 px-6 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-md hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Continue</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: MARKETS */}
              {currentStep.key === "markets" && (
                <div className="flex-1 flex flex-col justify-between pt-4">
                  <div className="space-y-6">
                    <div className="text-center space-y-1">
                      <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-tight">
                        What markets do you
                        <br />
                        trade most?
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Select all that apply
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {MARKET_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        const selected = markets.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => toggleMarket(opt.id)}
                            className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-left border transition-all cursor-pointer active:scale-[0.99] ${
                              selected
                                ? "bg-white dark:bg-zinc-900 border-[#FF5A36] ring-2 ring-[#FF5A36]/20 shadow-sm"
                                : "bg-white/95 dark:bg-zinc-900/80 border-black/[0.06] dark:border-white/10 hover:border-black/15 dark:hover:border-white/25 shadow-2xs"
                            }`}
                          >
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                selected
                                  ? "bg-[#FF5A36]/15 text-[#FF5A36]"
                                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                              }`}
                            >
                              <Icon size={17} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-bold text-zinc-900 dark:text-white">
                                {opt.title}
                              </div>
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                {opt.desc}
                              </div>
                            </div>
                            <div
                              className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 ${
                                selected
                                  ? "bg-[#FF5A36] border-[#FF5A36] text-white"
                                  : "border-zinc-300 dark:border-zinc-700"
                              }`}
                            >
                              {selected && <Check size={12} strokeWidth={3} />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-5">
                    <button
                      type="button"
                      onClick={handleContinueMarkets}
                      className="w-full py-3.5 px-6 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-md hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Continue</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: PROFILE AVATAR */}
              {currentStep.key === "avatar" && (
                <div className="flex-1 flex flex-col justify-between pt-3">
                  <div className="space-y-4">
                    <div className="text-center space-y-1">
                      <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-tight">
                        Pick your trader avatar
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Shown on your journal &amp; Persona card
                      </p>
                    </div>

                    {/* Selected Avatar Preview */}
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-20 h-20 rounded-full p-1 bg-white dark:bg-zinc-900 border-2 border-[#FF5A36] shadow-md overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={selectedAvatar}
                          alt="Selected Avatar"
                          className="w-full h-full rounded-full object-cover"
                        />
                      </div>

                      <div className="inline-flex p-1 rounded-full bg-black/5 dark:bg-white/10">
                        {(["male", "female"] as const).map((tab) => (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setGenderTab(tab)}
                            className={`px-4 py-1 rounded-full text-xs font-bold capitalize transition-all cursor-pointer ${
                              genderTab === tab
                                ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-xs"
                                : "text-zinc-500 dark:text-zinc-400"
                            }`}
                          >
                            {tab}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Avatar Grid */}
                    <div className="grid grid-cols-6 gap-2 bg-white/80 dark:bg-zinc-900/70 p-3 rounded-2xl border border-black/[0.06] dark:border-white/10">
                      {filteredAvatars.map((item) => {
                        const url = `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(
                          item.seed
                        )}&backgroundColor=transparent`;
                        const isSelected = selectedAvatar === url;
                        return (
                          <button
                            key={item.seed}
                            type="button"
                            onClick={() => setSelectedAvatar(url)}
                            className={`aspect-square rounded-full overflow-hidden border-2 transition-all cursor-pointer bg-[#F3F1EC] dark:bg-zinc-800 ${
                              isSelected
                                ? "border-[#FF5A36] scale-105 ring-2 ring-[#FF5A36]/25"
                                : "border-transparent hover:border-zinc-300 dark:hover:border-zinc-600"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={item.seed}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleContinueAvatar}
                      className="w-full py-3.5 px-6 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-md hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      <span>{saving ? "Saving..." : "Continue"}</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: PERSONA HANDLE */}
              {currentStep.key === "persona" && (
                <div className="flex-1 flex flex-col justify-between pt-4">
                  <div className="space-y-5">
                    <div className="text-center space-y-1">
                      <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-tight">
                        Claim your Persona
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Shareable stats &amp; discipline card at tradinglekha.com/@handle
                      </p>
                    </div>

                    {/* Mini Live Persona Preview */}
                    <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.06] dark:border-white/10 shadow-xs flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-full overflow-hidden border border-black/10 dark:border-white/15 shrink-0 bg-[#F3F1EC] dark:bg-zinc-800">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={selectedAvatar}
                          alt="Persona Avatar"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                          @{username.trim().toLowerCase().replace(/^@+/, "") || "your_handle"}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                          {headline.trim() || "Disciplined Trader on TradingLekha"}
                        </div>
                      </div>
                      <Sparkles size={16} className="text-[#FF5A36] shrink-0" />
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                          Username Handle
                        </label>
                        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-white/15">
                          <AtSign size={15} className="text-zinc-400 shrink-0" />
                          <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="nifty_scalper"
                            className="flex-1 min-w-0 bg-transparent text-sm font-medium outline-none text-zinc-900 dark:text-white placeholder:text-zinc-400"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                          Trading Bio / Headline (Optional)
                        </label>
                        <input
                          type="text"
                          value={headline}
                          onChange={(e) => setHeadline(e.target.value)}
                          placeholder="Price action & strict 1% risk per trade"
                          className="w-full px-3.5 py-2.5 rounded-2xl bg-white dark:bg-zinc-900 border border-black/[0.08] dark:border-white/15 text-sm font-medium outline-none text-zinc-900 dark:text-white placeholder:text-zinc-400"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleContinuePersona}
                      className="w-full py-3.5 px-6 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-md hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      <span>{saving ? "Saving..." : "Continue"}</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 5: READY / LAUNCH (Fanned Site Cards + Enter Dashboard) */}
              {currentStep.key === "ready" && (
                <div className="flex-1 flex flex-col justify-between pt-4">
                  <div className="text-center space-y-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FF5A36]/10 text-[#FF5A36]">
                      All Set
                    </span>
                    <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-tight">
                      Your TradingLekha
                      <br />
                      journal is ready
                    </h2>
                  </div>

                  {/* Fanned Stack of Site Cards (using only site's own images) */}
                  <div className="relative h-56 flex items-center justify-center my-4">
                    <div className="absolute left-2 sm:left-5 w-44 rounded-2xl overflow-hidden border-[3px] border-white dark:border-zinc-800 shadow-lg -rotate-12 bg-white dark:bg-zinc-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/dashboard-light.png"
                        alt="Dashboard"
                        className="w-full h-28 object-cover object-top block dark:hidden"
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/dashboard-dark.png"
                        alt="Dashboard"
                        className="w-full h-28 object-cover object-top hidden dark:block"
                      />
                    </div>
                    <div className="absolute right-2 sm:right-5 w-44 rounded-2xl overflow-hidden border-[3px] border-white dark:border-zinc-800 shadow-lg rotate-12 bg-white dark:bg-zinc-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/trade-replay.png"
                        alt="Trade Replay"
                        className="w-full h-28 object-cover object-center"
                      />
                    </div>
                    <div className="relative z-10 w-48 rounded-2xl overflow-hidden border-[3px] border-emerald-400 dark:border-emerald-500/60 shadow-2xl bg-white dark:bg-zinc-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/discipline-board-light.png"
                        alt="Discipline Tracker"
                        className="w-full h-32 object-cover object-top block dark:hidden"
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/discipline-board-dark.png"
                        alt="Discipline Tracker"
                        className="w-full h-32 object-cover object-top hidden dark:block"
                      />
                      <div className="px-3 py-2 text-[11px] font-bold text-center text-zinc-900 dark:text-white">
                        6-Pillar Discipline Tracker
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={finishOnboarding}
                      className="w-full py-3.5 px-6 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-lg hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Enter Dashboard</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

        {/* Right Desktop Images (balanced, staggered, responsive) */}
        <div className="hidden lg:flex flex-col gap-6 w-52 xl:w-64 shrink-0 select-none pointer-events-none">
          <div className="w-44 xl:w-52 self-start rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-lg rotate-3 opacity-90">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/discipline-board-light.png"
              alt="Discipline Tracker"
              className="w-full aspect-[16/10] object-cover object-top block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/discipline-board-dark.png"
              alt="Discipline Tracker"
              className="w-full aspect-[16/10] object-cover object-top hidden dark:block"
            />
          </div>

          <div className="w-44 xl:w-52 self-end rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 shadow-lg -rotate-2 opacity-90">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/dashboard-light.png"
              alt="Performance Analytics"
              className="w-full aspect-[16/10] object-cover object-bottom block dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/dashboard-dark.png"
              alt="Performance Analytics"
              className="w-full aspect-[16/10] object-cover object-bottom hidden dark:block"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
