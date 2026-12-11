"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, Settings } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface CachedNavUser {
  fullName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  tier?: string | null;
  isPro?: boolean;
  isPremium?: boolean;
}

export function PublicNavAuth({
  onMenuOpen,
}: {
  onMenuOpen?: () => void;
}) {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [navUser, setNavUser] = useState<CachedNavUser | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let hasCachedAuth = false;
    try {
      const rawUser = localStorage.getItem("tradinglekha_user");
      const cachedTier = localStorage.getItem("tradinglekha_tier");
      const cachedProfiles = localStorage.getItem("tradinglekha_user_profiles");
      if (rawUser) {
        setNavUser(JSON.parse(rawUser));
        setIsLoggedIn(true);
        hasCachedAuth = true;
      } else if (cachedTier || cachedProfiles) {
        setNavUser({ tier: cachedTier || "basic" });
        setIsLoggedIn(true);
        hasCachedAuth = true;
      }
    } catch {}

    // Avoid firing /api/user/profile on every public page navigation for visitors
    try {
      const lastChecked = Number(sessionStorage.getItem("tradinglekha_public_auth_checked_at") || "0");
      const hasAvatar = Boolean(
        hasCachedAuth && JSON.parse(localStorage.getItem("tradinglekha_user") || "{}")?.avatarUrl
      );
      if (lastChecked && Date.now() - lastChecked < 5 * 60 * 1000 && (!hasCachedAuth || hasAvatar)) {
        return;
      }
      // If visitor has no cached session in localStorage, still do one initial check per 5m window
      sessionStorage.setItem("tradinglekha_public_auth_checked_at", String(Date.now()));
      if (!hasCachedAuth && lastChecked > 0) return;
    } catch {}

    fetch("/api/user/profile", { method: "GET" })
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.user) {
            setNavUser(data.user);
            try {
              localStorage.setItem("tradinglekha_user", JSON.stringify(data.user));
            } catch {}
          }
          setIsLoggedIn(true);
        } else if (res.status === 401) {
          setIsLoggedIn(false);
          setNavUser(null);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [dropdownOpen]);

  const handleLogout = async () => {
    setDropdownOpen(false);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      localStorage.removeItem("tradinglekha_user");
      localStorage.removeItem("tradinglekha_tier");
      localStorage.removeItem("tradinglekha_user_profiles");
    } catch {}
    setIsLoggedIn(false);
    setNavUser(null);
    router.refresh();
  };

  if (isLoggedIn) {
    const displayName = navUser?.fullName?.trim() || navUser?.email?.split("@")[0] || "Trader";
    const initial = displayName.charAt(0).toUpperCase() || "T";
    const tierLabel =
      navUser?.tier === "premium" || navUser?.isPremium
        ? "Premium"
        : navUser?.tier === "pro" || navUser?.isPro
        ? "Pro"
        : "Essential";

    return (
      <div className="relative flex items-center gap-2 shrink-0" ref={dropdownRef}>
        {/* Mobile & Tablet: Initial Avatar + Chevron Pill */}
        <button
          type="button"
          onClick={() => {
            onMenuOpen?.();
            setDropdownOpen((prev) => !prev);
          }}
          aria-expanded={dropdownOpen}
          aria-label="Account menu"
          className="xl:hidden inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
        >
          {navUser?.avatarUrl ? (
            <img
              src={navUser.avatarUrl}
              alt={displayName}
              className="w-7 h-7 rounded-full object-cover bg-zinc-100 dark:bg-zinc-800 shrink-0"
            />
          ) : (
            <span className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initial}
            </span>
          )}
          <ChevronDown
            size={14}
            className={`text-zinc-600 dark:text-zinc-300 transition-transform duration-200 ${
              dropdownOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Desktop: Dashboard button */}
        <Link
          href="/dashboard"
          className="hidden xl:inline-flex text-sm font-bold text-white bg-emerald-500 px-5 py-2.5 rounded-full hover:bg-emerald-600 hover:scale-105 transition-all shadow-md whitespace-nowrap shrink-0"
        >
          Dashboard
        </Link>

        {/* Account Dropdown Card */}
        <AnimatePresence>
          {dropdownOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="xl:hidden absolute right-0 top-[calc(100%+10px)] w-64 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0B0B0D] shadow-xl p-4 space-y-3 z-[60]"
            >
              <div className="space-y-1">
                <p className="text-sm font-bold text-zinc-900 dark:text-white truncate">
                  {displayName}
                </p>
                {navUser?.email && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {navUser.email}
                  </p>
                )}
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-md border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-white/5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
                  {tierLabel}
                </span>
              </div>

              <div className="border-t border-zinc-100 dark:border-white/10 pt-2.5 space-y-1">
                <Link
                  href="/dashboard"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
                >
                  <LayoutDashboard size={15} className="text-zinc-500" />
                  <span>Dashboard</span>
                </Link>
                <Link
                  href="/dashboard/settings?tab=subscription"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
                >
                  <Settings size={15} className="text-zinc-500" />
                  <span>Settings &amp; Plan</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <LogOut size={15} />
                  <span>Log out</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
      <Link
        href="/auth/login"
        className="text-sm font-bold text-zinc-500 dark:text-zinc-400 hover:text-foreground transition-colors hidden sm:inline-block whitespace-nowrap shrink-0"
      >
        Log in
      </Link>
      <Link
        href="/auth/signup"
        className="text-xs sm:text-sm font-bold text-white bg-zinc-900 dark:text-zinc-900 dark:bg-white px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full hover:scale-105 transition-transform shadow-md whitespace-nowrap shrink-0"
      >
        Get Started
      </Link>
    </div>
  );
}
