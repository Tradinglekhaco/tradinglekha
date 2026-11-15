"use client";

import React from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { playSound } from "@/lib/sound";
import { Logo } from "@/components/logo";
import { PlanBadge, PlanAvatarRing } from "@/components/plan-identifier";
import { ThemeToggle } from "@/components/theme-toggle";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { Avatar } from "@/components/base/avatar/avatar";
import { Button } from "react-aria-components";
import { performLogout } from "@/lib/auth-client";

interface MobileTopBarProps {
  isDrawerOpen: boolean;
  onToggleDrawer: () => void;
  onOpenLogTrade?: () => void;
  user?: any;
  currentAvatar?: string | null;
}

export function MobileTopBar({
  isDrawerOpen,
  onToggleDrawer,
  user,
  currentAvatar,
}: MobileTopBarProps) {
  return (
    <header className="sticky top-0 z-40 md:hidden w-full border-b border-border bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top,0px)] transition-colors duration-200">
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

          <Link href="/dashboard" className="flex items-center cursor-pointer shrink-0 py-0.5" title="Tradinglekha Dashboard">
            <Logo className="h-9 sm:h-10 w-auto object-contain scale-[1.1] origin-left" />
          </Link>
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
                <Dropdown.Item href="/dashboard/settings?tab=subscription" label="Membership & Plan" />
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
