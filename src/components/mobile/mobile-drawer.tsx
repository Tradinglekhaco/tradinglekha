"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { PremiumFeatureModal } from "@/components/premium-feature-modal";
import {
  LayoutDashboard,
  BarChart3,
  Calendar as CalendarIcon,
  BookOpen,
  TrendingUp,
  Image as ImageIcon,
  FileText,
  PlayCircle,
  Target,
  Trophy,
  GraduationCap,
  Settings,
  HelpCircle,
  CreditCard,
  LogOut,
  ChevronDown,
  Check,
  Plus,
  Volume2,
  VolumeX,
  X,
  Lock,
  Crown,
  ShieldCheck,
  Pencil,
  Clock,
  Sparkles,
  ArrowUpRight,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { PlanBadge, ProDiamondIcon } from "@/components/plan-identifier";
import {
  getUserProfiles,
  syncUserProfilesFromApi,
  UserProfileAccount,
  ProfileTier,
  renameAccount,
} from "@/lib/trade-accounts";
import { performLogout } from "@/lib/auth-client";
import { getActiveCurrency, getCurrencyBreakdown } from "@/lib/currency";
import { dedupedFetch, invalidateClientCache } from "@/lib/client-cache";
import { useSound } from "@/hooks/use-sound";
import { playSound } from "@/lib/sound";
import { drawerVariants, scrimVariants } from "@/lib/motion";

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
}

