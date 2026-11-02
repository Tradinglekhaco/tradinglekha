"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Bell } from "lucide-react";
import { playSound } from "@/lib/sound";
import { PlanBadge } from "@/components/plan-identifier";

interface MobileTopBarProps {
  isDrawerOpen: boolean;
  onToggleDrawer: () => void;
  onOpenLogTrade: () => void;
  user?: any;
}

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/analytics": "Analytics",
  "/dashboard/calendar": "Trading Calendar",
  "/dashboard/journal": "Trade Logs",
  "/dashboard/playbook": "Playbook",
  "/dashboard/screenshots": "Screenshots",
  "/dashboard/replay": "Trade Replay",
  "/dashboard/discipline-board": "Discipline Board",
  "/dashboard/leaderboard": "Leaderboard",
  "/dashboard/coach": "AI Trading Coach",
  "/dashboard/settings": "Settings & Profile",
  "/dashboard/support": "Help & Support",
  "/dashboard/tax-reports": "Tax Reports",
  "/pricing": "Membership Plans",
  "/pricing/checkout": "Checkout",
  "/pricing/success": "Payment Complete",
};

export function MobileTopBar({
  isDrawerOpen,
  onToggleDrawer,
  onOpenLogTrade,
  user,
}: MobileTopBarProps) {
  const pathname = usePathname();

  const currentTitle =
    ROUTE_TITLES[pathname] ||
    (pathname.startsWith("/dashboard/journal")
      ? "Trade Logs"
      : pathname.startsWith("/dashboard/settings")
      ? "Settings"
      : "TradingLekha");

  return (
    <header className="sticky top-0 z-40 md:hidden w-full border-b border-border bg-background/85 backdrop-blur-xl pt-[env(safe-area-inset-top,0px)] transition-colors duration-200">
      <div className="h-14 px-3.5 flex items-center justify-between gap-2">
        {/* Left: Morphing Hamburger / Close Icon */}
        <button
          type="button"
          onClick={() => {
            playSound("click");
            onToggleDrawer();
          }}
          aria-label={isDrawerOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isDrawerOpen}
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-foreground hover:bg-secondary/80 active:scale-95 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary touch-manipulation cursor-pointer"
        >
          <div className="w-5 h-4 relative flex flex-col justify-between items-center pointer-events-none">
            <span
              className={`w-5 h-0.5 bg-foreground rounded-full transition-all duration-200 ease-out origin-center ${
                isDrawerOpen ? "rotate-45 translate-y-[7px]" : ""
              }`}
            />
            <span
              className={`w-5 h-0.5 bg-foreground rounded-full transition-all duration-150 ease-out ${
                isDrawerOpen ? "opacity-0 scale-x-0" : "opacity-100"
              }`}
            />
            <span
              className={`w-5 h-0.5 bg-foreground rounded-full transition-all duration-200 ease-out origin-center ${
                isDrawerOpen ? "-rotate-45 -translate-y-[7px]" : ""
              }`}
            />
          </div>
        </button>

        {/* Center: Dynamic Page Title with Animated Cross-Fade */}
        <div className="flex-1 min-w-0 px-2 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTitle}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="flex items-center gap-1.5 truncate text-center"
            >
              <h1 className="text-base font-bold text-foreground tracking-tight truncate">
                {currentTitle}
              </h1>
              {user?.tier && (
                <div className="shrink-0 scale-90 origin-left">
                  <PlanBadge plan={user.tier} size="sm" />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right: Quick Action: Log Trade Button */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSound("click");
              onOpenLogTrade();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background dark:bg-[#2E5D9F] dark:text-white text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all touch-manipulation cursor-pointer"
            title="Log Trade"
          >
            <Plus size={15} className="stroke-[2.5]" />
            <span className="font-sans">Log</span>
          </button>
        </div>
      </div>
    </header>
  );
}
