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
} from "lucide-react";
import { Logo } from "@/components/logo";
import { PlanBadge } from "@/components/plan-identifier";
import { getUserProfiles, UserProfileAccount } from "@/lib/trade-accounts";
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

  // Sync available user profiles and active account
  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = getUserProfiles();
      setProfiles(p);
      const active = localStorage.getItem("tradinglekha_active_account") || "profile_1";
      setActiveAccountId(active);
    }
  }, [isOpen]);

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
          label: "Discipline Board",
          active: pathname === "/dashboard/discipline-board",
          isPro: true,
        },
        {
          href: "/dashboard/leaderboard",
          icon: <Trophy size={18} />,
          label: "Leaderboard",
          active: pathname === "/dashboard/leaderboard",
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
            {/* Top Header: Hamburger Button + Logo matching MobileTopBar YouTube-style in exact position */}
            <div className="h-14 pt-[env(safe-area-inset-top,0px)] px-3 flex items-center border-b border-border bg-card shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    playSound("drawer_close");
                    onClose();
                  }}
                  aria-label="Close navigation menu"
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-foreground hover:bg-secondary/80 active:scale-95 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary touch-manipulation cursor-pointer shrink-0"
                >
                  <div className="w-5 h-4 relative flex flex-col justify-between items-center pointer-events-none">
                    <span className="w-5 h-0.5 bg-foreground rounded-full transition-all duration-200 ease-out" />
                    <span className="w-5 h-0.5 bg-foreground rounded-full transition-all duration-150 ease-out" />
                    <span className="w-5 h-0.5 bg-foreground rounded-full transition-all duration-200 ease-out" />
                  </div>
                </button>

                <Link href="/dashboard" onClick={onClose} className="flex items-center cursor-pointer shrink-0 py-1" title="Tradinglekha Dashboard">
                  <Logo className="h-7 w-auto object-contain" />
                </Link>
              </div>
            </div>

            {/* 1. Account Switcher Section (At the very top) */}
            <div className="p-3 border-b border-border bg-secondary/35 shrink-0">
              <div
                onClick={() => {
                  playSound("toggle");
                  setIsAccountsExpanded(!isAccountsExpanded);
                }}
                className="flex items-center justify-between p-2 rounded-xl bg-card border border-border/80 shadow-2xs hover:border-primary/40 active:scale-[0.99] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center font-bold text-xs text-primary shrink-0">
                    {activeProfile.name?.charAt(0) || "P"}
                  </div>
                  <div className="min-w-0 flex flex-col">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="text-xs font-bold text-foreground truncate">
                        {activeProfile.name}
                      </span>
                      <PlanBadge plan={user?.tier} size="sm" />
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono truncate">
                      {activeProfile.marketType} • {activeProfile.currency || "USD"}
                    </span>
                  </div>
                </div>
                <ChevronDown
                  size={16}
                  className={`text-muted-foreground shrink-0 transition-transform duration-200 ${
                    isAccountsExpanded ? "rotate-180 text-foreground" : ""
                  }`}
                />
              </div>

              {/* Expandable Account Profiles List */}
              <AnimatePresence>
                {isAccountsExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="overflow-hidden mt-2 pt-1 border-t border-border/60 space-y-1"
                  >
                    {profiles.map((acc, idx) => {
                      const isSelected = acc.id === activeAccountId;
                      const dotColor =
                        acc.id === "profile_1" || idx === 0
                          ? "bg-emerald-500"
                          : acc.id === "profile_2" || idx === 1
                          ? "bg-blue-500"
                          : "bg-amber-500";

                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => handleSelectAccount(acc)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-secondary text-foreground font-bold"
                              : "text-muted-foreground hover:text-foreground hover:bg-secondary/60 text-xs font-medium"
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                            <span className="truncate text-xs">{acc.name}</span>
                            <span className="text-[10px] opacity-60 font-mono">
                              ({acc.currency || "USD"})
                            </span>
                          </div>
                          {isSelected && (
                            <Check size={14} className="text-primary shrink-0 stroke-[2.5]" />
                          )}
                        </button>
                      );
                    })}

                    <Link
                      href="/pricing"
                      onClick={() => handleNavClick("/pricing")}
                      className="w-full flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:underline"
                    >
                      <Plus size={13} />
                      <span>Unlock additional accounts (Pro / Premium)</span>
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 2. Main Navigation List (Fast Hardware-Accelerated Rendering) */}
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4 custom-scrollbar">
              <div className="space-y-4">
                {navSections.map((section) => (
                  <div key={section.title} className="space-y-1">
                    <div className="px-2 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground/70 select-none">
                      {section.title}
                    </div>
                    {section.items.map((item) => (
                      <div key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => handleNavClick(item.href)}
                          className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 touch-manipulation cursor-pointer ${
                            item.active
                              ? "bg-secondary text-foreground font-bold shadow-2xs"
                              : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                          }`}
                        >
                          {/* Animated Left Indicator Bar for active item */}
                          {item.active && (
                            <div className="absolute left-0 top-2 bottom-2 w-1 bg-primary rounded-r-full" />
                          )}

                          <span
                            className={`shrink-0 ${
                              item.active ? "text-primary" : "text-muted-foreground"
                            }`}
                          >
                            {item.icon}
                          </span>

                          <span className="truncate">{item.label}</span>

                          {item.isPro && (
                            <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 tracking-wider font-mono">
                              PRO
                            </span>
                          )}

                          {item.badge && (
                            <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-foreground text-background tracking-wider">
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      </div>
                    ))}
                  </div>
                ))}

                {/* 3. Secondary Nav Section */}
                <div className="space-y-1 pt-2 border-t border-border/60">
                  <div className="px-2 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground/70 select-none">
                    Account & Support
                  </div>
                  <div>
                    <Link
                      href="/dashboard/settings"
                      onClick={() => handleNavClick("/dashboard/settings")}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                        pathname === "/dashboard/settings"
                          ? "bg-secondary text-foreground font-bold"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                      }`}
                    >
                      <Settings size={18} className="text-muted-foreground shrink-0" />
                      <span>Settings & Profile</span>
                    </Link>
                  </div>
                  <div>
                    <Link
                      href="/pricing"
                      onClick={() => handleNavClick("/pricing")}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                        pathname === "/pricing"
                          ? "bg-secondary text-foreground font-bold"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                      }`}
                    >
                      <CreditCard size={18} className="text-muted-foreground shrink-0" />
                      <span>Membership & Plans</span>
                    </Link>
                  </div>
                  <div>
                    <Link
                      href="/dashboard/support"
                      onClick={() => handleNavClick("/dashboard/support")}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                        pathname === "/dashboard/support"
                          ? "bg-secondary text-foreground font-bold"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                      }`}
                    >
                      <HelpCircle size={18} className="text-muted-foreground shrink-0" />
                      <span>Help & Support Desk</span>
                    </Link>
                  </div>
                </div>
              </div>
            </nav>

            {/* 4. Drawer Footer */}
            <div className="p-3.5 border-t border-border bg-secondary/40 shrink-0 space-y-3 pb-[calc(env(safe-area-inset-bottom,0px)+12px)]">
              {/* Sound Effects Toggle Row */}
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-xs text-muted-foreground font-medium">Haptics & Audio</span>

                {/* Sound Effects Toggle Button */}
                <button
                  type="button"
                  onClick={() => toggleSound()}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                    soundEnabled
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-secondary border-border text-muted-foreground"
                  }`}
                  title={soundEnabled ? "Disable sound effects" : "Enable sound effects"}
                >
                  {soundEnabled ? (
                    <>
                      <Volume2 size={14} className="stroke-[2.5]" />
                      <span>Sound ON</span>
                    </>
                  ) : (
                    <>
                      <VolumeX size={14} />
                      <span>Sound OFF</span>
                    </>
                  )}
                </button>
              </div>

              {/* Log Out Button */}
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  performLogout("/");
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold transition-all cursor-pointer"
              >
                <LogOut size={14} />
                <span>Log Out</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
