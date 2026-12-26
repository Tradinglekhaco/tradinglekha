"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { playSound } from "@/lib/sound";
import { Logo } from "@/components/logo";
import { PlanAvatarRing } from "@/components/plan-identifier";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar } from "@/components/base/avatar/avatar";
import { useNotifications, formatRelativeTime } from "@/lib/notifications";
import { MobileAccountSheet } from "@/components/mobile/mobile-account-sheet";
import { FeedbackType } from "@/components/feedback-modal";
import { scrimVariants } from "@/lib/motion";

interface MobileTopBarProps {
  isDrawerOpen: boolean;
  onToggleDrawer: () => void;
  onOpenLogTrade?: () => void;
  user?: any;
  currentAvatar?: string | null;
  mergedNotifications?: any[];
  totalUnreadCount?: number;
  onMarkAllRead?: () => void;
  onClearAll?: () => void;
  onOpenFeedback?: (type: FeedbackType) => void;
  hiddenOnScroll?: boolean;
}

export function MobileTopBar({
  isDrawerOpen,
  onToggleDrawer,
  user,
  currentAvatar,
  mergedNotifications,
  totalUnreadCount,
  onMarkAllRead,
  onClearAll,
  onOpenFeedback,
  hiddenOnScroll = false,
}: MobileTopBarProps) {
  const { notifications, unreadCount, markAllAsRead, clearAll } = useNotifications();
  const [isAccountSheetOpen, setIsAccountSheetOpen] = useState(false);
  const [isNotifSheetOpen, setIsNotifSheetOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const effectiveNotifications = (mergedNotifications ?? notifications).slice(0, 9);
  const effectiveUnreadCount = totalUnreadCount ?? unreadCount;
  const handleMarkRead = onMarkAllRead ?? markAllAsRead;
  const handleClearAll = onClearAll ?? (() => {
    clearAll();
    handleMarkRead();
  });

  const isHidden =
    hiddenOnScroll && !isDrawerOpen && !isAccountSheetOpen && !isNotifSheetOpen;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 md:hidden w-full border-b border-border bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top,0px)] transition-transform duration-200 ease-out will-change-transform ${
        isHidden
          ? "-translate-y-full pointer-events-none"
          : "translate-y-0"
      }`}
    >
      <div className="h-14 px-3 flex items-center justify-between gap-2">
        {/* Left: Hamburger Button + Logo (Consistent YouTube-style across all pages) */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              playSound(isDrawerOpen ? "drawer_close" : "click");
              onToggleDrawer();
            }}
            aria-label={isDrawerOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isDrawerOpen}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-foreground hover:bg-secondary/80 active:scale-95 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary touch-manipulation cursor-pointer shrink-0"
          >
            {isDrawerOpen ? (
              <X size={20} className="text-foreground" />
            ) : (
              <div className="w-5 h-4 relative flex flex-col justify-between items-center pointer-events-none">
                <span className="w-5 h-0.5 bg-foreground rounded-full transition-all duration-200 ease-out" />
                <span className="w-5 h-0.5 bg-foreground rounded-full transition-all duration-150 ease-out" />
                <span className="w-5 h-0.5 bg-foreground rounded-full transition-all duration-200 ease-out" />
              </div>
            )}
          </button>

          <Link href="/dashboard" className="flex items-center cursor-pointer shrink-0 overflow-hidden py-0.5" title="Tradinglekha Dashboard">
            <Logo className="h-14 sm:h-16 w-auto object-contain -my-2.5 -ml-1" />
          </Link>
        </div>

        {/* Right: Theme Toggle + Notification Bell + User Profile Avatar */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* 1. Theme Toggle (In Top Nav Only) */}
          <div className="scale-90 origin-right">
            <ThemeToggle />
          </div>

          {/* 2. Notification Bell -> Opens Half-Screen Bottom Sheet */}
          <button
            type="button"
            onClick={() => {
              playSound("drawer_open");
              setIsNotifSheetOpen(true);
            }}
            className="relative w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors outline-none cursor-pointer bg-transparent border-none p-0 active:scale-95"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {effectiveUnreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[9px] font-bold rounded-full border border-card flex items-center justify-center">
                {effectiveUnreadCount > 9 ? "9+" : effectiveUnreadCount}
              </span>
            )}
          </button>

          {/* 3. User Profile Avatar -> Opens Mobile Account Bottom Sheet */}
          <button
            type="button"
            onClick={() => {
              playSound("drawer_open");
              setIsAccountSheetOpen(true);
            }}
            aria-label="Open your account menu"
            className="outline-none cursor-pointer border-none bg-transparent p-0 focus:outline-none ml-0.5 active:scale-95 transition-transform"
          >
            <PlanAvatarRing plan={user?.tier}>
              <Avatar
                src={
                  currentAvatar ||
                  user?.avatarUrl ||
                  "https://api.dicebear.com/7.x/notionists/svg?seed=Felix&backgroundColor=transparent"
                }
                alt="User Profile"
                size="xs"
                className="cursor-pointer"
              />
            </PlanAvatarRing>
          </button>
        </div>
      </div>

      <MobileAccountSheet
        isOpen={isAccountSheetOpen}
        onClose={() => setIsAccountSheetOpen(false)}
        user={user}
        currentAvatar={currentAvatar}
        unreadCount={effectiveUnreadCount}
        notifications={effectiveNotifications}
        onMarkAllRead={handleMarkRead}
        onOpenFeedback={(type) => onOpenFeedback?.(type)}
      />

      {/* Mobile Bottom-Up Notifications Sheet */}
      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isNotifSheetOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Notifications"
                className="fixed inset-0 z-[9999] flex flex-col justify-end md:hidden"
              >
                <motion.div
                  variants={scrimVariants}
                  initial="closed"
                  animate="open"
                  exit="closed"
                  onClick={() => {
                    playSound("click");
                    setIsNotifSheetOpen(false);
                  }}
                  className="fixed inset-0 bg-black/55 dark:bg-black/75 backdrop-blur-[2px] cursor-pointer"
                />
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", damping: 32, stiffness: 360, mass: 0.9 }}
                  className="relative z-10 w-full max-h-[58dvh] min-h-[42dvh] flex flex-col bg-background dark:bg-[#111318] text-foreground border-t border-border/80 rounded-t-[26px] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,10px)]"
                >
                  <div className="w-full pt-2.5 pb-1.5 flex justify-center">
                    <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
                  </div>

                  <div className="px-5 pb-3 pt-1 flex items-center justify-between border-b border-border/60">
                    <div className="flex items-center gap-2">
                      <h2 className="text-[17px] font-semibold tracking-tight text-foreground">
                        Notifications
                      </h2>
                      {effectiveUnreadCount > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-primary/15 text-primary rounded-full">
                          {effectiveUnreadCount > 9 ? "9+" : effectiveUnreadCount} new
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {effectiveNotifications.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              playSound("click");
                              handleMarkRead();
                            }}
                            className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                          >
                            Mark read
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              playSound("click");
                              handleClearAll();
                            }}
                            className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            Clear
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          playSound("click");
                          setIsNotifSheetOpen(false);
                        }}
                        aria-label="Close notifications"
                        className="w-8 h-8 rounded-full bg-secondary/90 dark:bg-white/[0.08] flex items-center justify-center text-muted-foreground hover:text-foreground active:scale-95 cursor-pointer"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 custom-scrollbar">
                    {effectiveNotifications.length === 0 ? (
                      <div className="py-12 text-center text-xs text-muted-foreground">
                        No notifications yet
                      </div>
                    ) : (
                      effectiveNotifications.slice(0, 15).map((n) => {
                        const card = (
                          <div
                            className={`p-3 rounded-2xl border transition-colors ${
                              n.read
                                ? "bg-secondary/35 dark:bg-white/[0.02] border-border/60"
                                : "bg-primary/[0.06] border-primary/25"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                {n.type === "blog" && (
                                  <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                    Blog
                                  </span>
                                )}
                                {n.title}
                              </p>
                              <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                                {formatRelativeTime(n.timestamp)}
                              </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                              {n.message}
                            </p>
                            {n.link && (
                              <span className="text-[11px] font-semibold text-primary inline-flex items-center gap-1 mt-1.5">
                                View details →
                              </span>
                            )}
                          </div>
                        );

                        return n.link ? (
                          <a
                            key={n.id}
                            href={n.link}
                            target={n.link.startsWith("http") ? "_blank" : undefined}
                            rel={n.link.startsWith("http") ? "noopener noreferrer" : undefined}
                            onClick={() => setIsNotifSheetOpen(false)}
                            className="block no-underline"
                          >
                            {card}
                          </a>
                        ) : (
                          <div key={n.id}>{card}</div>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </header>
  );
}
