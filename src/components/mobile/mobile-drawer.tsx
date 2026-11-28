"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  BarChart3,
  Calendar as CalendarIcon,
  BookOpen,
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
  Pencil,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { PlanBadge } from "@/components/plan-identifier";
import {
  getUserProfiles,
  syncUserProfilesFromApi,
  UserProfileAccount,
  ProfileTier,
  renameAccount,
} from "@/lib/trade-accounts";
import { performLogout } from "@/lib/auth-client";
import { useSound } from "@/hooks/use-sound";
import { playSound } from "@/lib/sound";
import { drawerVariants, scrimVariants } from "@/lib/motion";

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  onOpenLogTrade: () => void;
}

export function MobileDrawer({
  isOpen,
  onClose,
  user,
  onOpenLogTrade,
}: MobileDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { soundEnabled, toggleSound } = useSound();
  const [isAccountsExpanded, setIsAccountsExpanded] = useState(false);
  const [profiles, setProfiles] = useState<UserProfileAccount[]>([]);
  const [activeAccountId, setActiveAccountId] = useState("profile_1");
  const drawerRef = useRef<HTMLDivElement>(null);

  // Rename account state
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);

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

  const maxAllowedSlots = resolvedTier === "premium" ? 3 : resolvedTier === "pro" ? 2 : 1;
  const visibleProfiles = profiles.slice(0, maxAllowedSlots);

  // Sync available user profiles and active account
  useEffect(() => {
    const loadAndVerify = () => {
      if (typeof window !== "undefined") {
        const p = getUserProfiles();
        setProfiles(p);
        const active = localStorage.getItem("tradinglekha_active_account") || "profile_1";
        if (
          (active === "profile_2" && maxAllowedSlots < 2) ||
          (active === "profile_3" && maxAllowedSlots < 3)
        ) {
          setActiveAccountId("profile_1");
          localStorage.setItem("tradinglekha_active_account", "profile_1");
        } else {
          setActiveAccountId(active);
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
    setActiveAccountId(acc.id);
    setIsAccountsExpanded(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("tradinglekha_active_account", acc.id);
      window.dispatchEvent(new CustomEvent("accountChanged", { detail: acc }));
    }
  };

  const handleNavClick = (href: string) => {
    playSound("click");
    // 120ms intentional delay to ensure touch ripple and feedback is felt before closing
    setTimeout(() => {
      onClose();
    }, 120);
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
        },
        {
          href: "/dashboard/calendar",
          icon: <CalendarIcon size={18} />,
          label: "Calendar",
          active: pathname === "/dashboard/calendar",
        },
        {
          href: "/dashboard/journal",
          icon: <BookOpen size={18} />,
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
          isPro: true,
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
          isPremium: true,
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
          label: "Discipline Board",
          active: pathname === "/dashboard/discipline-board",
          isPro: true,
        },
        {
          href: "/dashboard/leaderboard",
          icon: <Trophy size={18} />,
          label: "Leaderboard",
          active: pathname === "/dashboard/leaderboard",
          isPro: true,
        },
        {
          href: "/dashboard/coach",
          icon: <GraduationCap size={18} />,
          label: "Coach",
          active: pathname === "/dashboard/coach",
          isPremium: true,
          badge: "SOON",
        },
      ],
    },
  ];

  return (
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
            drag="x"
            dragConstraints={{ left: -300, right: 0 }}
            dragElastic={0.12}
            onDragEnd={(_, info) => {
              if (info.offset.x < -80 || info.velocity.x < -300) {
                playSound("drawer_close");
                onClose();
              }
            }}
            style={{ willChange: "transform", transform: "translateZ(0)" }}
            className="relative w-[min(86vw,320px)] h-[100dvh] flex flex-col bg-card border-r border-border shadow-2xl z-10 overflow-hidden touch-pan-y"
          >
            {/* Top Header: Close Button + Enlarged Logo matching MobileTopBar */}
            <div 
              onPointerDown={(e) => e.stopPropagation()} 
              className="h-14 pt-[env(safe-area-inset-top,0px)] px-3 flex items-center justify-between border-b border-border/80 bg-card/95 backdrop-blur-md shrink-0 select-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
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
                  <Logo className="h-11 sm:h-12 w-auto object-contain -my-2 -ml-1" />
                </Link>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/70 pr-1">
                Swipe left
              </span>
            </div>

            {/* 1. Account Switcher & Quick Action Zone (Clean, no account letter icon) */}
            <div className="px-3 pt-3 pb-2.5 border-b border-border/70 bg-secondary/20 shrink-0 space-y-2">
              <div
                onClick={() => {
                  playSound("toggle");
                  setIsAccountsExpanded(!isAccountsExpanded);
                }}
                className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-card border border-border/80 shadow-xs hover:border-primary/40 active:scale-[0.99] transition-all cursor-pointer"
              >
                <div className="min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center gap-2 truncate">
                    <span className="text-xs font-bold text-foreground truncate">
                      {activeProfile.name}
                    </span>
                    <PlanBadge plan={resolvedTier} size="sm" />
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono truncate">
                    {activeProfile.marketType || "Trading Account"} • {activeProfile.currency || "USD"}
                  </span>
                </div>
                <ChevronDown
                  size={16}
                  className={`text-muted-foreground shrink-0 transition-transform duration-200 ${
                    isAccountsExpanded ? "rotate-180 text-foreground" : ""
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  onClose();
                  onOpenLogTrade();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs font-bold shadow-xs active:scale-[0.98] transition-all cursor-pointer"
              >
                <Plus size={14} strokeWidth={2.5} />
                <span>Log New Trade</span>
              </button>

              {/* Expandable Account Profiles List */}
              <AnimatePresence>
                {isAccountsExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="overflow-hidden mt-2 pt-1 border-t border-border/60 space-y-1.5"
                  >
                    <div className="text-[10px] font-semibold text-muted-foreground px-1 pb-0.5 flex items-center justify-between">
                      <span>
                        {resolvedTier === "basic"
                          ? "Basic Plan (1 Account)"
                          : resolvedTier === "pro"
                          ? "Pro Plan (2 Accounts)"
                          : "Premium Plan (3 Accounts)"}
                      </span>
                      <span className="font-mono">{visibleProfiles.length}/{maxAllowedSlots}</span>
                    </div>

                    {visibleProfiles.map((acc, idx) => {
                      const isSelected = acc.id === activeAccountId;
                      const dotColor =
                        acc.id === "profile_1" || idx === 0
                          ? "bg-emerald-500"
                          : acc.id === "profile_2" || idx === 1
                          ? "bg-blue-500"
                          : "bg-amber-500";
                      const isEditing = editingSlot === acc.slotNumber;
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
                                autoFocus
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
                            <span className="text-[10px] opacity-60 font-mono shrink-0">
                              ({acc.currency || "USD"})
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Pen Button for Renaming */}
                            {isCooldownActive ? (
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

                    {/* Unlock Additional Account Option — strictly conditioned on tier */}
                    {resolvedTier === "basic" && (
                      <Link
                        href="/pricing"
                        onClick={() => handleNavClick("/pricing")}
                        className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-lg border border-dashed border-emerald-500/30 mt-1 transition-colors"
                      >
                        <div className="flex items-center gap-1.5">
                          <Plus size={13} className="text-emerald-500 shrink-0" />
                          <span>Unlock additional account (Pro / Premium)</span>
                        </div>
                        <Lock size={12} className="opacity-70 shrink-0" />
                      </Link>
                    )}

                    {resolvedTier === "pro" && (
                      <Link
                        href="/pricing"
                        onClick={() => handleNavClick("/pricing")}
                        className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 rounded-lg border border-dashed border-purple-500/30 mt-1 transition-colors"
                      >
                        <div className="flex items-center gap-1.5">
                          <Plus size={13} className="text-purple-500 shrink-0" />
                          <span>Unlock 3rd account (Premium)</span>
                        </div>
                        <Lock size={12} className="opacity-70 shrink-0" />
                      </Link>
                    )}

                    {/* Premium users see all 3 accounts and NO unlock button */}
                  </motion.div>
                )}
              </AnimatePresence>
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

                            <div className="ml-auto flex items-center gap-1 shrink-0">
                              {(item as any).isPremium && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 tracking-wider font-mono">
                                  PREMIUM
                                </span>
                              )}

                              {item.isPro && !(item as any).isPremium && (
                                resolvedTier === "premium" ? (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 tracking-wider font-mono">
                                    PREMIUM
                                  </span>
                                ) : (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 tracking-wider font-mono">
                                    PRO
                                  </span>
                                )
                              )}

                              {item.badge && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-foreground text-background tracking-wider">
                                  {item.badge}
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
                    <Link
                      href="/dashboard/support"
                      onClick={() => handleNavClick("/dashboard/support")}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all cursor-pointer ${
                        pathname === "/dashboard/support"
                          ? "bg-background text-foreground font-bold shadow-xs border border-border/80"
                          : "text-muted-foreground hover:text-foreground hover:bg-background/60"
                      }`}
                    >
                      <HelpCircle size={17} className="text-muted-foreground shrink-0" />
                      <span>Help & Support Desk</span>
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
  );
}