export function MobileDrawer({
  isOpen,
  onClose,
  user,
}: MobileDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { soundEnabled, toggleSound } = useSound();
  const [isAccountsExpanded, setIsAccountsExpanded] = useState(false);
  const [isUpgradeExpanded, setIsUpgradeExpanded] = useState(false);
  const [expiryInfo, setExpiryInfo] = useState<{ daysUntilExpiry: number | null; renewalUrgent: boolean; isGracePeriod: boolean } | null>(null);
  const [dismissedExpiryBanner, setDismissedExpiryBanner] = useState(false);
  const [profiles, setProfiles] = useState<UserProfileAccount[]>([]);
  const [activeAccountId, setActiveAccountId] = useState("profile_1");
  const [displayCurrency, setDisplayCurrency] = useState<"USD" | "INR">("USD");
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    dedupedFetch<any>("/api/jobs/data-retention", {
      cacheTtlMs: 2 * 60 * 1000,
      tags: ["subscription", "retention"],
      silent401: true,
    })
      .then((res) => {
        if (res && typeof res === "object" && "tier" in res) {
          setExpiryInfo({
            daysUntilExpiry: res.daysUntilExpiry ?? null,
            renewalUrgent: Boolean(res.renewalUrgent),
            isGracePeriod: Boolean(res.isGracePeriod),
          });
          if (res.renewalBannerDismissed) {
            setDismissedExpiryBanner(true);
          }
        }
      })
      .catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    const onDismissed = () => setDismissedExpiryBanner(true);
    window.addEventListener("renewalBannerDismissed", onDismissed);
    return () => window.removeEventListener("renewalBannerDismissed", onDismissed);
  }, []);

  useEffect(() => {
    const syncCurr = () => setDisplayCurrency(getActiveCurrency());
    syncCurr();
    window.addEventListener("currencyChanged", syncCurr);
    window.addEventListener("accountChanged", syncCurr);
    return () => {
      window.removeEventListener("currencyChanged", syncCurr);
      window.removeEventListener("accountChanged", syncCurr);
    };
  }, [isOpen]);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Rename account state
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState("Additional Trading Accounts");

  // Resolve tier strictly based on subscription
  const resolvedTier: ProfileTier =
    user?.tier ||
    (typeof window !== "undefined" &&
    (document.cookie.includes("mock_tier=premium") ||
      localStorage.getItem("tradinglekha_tier") === "premium")
      ? "premium"
      : user?.isPro ||
        (typeof window !== "undefined" &&
          (document.cookie.includes("mock_pro=true") ||
            localStorage.getItem("tradinglekha_tier") === "pro"))
      ? "pro"
      : "basic");

  const isProOrPremium = resolvedTier === "pro" || resolvedTier === "premium";
  const maxAllowedSlots = resolvedTier === "premium" ? 3 : resolvedTier === "pro" ? 2 : 1;
  const activeSlotsCount = profiles.filter((p) => !p.isReadOnly && p.slotNumber <= maxAllowedSlots).length;

  // Sync available user profiles and active account
  useEffect(() => {
    const loadAndVerify = () => {
      if (typeof window !== "undefined") {
        const p = getUserProfiles();
        setProfiles(p);
        const rawActive = localStorage.getItem("tradinglekha_active_account") || "profile_1";
        const normalizedActive = rawActive === "main" ? "profile_1" : rawActive;
        const existsInProfiles =
          normalizedActive === "profile_1" || p.some((prof) => prof.id === normalizedActive);
        if (existsInProfiles) {
          setActiveAccountId(normalizedActive);
        } else {
          setActiveAccountId("profile_1");
          localStorage.setItem("tradinglekha_active_account", "profile_1");
        }
      }
    };

    loadAndVerify();

    if (typeof window !== "undefined") {
      syncUserProfilesFromApi().then((synced) => {
        if (Array.isArray(synced)) {
          setProfiles(synced);
        }
      });
    }

    const handleSync = () => {
      loadAndVerify();
    };

    window.addEventListener("accountProfilesUpdated", handleSync);
    window.addEventListener("accountChanged", handleSync);
    return () => {
      window.removeEventListener("accountProfilesUpdated", handleSync);
      window.removeEventListener("accountChanged", handleSync);
    };
  }, [isOpen, maxAllowedSlots]);

  const handleStartRename = (e: React.MouseEvent, prof: UserProfileAccount) => {
    e.stopPropagation();
    if (prof.canRename === false && (prof.daysRemaining || 0) > 0) {
      toast.info(
        `Account name is locked for 90 days to preserve trade journal consistency. Next rename available in ${prof.daysRemaining} days.`
      );
      return;
    }
    setEditingSlot(prof.slotNumber);
    setRenameValue(prof.name);
  };

  const handleSaveRename = async (e: React.FormEvent | React.MouseEvent, slotNumber: 1 | 2 | 3) => {
    e.stopPropagation();
    e.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed) return;

    setIsRenaming(true);
    const result = await renameAccount(slotNumber, trimmed);
    setIsRenaming(false);

    if (!result.success) {
      toast.error(result.error || "Failed to rename account.");
      const fresh = getUserProfiles();
      setProfiles(fresh);
      return;
    }

    setEditingSlot(null);
    toast.success(`Account renamed to "${trimmed}". Next change available in 90 days.`);
    const fresh = getUserProfiles();
    setProfiles(fresh);
    window.dispatchEvent(new CustomEvent("accountProfilesUpdated"));
  };

  // Lock body scroll and handle Escape key
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        playSound("drawer_close");
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const activeProfile =
    profiles.find((p) => p.id === activeAccountId) || profiles[0] || {
      id: "profile_1",
      name: "Primary Profile",
      currency: "USD",
      marketType: "Global Multi-Asset",
    };

  const handleSelectAccount = (acc: UserProfileAccount) => {
    playSound("click");
    const isReadOnly = Boolean(acc.isReadOnly) || acc.slotNumber > maxAllowedSlots;
    setActiveAccountId(acc.id);
    setIsAccountsExpanded(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("tradinglekha_active_account", acc.id);
      window.dispatchEvent(new CustomEvent("accountChanged", { detail: { ...acc, isReadOnly } }));
    }
    if (isReadOnly) {
      toast.info(`${acc.name} is in Read-Only mode on your current plan. Upgrade to add or edit trades.`);
    }
  };

  const handleNavClick = (href: string) => {
    playSound("click");
    onClose();
  };

  const navSections = [
    {
      title: "Core Trading",
      items: [
        {
          href: "/dashboard",
          icon: <LayoutDashboard size={18} />,
          label: "Dashboard",
          active: pathname === "/dashboard",
        },
        {
          href: "/dashboard/analytics",
          icon: <BarChart3 size={18} />,
          label: "Analytics",
          active: pathname === "/dashboard/analytics",
          isPro: true,
        },
        {
          href: "/dashboard/calendar",
          icon: <CalendarIcon size={18} />,
          label: "Calendar",
          active: pathname === "/dashboard/calendar",
        },
        {
          href: "/dashboard/journal",
          icon: <TrendingUp size={18} />,
          label: "Trade Logs",
          active: pathname === "/dashboard/journal",
        },
      ],
    },
    {
      title: "Strategy & Edge",
      items: [
        {
          href: "/dashboard/playbook",
          icon: <BookOpen size={18} />,
          label: "Playbook",
          active: pathname === "/dashboard/playbook",
        },
        {
          href: "/dashboard/notes",
          icon: <FileText size={18} />,
          label: "Study",
          active: pathname === "/dashboard/notes",
        },
        {
          href: "/dashboard/screenshots",
          icon: <ImageIcon size={18} />,
          label: "Screenshots",
          active: pathname === "/dashboard/screenshots",
        },
        {
          href: "/dashboard/replay",
          icon: <PlayCircle size={18} />,
          label: "Trade Replay",
          active: pathname === "/dashboard/replay",
          badge: "SOON",
        },
      ],
    },
    {
      title: "Performance & Habit",
      items: [
        {
          href: "/dashboard/discipline-board",
          icon: <Target size={18} />,
          label: "Discipline Tracker",
          active: pathname === "/dashboard/discipline-board",
          showLock: true,
        },
        {
          href: "/dashboard/leaderboard",
          icon: <Trophy size={18} />,
          label: "Leaderboard",
          active: pathname === "/dashboard/leaderboard",
          showStar: true,
        },
        {
          href: "/dashboard/coach",
          icon: <GraduationCap size={18} />,
          label: "Coach",
          active: pathname === "/dashboard/coach",
          badge: "SOON",
        },
      ],
    },
  ];

  return (
    <>
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Menu"
          className="fixed inset-0 z-50 flex md:hidden"
        >
          {/* Backdrop Scrim */}
          <motion.div
            variants={scrimVariants}
            initial="closed"
            animate="open"
            exit="closed"
            onClick={() => {
              playSound("drawer_close");
              onClose();
            }}
            className="fixed inset-0 bg-black/65 dark:bg-black/80 cursor-pointer"
          />

          {/* Drawer Sheet */}
          <motion.aside
            ref={drawerRef}
            variants={drawerVariants}
            initial="closed"
            animate="open"
            exit="closed"
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={(e) => {
              const start = touchStartRef.current;
              touchStartRef.current = null;
              const t = e.changedTouches[0];
              if (!start || !t) return;
              const dx = t.clientX - start.x;
              const dy = t.clientY - start.y;
              if (dx < -60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                playSound("drawer_close");
                onClose();
              }
            }}
            style={{ willChange: "transform", transform: "translateZ(0)" }}
            className="relative w-[min(86vw,320px)] h-[100dvh] flex flex-col bg-card border-r border-border shadow-2xl z-10 overflow-hidden"
          >
            {/* Top Header: Close Button + Enlarged Logo matching MobileTopBar */}
            <div
              className="h-14 pt-[env(safe-area-inset-top,0px)] px-3 flex items-center justify-between border-b border-border/80 bg-card/95 backdrop-blur-md shrink-0 select-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSound("drawer_close");
                    onClose();
                  }}
                  aria-label="Close navigation menu"
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-foreground hover:bg-secondary/80 active:scale-90 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary touch-manipulation cursor-pointer shrink-0"
                >
                  <X size={20} className="text-foreground" />
                </button>

                <Link href="/dashboard" onClick={onClose} className="flex items-center cursor-pointer shrink-0 overflow-hidden py-0.5" title="Tradinglekha Dashboard">
                  <Logo className="h-14 sm:h-16 w-auto object-contain -my-2.5 -ml-1" />
                </Link>
              </div>
            </div>

            {/* 1. Account Switcher & Quick Action Zone (Clean, no account letter icon) */}
            <div className="px-3 pt-3 pb-2.5 border-b border-border/70 bg-secondary/20 shrink-0 space-y-2">
              <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden transition-all">
                <div
                  onClick={() => {
                    playSound("toggle");
                    setIsAccountsExpanded(!isAccountsExpanded);
                  }}
                  className="flex items-center justify-between px-3 py-2.5 hover:bg-secondary/30 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <div className="flex items-center gap-2 truncate">
                      <span className="text-xs font-bold text-foreground truncate">
                        {activeProfile.name}
                      </span>
                      <PlanBadge plan={resolvedTier} size="sm" />
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono truncate">
                      {activeProfile.marketType || "Trading Account"} • {displayCurrency}
                    </span>
                  </div>
                  <ChevronDown
                    size={16}
                    className={`text-muted-foreground shrink-0 transition-transform duration-200 ${
                      isAccountsExpanded ? "rotate-180 text-foreground" : ""
                    }`}
                  />
                </div>

                {/* Expandable Account Profiles List (expands in-place inside card above Log New Trade) */}
                <AnimatePresence>
                  {isAccountsExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: "easeOut" }}
                      className="overflow-hidden px-2 pb-2 pt-1.5 border-t border-border/60 space-y-1.5"
                    >
                    <div className="text-[10px] font-semibold text-muted-foreground px-1 pb-0.5 flex items-center justify-between">
                      <span>
                        {resolvedTier === "basic"
                          ? "Essential Plan (1 Account)"
                          : resolvedTier === "pro"
                          ? "Pro Plan (2 Accounts)"
                          : "Premium Plan (3 Accounts)"}
                      </span>
                      <span className="font-mono">{activeSlotsCount}/{maxAllowedSlots}</span>
                    </div>

                    {profiles.map((acc, idx) => {
                      const isSelected = acc.id === activeAccountId;
                      const isReadOnly = Boolean(acc.isReadOnly) || acc.slotNumber > maxAllowedSlots;
                      const dotColor =
                        acc.id === "profile_1" || idx === 0
                          ? "bg-emerald-500"
                          : acc.id === "profile_2" || idx === 1
                          ? "bg-blue-500"
                          : "bg-amber-500";
                      const isEditing = !isReadOnly && editingSlot === acc.slotNumber;
                      const isCooldownActive = acc.canRename === false && (acc.daysRemaining || 0) > 0;

                      if (isEditing) {
                        return (
                          <div
                            key={acc.id}
                            className="p-2.5 rounded-xl bg-card border border-primary/40 shadow-xs space-y-2 my-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-between text-xs font-bold text-foreground">
                              <span>Rename Account {acc.slotNumber}</span>
                              <button
                                type="button"
                                onClick={() => setEditingSlot(null)}
                                className="p-1 text-muted-foreground hover:text-foreground rounded-md transition-colors cursor-pointer"
                              >
                                <X size={14} />
                              </button>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") handleSaveRename(e, acc.slotNumber as 1 | 2 | 3);
                                  if (e.key === "Escape") setEditingSlot(null);
                                }}
                                placeholder="e.g. Main Account, Scalping, Swing"
                                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg bg-secondary/80 border border-border text-foreground outline-none focus:border-primary font-medium"
                              />
                              <button
                                type="button"
                                onClick={(e) => handleSaveRename(e, acc.slotNumber as 1 | 2 | 3)}
                                disabled={isRenaming}
                                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shrink-0 disabled:opacity-50 active:scale-95 shadow-xs cursor-pointer"
                              >
                                {isRenaming ? "Saving..." : "Save"}
                              </button>
                            </div>
                            <p className="text-[10px] text-muted-foreground leading-tight">
                              Note: Once saved, this account name cannot be changed for 90 days.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={acc.id}
                          onClick={() => handleSelectAccount(acc)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-secondary text-foreground font-bold"
                              : "text-muted-foreground hover:text-foreground hover:bg-secondary/60 text-xs font-medium"
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate min-w-0 pr-2">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                            <span className="truncate text-xs">{acc.name}</span>
                            {isReadOnly && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[9px] font-bold uppercase tracking-wider shrink-0">
                                <Lock size={8} />
                                Read-Only
                              </span>
                            )}
                            <span className="text-[10px] opacity-60 font-mono shrink-0">
                              ({(() => {
                                const bd = getCurrencyBreakdown(undefined, acc.id);
                                return bd.counts.INR + bd.counts.USD > 0 ? bd.dominant : (acc.id === activeAccountId ? displayCurrency : (acc.currency || "USD"));
                              })()})
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Pen Button for Renaming (disabled on read-only accounts) */}
                            {isReadOnly ? null : isCooldownActive ? (
                              <button
                                type="button"
                                onClick={(e) => handleStartRename(e, acc)}
                                title={`Account name locked for 90 days (${acc.daysRemaining} days remaining)`}
                                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-card border border-border/40 text-muted-foreground/80 hover:text-foreground text-[10px] font-mono transition-all cursor-pointer"
                              >
                                <Clock size={10} className="text-muted-foreground" />
                                <span>{acc.daysRemaining}d</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => handleStartRename(e, acc)}
                                title="Rename Account (90-Day Policy)"
                                className="p-1 rounded-md hover:bg-card border border-transparent hover:border-border text-muted-foreground hover:text-primary transition-all cursor-pointer"
                              >
                                <Pencil size={13} />
                              </button>
                            )}

                            {isSelected && (
                              <Check size={14} className="text-primary shrink-0 stroke-[2.5]" />
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Unlock Additional Account Option — opens PricingSection popup */}
                    {resolvedTier === "basic" && (
                      <button
                        type="button"
                        onClick={() => {
                          setUpgradeFeature("Secondary & Additional Trading Accounts");
                          setShowUpgradeModal(true);
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-lg border border-dashed border-emerald-500/30 mt-1 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <Plus size={13} className="text-emerald-500 shrink-0" />
                          <span>Unlock additional account</span>
                        </div>
                        <Lock size={12} className="opacity-70 shrink-0" />
                      </button>
                    )}

                    {resolvedTier === "pro" && (
                      <button
                        type="button"
                        onClick={() => {
                          setUpgradeFeature("3rd Trading Account");
                          setShowUpgradeModal(true);
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 rounded-lg border border-dashed border-purple-500/30 mt-1 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <Plus size={13} className="text-purple-500 shrink-0" />
                          <span>Unlock 3rd account</span>
                        </div>
                        <Lock size={12} className="opacity-70 shrink-0" />
                      </button>
                    )}

                      {/* Premium users see all 3 accounts and NO unlock button */}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 7-Day Plan Expiry / Grace Period Card on Mobile */}
              {!dismissedExpiryBanner && expiryInfo && (expiryInfo.isGracePeriod || (expiryInfo.renewalUrgent && expiryInfo.daysUntilExpiry !== null)) && (
                <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3 space-y-2 relative">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
                        {expiryInfo.isGracePeriod ? "Plan Expired" : "Renew your plan"}
                      </p>
                      <p className="text-[11px] text-amber-700/85 dark:text-amber-200/85">
                        {expiryInfo.isGracePeriod
                          ? "Your plan ended. Renew now to keep your data."
                          : `Your plan ends in ${expiryInfo.daysUntilExpiry} ${expiryInfo.daysUntilExpiry === 1 ? "day" : "days"}.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDismissedExpiryBanner(true);
                        if (typeof window !== "undefined") {
                          window.dispatchEvent(new CustomEvent("renewalBannerDismissed"));
                        }
                        invalidateClientCache(["retention", "subscription", "profile"]);
                        fetch("/api/user/profile", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ renewalBannerDismissed: true }),
                        }).catch(() => {});
                      }}
                      className="p-1 rounded-lg text-amber-700/70 dark:text-amber-300/70 hover:text-foreground hover:bg-amber-500/20 transition-colors cursor-pointer shrink-0"
                      aria-label="Dismiss renewal banner"
                      title="Dismiss"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <Link
                    href="/pricing"
                    onClick={() => handleNavClick("/pricing")}
                    className="block w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold text-center transition-colors"
                  >
                    Renew Plan
                  </Link>
                </div>
              )}

            </div>

            {/* 2. Modern Grouped Navigation List */}
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-3.5 custom-scrollbar">
              <div className="space-y-3.5">
                {navSections.map((section) => (
                  <div key={section.title} className="space-y-1.5">
                    <div className="px-2 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground/70 select-none">
                      {section.title}
                    </div>
                    <div className="rounded-2xl bg-secondary/30 border border-border/50 p-1.5 space-y-0.5">
                      {section.items.map((item) => (
                        <div key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => handleNavClick(item.href)}
                            className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 touch-manipulation cursor-pointer active:scale-[0.98] ${
                              item.active
                                ? "bg-background text-foreground font-bold shadow-xs border border-border/80"
                                : "text-muted-foreground hover:text-foreground hover:bg-background/60"
                            }`}
                          >
                            <span
                              className={`shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                                item.active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                              }`}
                            >
                              {item.icon}
                            </span>

                            <span className="truncate">{item.label}</span>

                            <div className="ml-auto flex items-center gap-1.5 shrink-0">
                              {((item as any).isPremium || (item as any).isPro) && isProOrPremium && (
                                <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 tracking-wider font-mono select-none">
                                  ADV
                                </span>
                              )}

                              {(item as any).showLock && ((item as any).isPremium ? !(user?.isPremium || user?.tier === "premium") : !isProOrPremium) && (
                                <Lock size={12} className="text-violet-600 dark:text-violet-400 shrink-0" />
                              )}

                              {(item as any).showLock && isProOrPremium && (item as any).activeBadgeIcon === "shield" && (
                                <ShieldCheck size={12} className="text-violet-600 dark:text-violet-400 shrink-0" />
                              )}

                              {(item as any).showLock && isProOrPremium && (item as any).activeBadgeIcon === "crown" && (
                                <ProDiamondIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                              )}

                              {(item as any).showStar && (
                                <Star className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 fill-violet-600 dark:fill-violet-400 shrink-0" />
                              )}

                              {(item as any).badge && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-foreground text-background tracking-wider">
                                  {(item as any).badge}
                                </span>
                              )}
                            </div>
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {/* 3. Secondary Nav Section */}
                <div className="space-y-1.5">
                  <div className="px-2 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground/70 select-none">
                    Account & Support
                  </div>
                  <div className="rounded-2xl bg-secondary/30 border border-border/50 p-1.5 space-y-0.5">
                    <Link
                      href="/dashboard/settings"
                      onClick={() => handleNavClick("/dashboard/settings")}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all cursor-pointer ${
                        pathname === "/dashboard/settings"
                          ? "bg-background text-foreground font-bold shadow-xs border border-border/80"
                          : "text-muted-foreground hover:text-foreground hover:bg-background/60"
                      }`}
                    >
                      <Settings size={17} className="text-muted-foreground shrink-0" />
                      <span>Settings & Profile</span>
                    </Link>
                    <Link
                      href="/dashboard/settings?tab=subscription"
                      onClick={() => handleNavClick("/dashboard/settings?tab=subscription")}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-background/60 transition-all cursor-pointer"
                    >
                      <CreditCard size={17} className="text-muted-foreground shrink-0" />
                      <span>Membership & Plans</span>
                    </Link>
                  </div>
                </div>
              </div>
            </nav>

            {/* 4. Compact Bottom Utility Dock */}
            <div className="p-3 border-t border-border/80 bg-card/95 backdrop-blur-md shrink-0 pb-[calc(env(safe-area-inset-bottom,0px)+12px)]">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toggleSound()}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer active:scale-[0.98] ${
                    soundEnabled
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-secondary/60 border-border text-muted-foreground"
                  }`}
                  title={soundEnabled ? "Disable audio chimes" : "Enable audio chimes"}
                >
                  {soundEnabled ? (
                    <>
                      <Volume2 size={14} className="stroke-[2.5]" />
                      <span>Chimes ON</span>
                    </>
                  ) : (
                    <>
                      <VolumeX size={14} />
                      <span>Chimes OFF</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSound("click");
                    performLogout("/");
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-rose-500/25 bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold transition-all cursor-pointer active:scale-[0.98]"
                >
                  <LogOut size={14} />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>

    <PremiumFeatureModal
      isOpen={showUpgradeModal}
      setIsOpen={setShowUpgradeModal}
      featureName={upgradeFeature}
    />
    </>
  );
}
