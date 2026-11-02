"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Bell } from "lucide-react";
import { playSound } from "@/lib/sound";
import { PlanBadge, PlanAvatarRing } from "@/components/plan-identifier";
import { ThemeToggle } from "@/components/theme-toggle";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { Avatar } from "@/components/base/avatar/avatar";
import { Button } from "react-aria-components";
import { performLogout } from "@/lib/auth-client";

interface MobileTopBarProps {
  isDrawerOpen: boolean;
  onToggleDrawer: () => void;
  onOpenLogTrade: () => void;
  user?: any;
  currentAvatar?: string | null;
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
  currentAvatar,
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

        {/* Right: Theme Toggle + Notification Bell + User Profile Avatar */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* 1. Theme Toggle (In Top Nav Only) */}
          <div className="scale-90 origin-right">
            <ThemeToggle />
          </div>

          {/* 2. Notification Bell Dropdown */}
          <Dropdown.Root>
            <Button
              className="relative w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors outline-none cursor-pointer bg-transparent border-none p-0 focus:outline-none"
              aria-label="Notifications"
            >
              <Bell size={18} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full border border-card" />
            </Button>
            <Dropdown.Popover className="w-72 p-0 bg-card rounded-2xl shadow-xl border border-border z-50">
              <div className="p-3 border-b border-border flex justify-between items-center bg-card rounded-t-2xl">
                <span className="font-bold text-sm text-foreground">Notifications</span>
                <span className="text-[11px] text-primary cursor-pointer hover:underline">
                  Mark all read
                </span>
              </div>
              <div className="p-2 bg-card rounded-b-2xl max-h-60 overflow-y-auto custom-scrollbar">
                <Dropdown.Menu className="p-0 outline-none space-y-1">
                  <Dropdown.Item className="p-2.5 rounded-xl hover:bg-secondary/70 transition-colors cursor-pointer" unstyled>
                    <p className="text-xs font-semibold text-foreground">Broker Sync Verified</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Live trades connected &amp; integrity audited</p>
                  </Dropdown.Item>
                  <Dropdown.Item className="p-2.5 rounded-xl hover:bg-secondary/70 transition-colors cursor-pointer" unstyled>
                    <p className="text-xs font-semibold text-foreground">Risk Guardrail</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Daily discipline streak active • Stay on plan</p>
                  </Dropdown.Item>
                </Dropdown.Menu>
              </div>
            </Dropdown.Popover>
          </Dropdown.Root>

          {/* 3. User Profile Avatar Dropdown */}
          <Dropdown.Root>
            <Button className="outline-none cursor-pointer border-none bg-transparent p-0 focus:outline-none ml-0.5">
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
            </Button>
            <Dropdown.Popover className="w-56 p-1.5 bg-card rounded-2xl shadow-xl border border-border z-50">
              <div className="px-2.5 py-2 border-b border-border mb-1 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-xs text-foreground truncate">
                    {user?.fullName || "Trader"}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {user?.email}
                  </p>
                </div>
                <PlanBadge plan={user?.tier} size="sm" />
              </div>
              <Dropdown.Menu className="outline-none space-y-0.5">
                <Dropdown.Item href="/dashboard/settings" label="Profile Settings" />
                <Dropdown.Item href="/pricing" label="Membership & Plan" />
                <Dropdown.Item href="/dashboard/support" label="Help & Support" />
                <Dropdown.Separator />
                <Dropdown.Item
                  onAction={() => performLogout("/")}
                  label="Log out"
                  className="text-rose-600 data-[focused]:bg-rose-50 dark:data-[focused]:bg-rose-500/10 data-[focused]:text-rose-600 cursor-pointer"
                />
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown.Root>
        </div>
      </div>
    </header>
  );
}
