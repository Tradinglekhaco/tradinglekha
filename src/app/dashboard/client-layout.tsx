"use client";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Inter } from "next/font/google";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  TrendingUp,
  Calendar as CalendarIcon,
  BarChart3,
  BrainCircuit,
  Link2,
  Settings,
  Plus,
  Search,
  Bell,
  Menu,
  X,
  Trophy,
  Target,
  ChevronLeft,
  Zap,
  User,
  ChevronRight,
  GraduationCap, // <-- ADD THIS ICON
  PlayCircle,
  Sparkles,
  HelpCircle,
  Image as ImageIcon,
  FileText,
  Globe,
  Lock,
  Crown,
  ShieldCheck,
  Star,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo, LogoLink } from "@/components/logo";
const LogTradeModal = dynamic(
  () => import("@/components/log-trade-modal").then((m) => m.LogTradeModal),
  { ssr: false }
);
import { AccountSwitcher } from "@/components/account-switcher";
import { isAccountReadOnlyForTier } from "@/lib/trade-accounts";
import { PlanBadge, PlanAvatarRing, ProDiamondIcon } from "@/components/plan-identifier";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { Input } from "@/components/base/input/input";
import { Avatar } from "@/components/base/avatar/avatar";
import { Button } from "react-aria-components";
import { performLogout } from "@/lib/auth-client";
import {
  setCacheUserId,
  dedupedFetch,
  invalidateClientCache,
  setTradesInMemory,
  setStoredTrades,
  DB_SYNC_INTERVAL_MS,
} from "@/lib/client-cache";
import { EmailVerificationBanner } from "@/components/email-verification-banner";
const MoodCheckinModal = dynamic(
  () => import("@/components/mood-checkin-modal").then((m) => m.MoodCheckinModal),
  { ssr: false }
);
import { DailyLossAlertBanner } from "@/components/daily-loss-alert-banner";
const ShareStatsCardButton = dynamic(
  () => import("@/components/share-stats-card-modal").then((m) => m.ShareStatsCardButton),
  { ssr: false }
);
import { syncDominantCurrency } from "@/lib/currency";
import { MobileTopBar } from "@/components/mobile/mobile-top-bar";
import { MobileDrawer } from "@/components/mobile/mobile-drawer";
import { FloatingActionButton } from "@/components/mobile/floating-action-btn";
import { playSound } from "@/lib/sound";
import { useNotifications, formatRelativeTime } from "@/lib/notifications";
import { motion, AnimatePresence } from "framer-motion";
import { WelcomeSplash, consumeWelcomeTrigger } from "@/components/welcome-splash";
import { FeedbackModal, FeedbackType } from "@/components/feedback-modal";
import { DashboardUserProvider, useDashboardUser } from "@/components/dashboard-user-context";
import { CountryPromptModal } from "@/components/country-prompt-modal";
import { CountryFlag } from "@/components/country-flag";
import { extractUserCountry } from "@/lib/countries";
import {
  getTradeDrafts,
  deleteTradeDraft,
  formatDraftTimestamp,
  syncTradeDraftsFromServer,
  TRADE_DRAFTS_EVENT,
  type TradeDraft,
} from "@/lib/trade-drafts";
import { Trash2, FileEdit } from "lucide-react";

const inter = Inter({ subsets: ["latin"] });

export function DashboardClientLayout({
  children,
  user: initialUser,
}: Readonly<{
  children: React.ReactNode;
  user?: any;
}>) {
  return (
    <DashboardUserProvider initialUser={initialUser}>
      <DashboardClientLayoutInner>{children}</DashboardClientLayoutInner>
    </DashboardUserProvider>
  );
}

function DashboardClientLayoutInner({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, isUserLoading, refreshUser, updateUser } = useDashboardUser();
  const [countrySavedInSession, setCountrySavedInSession] = useState(false);
  const userCountry = useMemo(() => extractUserCountry(user), [user]);
  const { setTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [optimisticPath, setOptimisticPath] = useState<string | null>(null);
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const prevNavIndexRef = useRef<number>(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileNavHidden, setMobileNavHidden] = useState(false);
  const lastMainScrollTopRef = useRef(0);

  useEffect(() => {
    setMobileNavHidden(false);
    lastMainScrollTopRef.current = 0;
  }, [pathname]);

  const handleMainScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const st = Math.max(0, Math.min(el.scrollTop, maxScroll));
    const prev = lastMainScrollTopRef.current;
    // Ignore rubber-band / bottom-boundary jitter so header never bounces at page end
    if (st >= maxScroll - 24 && maxScroll > 80) {
      lastMainScrollTopRef.current = st;
      return;
    }
    const delta = st - prev;
    if (st <= 16) {
      setMobileNavHidden((h) => (h ? false : h));
    } else if (delta < -12) {
      setMobileNavHidden((h) => (h ? false : h));
    } else if (st > 56 && delta > 12) {
      setMobileNavHidden((h) => (h ? h : true));
    }
    lastMainScrollTopRef.current = st;
  }, []);
  const [isLogTradeModalOpen, setIsLogTradeModalOpen] = useState(false);
  const [logTradeFastMode, setLogTradeFastMode] = useState<boolean>(false);
  const [showMobileLogModeSheet, setShowMobileLogModeSheet] = useState(false);
  const [selectedTradeDraft, setSelectedTradeDraft] = useState<TradeDraft | null>(null);
  const [tradeDrafts, setTradeDrafts] = useState<TradeDraft[]>([]);
  const [showTradeDraftMenu, setShowTradeDraftMenu] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setTradeDrafts(getTradeDrafts(user?.id));
    syncTradeDraftsFromServer(user?.id).then((serverDrafts) => {
      setTradeDrafts(serverDrafts);
    });
    const onDraftsUpdated = (e: any) => {
      if (Array.isArray(e?.detail)) setTradeDrafts(e.detail);
      else setTradeDrafts(getTradeDrafts(user?.id));
    };
    window.addEventListener(TRADE_DRAFTS_EVENT, onDraftsUpdated);
    return () => window.removeEventListener(TRADE_DRAFTS_EVENT, onDraftsUpdated);
  }, [user?.id]);

  const [activeAccountReadOnly, setActiveAccountReadOnly] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const evaluateReadOnly = (accId?: string | null) => {
      const targetId = accId || localStorage.getItem("tradinglekha_active_account") || "profile_1";
      const tier = user?.tier || localStorage.getItem("tradinglekha_tier") || "basic";
      setActiveAccountReadOnly(isAccountReadOnlyForTier(targetId, tier));
    };
    evaluateReadOnly();
    const onAccountChanged = (e: any) => {
      evaluateReadOnly(e?.detail?.id);
    };
    const onProfilesUpdated = () => {
      evaluateReadOnly();
    };
    window.addEventListener("accountChanged", onAccountChanged);
    window.addEventListener("accountProfilesUpdated", onProfilesUpdated);
    return () => {
      window.removeEventListener("accountChanged", onAccountChanged);
      window.removeEventListener("accountProfilesUpdated", onProfilesUpdated);
    };
  }, [user?.tier]);

  const handleOpenTradeLogger = useCallback(() => {
    if (activeAccountReadOnly) {
      toast.error("This account is in Read-Only mode on your current plan. Switch to Primary Account or upgrade to log trades.");
      return;
    }
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setTradeDrafts(getTradeDrafts(user?.id));
      setShowMobileLogModeSheet(true);
      return;
    }
    const latest = getTradeDrafts(user?.id);
    setTradeDrafts(latest);
    if (latest.length > 0) {
      setShowTradeDraftMenu((prev) => !prev);
      return;
    }
    setSelectedTradeDraft(null);
    setLogTradeFastMode(false);
    setIsLogTradeModalOpen(true);
  }, [user?.id, activeAccountReadOnly]);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [greeting, setGreeting] = useState("Welcome");
  const [currentAvatar, setCurrentAvatar] = useState(user?.avatarUrl);
  useEffect(() => {
    if (user?.avatarUrl) setCurrentAvatar(user.avatarUrl);
  }, [user?.avatarUrl]);
  const [showWelcomeSplash, setShowWelcomeSplash] = useState(false);
  const [welcomeVariant, setWelcomeVariant] = useState<"new" | "returning">("returning");
  const hasCheckedWelcomeRef = useRef(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState<FeedbackType>("SUGGESTION");

  const openFeedback = useCallback((type: FeedbackType) => {
    setFeedbackType(type);
    setFeedbackModalOpen(true);
  }, []);

  const handleWelcomeComplete = useCallback(() => {
    setShowWelcomeSplash(false);
  }, []);

  // Sync saved theme preference from user profile on new devices / browsers
  const hasSyncedThemeRef = useRef(false);
  useEffect(() => {
    if (hasSyncedThemeRef.current || !user?.id) return;
    const savedTheme = (user?.publicProfileConfig as any)?.uiTheme;
    if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
      hasSyncedThemeRef.current = true;
      try {
        const localTheme = localStorage.getItem("theme");
        if (!localTheme || localTheme === "system") {
          setTheme(savedTheme);
        }
      } catch {}
    }
  }, [user?.id, user?.publicProfileConfig, setTheme]);

  useEffect(() => {
    if (hasCheckedWelcomeRef.current) return;
    if (isUserLoading || !user?.id) return;
    hasCheckedWelcomeRef.current = true;
    const trigger = consumeWelcomeTrigger(user.id);
    if (trigger) {
      setWelcomeVariant(trigger);
      setShowWelcomeSplash(true);
    }
  }, [isUserLoading, user?.id]);

  // Pre-warm /api/trades immediately on layout mount (runs behind WelcomeSplash & on slow mobile links)
  useEffect(() => {
    if (!user?.id) return;
    setCacheUserId(user.id);
    dedupedFetch<any[]>("/api/trades", {
      tags: ["trades"],
      cacheTtlMs: DB_SYNC_INTERVAL_MS,
    })
      .then((trades) => {
        if (Array.isArray(trades)) {
          setTradesInMemory(trades);
          setStoredTrades(trades, user.id);
        }
      })
      .catch(() => {});
  }, [user?.id]);
  const { notifications, unreadCount, markAllAsRead, clearAll } = useNotifications();
  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [showBellPointer, setShowBellPointer] = useState(false);
  const seenBroadcastIdsRef = useRef<Set<string>>(new Set());
  const initialBroadcastLoadRef = useRef(false);
  const lastBroadcastFetchAtRef = useRef(0);

  const readBroadcastStorageSet = useCallback((kind: "read" | "dismissed"): Set<string> => {
    if (typeof window === "undefined" || !user?.id) return new Set();
    try {
      const raw = localStorage.getItem(`tl_${kind}_broadcasts_${user.id}`);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr.map(String) : []);
    } catch {
      return new Set();
    }
  }, [user?.id]);

  const writeBroadcastStorageSet = useCallback((kind: "read" | "dismissed", ids: Set<string>) => {
    if (typeof window === "undefined" || !user?.id) return;
    try {
      localStorage.setItem(`tl_${kind}_broadcasts_${user.id}`, JSON.stringify(Array.from(ids)));
    } catch {}
  }, [user?.id]);

  const fetchBroadcastNotifications = useCallback(async (force = false) => {
    if (!user?.id) return;
    const now = Date.now();
    if (!force && now - lastBroadcastFetchAtRef.current < 10000) return;
    lastBroadcastFetchAtRef.current = now;
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      const serverRows = Array.isArray(json.notifications) ? json.notifications : [];
      const activeIds = new Set(serverRows.map((r: any) => String(r.id)));

      // Prune deleted admin broadcast IDs from local read/dismissed caches so deleted alerts never linger
      const readSet = readBroadcastStorageSet("read");
      const dismissedSet = readBroadcastStorageSet("dismissed");
      let prunedRead = false;
      let prunedDismissed = false;
      for (const id of Array.from(readSet)) {
        if (!activeIds.has(id)) {
          readSet.delete(id);
          prunedRead = true;
        }
      }
      for (const id of Array.from(dismissedSet)) {
        if (!activeIds.has(id)) {
          dismissedSet.delete(id);
          prunedDismissed = true;
        }
      }
      if (prunedRead) writeBroadcastStorageSet("read", readSet);
      if (prunedDismissed) writeBroadcastStorageSet("dismissed", dismissedSet);

      // Remove deleted IDs from seen ref too
      for (const id of Array.from(seenBroadcastIdsRef.current)) {
        if (!activeIds.has(id)) seenBroadcastIdsRef.current.delete(id);
      }

      // Apply local read/dismissed flags on top of server state so seen/cleared alerts never reappear
      const visibleRows = serverRows
        .filter((r: any) => !dismissedSet.has(String(r.id)))
        .map((r: any) => ({
          ...r,
          read: Boolean(r.read || readSet.has(String(r.id))),
        }));

      setBroadcasts(visibleRows);

      const unreadRows = visibleRows.filter((r: any) => !r.read);
      if (unreadRows.length === 0) {
        setShowBellPointer(false);
      }
      if (!initialBroadcastLoadRef.current) {
        initialBroadcastLoadRef.current = true;
        visibleRows.forEach((r: any) => seenBroadcastIdsRef.current.add(r.id));
        if (unreadRows.length > 0) {
          setShowBellPointer(true);
        }
      } else {
        unreadRows.forEach((r: any) => {
          if (!seenBroadcastIdsRef.current.has(r.id)) {
            seenBroadcastIdsRef.current.add(r.id);
            setShowBellPointer(true);
            toast.info(r.title, { description: r.message });
          }
        });
      }
    } catch {}
  }, [user?.id, readBroadcastStorageSet, writeBroadcastStorageSet]);

  const syncVersionsRef = useRef<{
    tradesVersion?: string;
    notesVersion?: string;
    screenshotsVersion?: string;
    setupsVersion?: string;
  } | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    fetchBroadcastNotifications(true);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchBroadcastNotifications(true);
      }
    }, 30000);
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        fetchBroadcastNotifications(false);
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [user?.id, fetchBroadcastNotifications]);

  // Cross-device real-time sync check: detects DB changes from other devices/tabs and refreshes only affected page content
  const localMutationAtRef = useRef<{ trades: number; notes: number; screenshots: number; setups: number }>({
    trades: 0,
    notes: 0,
    screenshots: 0,
    setups: 0,
  });

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    let syncChannel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        syncChannel = new BroadcastChannel("tradinglekha_sync");
        syncChannel.onmessage = (event) => {
          if (cancelled) return;
          const kind = event?.data?.type;
          if (kind === "trades") {
            invalidateClientCache(["trades", "leaderboard"]);
            window.dispatchEvent(new CustomEvent("remoteTradesChanged"));
          } else if (kind === "notes") {
            window.dispatchEvent(new CustomEvent("remoteNotesChanged"));
          } else if (kind === "screenshots") {
            window.dispatchEvent(new CustomEvent("remoteScreenshotsChanged"));
          } else if (kind === "setups") {
            window.dispatchEvent(new CustomEvent("remoteSetupsChanged"));
          }
        };
      }
    } catch {}

    const notifyOtherTabs = (type: "trades" | "notes" | "screenshots" | "setups") => {
      try {
        syncChannel?.postMessage({ type, ts: Date.now() });
      } catch {}
    };

    const markTrades = () => {
      localMutationAtRef.current.trades = Date.now();
      notifyOtherTabs("trades");
    };
    const markNotes = () => {
      localMutationAtRef.current.notes = Date.now();
      notifyOtherTabs("notes");
    };
    const markScreenshots = () => {
      localMutationAtRef.current.screenshots = Date.now();
      notifyOtherTabs("screenshots");
    };
    const markSetups = () => {
      localMutationAtRef.current.setups = Date.now();
      notifyOtherTabs("setups");
    };

    window.addEventListener("tradeSaved", markTrades);
    window.addEventListener("tradeUpdated", markTrades);
    window.addEventListener("tradeDeleted", markTrades);
    window.addEventListener("tradesBatchDeleted", markTrades);
    window.addEventListener("tradesBatchMoved", markTrades);
    window.addEventListener("tradesBatchLogged", markTrades);
    window.addEventListener("tradesBatchConfirmed", markTrades);
    window.addEventListener("personalNotesUpdated", markNotes);
    window.addEventListener("studyScreenshotsUpdated", markScreenshots);
    window.addEventListener("playbookUpdated", markSetups);

    let lastSyncCheckAt = 0;
    const checkSyncVersion = async () => {
      if (cancelled || document.visibilityState !== "visible") return;
      const nowTs = Date.now();
      if (nowTs - lastSyncCheckAt < 2000) return;
      lastSyncCheckAt = nowTs;
      try {
        const res = await fetch("/api/sync/version", { cache: "no-store" });
        if (!res.ok) return;
        const next = await res.json();
        const prev = syncVersionsRef.current;
        syncVersionsRef.current = next;
        if (!prev) return;

        const now = Date.now();
        if (prev.tradesVersion !== next.tradesVersion && now - localMutationAtRef.current.trades > 4000) {
          invalidateClientCache(["trades", "leaderboard"]);
          window.dispatchEvent(new CustomEvent("remoteTradesChanged"));
        }
        if (prev.notesVersion !== next.notesVersion && now - localMutationAtRef.current.notes > 4000) {
          window.dispatchEvent(new CustomEvent("remoteNotesChanged"));
        }
        if (prev.screenshotsVersion !== next.screenshotsVersion && now - localMutationAtRef.current.screenshots > 4000) {
          window.dispatchEvent(new CustomEvent("remoteScreenshotsChanged"));
        }
        if (prev.setupsVersion !== next.setupsVersion && now - localMutationAtRef.current.setups > 4000) {
          window.dispatchEvent(new CustomEvent("remoteSetupsChanged"));
        }
      } catch {}
    };

    checkSyncVersion();
    const syncTimer = setInterval(checkSyncVersion, 15000);
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") checkSyncVersion();
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      cancelled = true;
      clearInterval(syncTimer);
      try { syncChannel?.close(); } catch {}
      window.removeEventListener("tradeSaved", markTrades);
      window.removeEventListener("tradeUpdated", markTrades);
      window.removeEventListener("tradeDeleted", markTrades);
      window.removeEventListener("tradesBatchDeleted", markTrades);
      window.removeEventListener("tradesBatchMoved", markTrades);
      window.removeEventListener("tradesBatchLogged", markTrades);
      window.removeEventListener("tradesBatchConfirmed", markTrades);
      window.removeEventListener("personalNotesUpdated", markNotes);
      window.removeEventListener("studyScreenshotsUpdated", markScreenshots);
      window.removeEventListener("playbookUpdated", markSetups);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [user?.id]);

  const [subExpiryRead, setSubExpiryRead] = useState(false);
  const [subExpiryDismissed, setSubExpiryDismissed] = useState(false);

  const subscriptionExpiryNotification = useMemo(() => {
    if (!user?.subscriptionPeriodEnd) return null;
    const endMs = new Date(user.subscriptionPeriodEnd).getTime();
    if (!Number.isFinite(endMs)) return null;
    const daysLeft = Math.ceil((endMs - Date.now()) / (24 * 60 * 60 * 1000));
    if (daysLeft > 7 || daysLeft < 0) return null;

    const endKey = String(user.subscriptionPeriodEnd).slice(0, 10);
    let alreadyDismissed = subExpiryDismissed;
    if (!alreadyDismissed && typeof window !== "undefined") {
      try {
        alreadyDismissed = localStorage.getItem(`tl_sub_exp_dismissed_${endKey}`) === "1";
      } catch {}
    }
    if (alreadyDismissed) return null;

    let alreadyRead = subExpiryRead;
    if (!alreadyRead && typeof window !== "undefined") {
      try {
        alreadyRead = localStorage.getItem(`tl_sub_exp_read_${endKey}`) === "1";
      } catch {}
    }

    const planLabel = (user.tier || user.plan || "Pro").toString().toUpperCase();
    return {
      id: `sub_exp_${endKey}`,
      type: "subscription_expiring" as const,
      title: daysLeft <= 1 ? `${planLabel} Plan Expires Tomorrow` : `${planLabel} Plan Expiring in ${daysLeft} Days`,
      message: `Your ${planLabel} subscription ends on ${new Date(endMs).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}. Renew to keep uninterrupted access.`,
      timestamp: endMs - 7 * 24 * 60 * 60 * 1000,
      read: alreadyRead,
      link: "/pricing",
    };
  }, [user?.subscriptionPeriodEnd, user?.tier, user?.plan, subExpiryRead]);

  const handleMarkAllNotificationsRead = async () => {
    markAllAsRead();
    setShowBellPointer(false);
    if (user?.subscriptionPeriodEnd && typeof window !== "undefined") {
      try {
        const endKey = String(user.subscriptionPeriodEnd).slice(0, 10);
        localStorage.setItem(`tl_sub_exp_read_${endKey}`, "1");
        setSubExpiryRead(true);
      } catch {}
    }
    const allIds = broadcasts.map((b) => String(b.id));
    if (allIds.length > 0) {
      const readSet = readBroadcastStorageSet("read");
      allIds.forEach((id) => readSet.add(id));
      writeBroadcastStorageSet("read", readSet);
      setBroadcasts((prev) => prev.map((b) => ({ ...b, read: true })));
      try {
        await fetch("/api/notifications/read", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: allIds }),
        });
      } catch {}
    }
  };

  const handleClearAllNotifications = async () => {
    clearAll();
    setShowBellPointer(false);
    const allIds = broadcasts.map((b) => String(b.id));
    if (allIds.length > 0) {
      const dismissedSet = readBroadcastStorageSet("dismissed");
      const readSet = readBroadcastStorageSet("read");
      allIds.forEach((id) => {
        dismissedSet.add(id);
        readSet.add(id);
      });
      writeBroadcastStorageSet("dismissed", dismissedSet);
      writeBroadcastStorageSet("read", readSet);
    }
    setBroadcasts([]);
    if (user?.subscriptionPeriodEnd && typeof window !== "undefined") {
      try {
        const endKey = String(user.subscriptionPeriodEnd).slice(0, 10);
        localStorage.setItem(`tl_sub_exp_read_${endKey}`, "1");
        localStorage.setItem(`tl_sub_exp_dismissed_${endKey}`, "1");
        setSubExpiryRead(true);
        setSubExpiryDismissed(true);
      } catch {}
    }
    if (allIds.length > 0) {
      try {
        await fetch("/api/notifications/read", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: allIds, dismiss: true }),
        });
      } catch {}
    }
  };

  const mergedNotifications = useMemo(() => {
    const list = [
      ...(subscriptionExpiryNotification ? [subscriptionExpiryNotification] : []),
      ...broadcasts,
      ...notifications.filter((n) => n.type === "subscription_expiring" || n.type === "announcement"),
    ];
    return list
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
      .slice(0, 9);
  }, [broadcasts, notifications, subscriptionExpiryNotification]);

  const unreadBroadcastCount = useMemo(
    () =>
      broadcasts.filter((b) => !b.read).length +
      (subscriptionExpiryNotification && !subscriptionExpiryNotification.read ? 1 : 0),
    [broadcasts, subscriptionExpiryNotification]
  );
  const totalUnreadCount = unreadCount + unreadBroadcastCount;

  useEffect(() => {
    setOptimisticPath(null);
  }, [pathname]);

  useEffect(() => {
    syncDominantCurrency();
    const onAccountChanged = (e: any) => {
      syncDominantCurrency(undefined, e?.detail?.id, true);
    };
    window.addEventListener("accountChanged", onAccountChanged);
    return () => window.removeEventListener("accountChanged", onAccountChanged);
  }, []);

  useEffect(() => {
    if (user?.avatarUrl) {
      setCurrentAvatar(user.avatarUrl);
    }
    if (typeof window !== "undefined" && user) {
      if (user.id) {
        setCacheUserId(user.id);
      }
      const tier = (user.tier || user.plan || (user.isPremium ? "premium" : user.isPro ? "pro" : "basic")).toLowerCase();
      localStorage.setItem("tradinglekha_tier", tier);
      try {
        localStorage.setItem("tradinglekha_user", JSON.stringify({
          ...user,
          tier,
          plan: tier.toUpperCase(),
        }));
      } catch {}
    }
  }, [user?.id, user?.avatarUrl, user?.tier, user?.plan, user?.isPremium, user?.isPro]);

  useEffect(() => {
    const onProfileUpdated = (e: any) => {
      if (e.detail?.avatarUrl) {
        setCurrentAvatar(e.detail.avatarUrl);
      }
    };
    window.addEventListener("userProfileUpdated", onProfileUpdated);
    return () => window.removeEventListener("userProfileUpdated", onProfileUpdated);
  }, []);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 17) setGreeting("Good afternoon");
    else setGreeting("Good evening");
  }, []);

  const firstName = (
    user?.fullName ||
    user?.username ||
    user?.email?.split("@")[0] ||
    ""
  )
    .trim()
    .split(/\s+/)[0] || "";
  const activeRoute = optimisticPath ?? pathname;

  const navSections = [
    {
      title: "Dashboard",
      items: [
        {
          href: "/dashboard",
          icon: <LayoutDashboard size={16} />,
          label: "Dashboard",
          active: activeRoute === "/dashboard",
        },
        {
          href: "/dashboard/analytics",
          icon: <BarChart3 size={16} />,
          label: "Analytics",
          active: activeRoute === "/dashboard/analytics",
          isProFeature: true,
        },
        {
          href: "/dashboard/calendar",
          icon: <CalendarIcon size={16} />,
          label: "Calendar",
          active: activeRoute === "/dashboard/calendar",
        },
      ],
    },
    {
      title: "Trading",
      items: [
        {
          href: "/dashboard/journal",
          icon: <TrendingUp size={16} />,
          label: "Trade Logs",
          active: activeRoute === "/dashboard/journal",
        },
        {
          href: "/dashboard/playbook",
          icon: <BookOpen size={16} />,
          label: "Playbook",
          active: activeRoute === "/dashboard/playbook",
        },
        {
          href: "/dashboard/notes",
          icon: <FileText size={16} />,
          label: "Study",
          active: activeRoute === "/dashboard/notes",
        },
        {
          href: "/dashboard/screenshots",
          icon: <ImageIcon size={16} />,
          label: "Screenshots",
          active: activeRoute === "/dashboard/screenshots",
        },
        {
          href: "/dashboard/replay",
          icon: <PlayCircle size={16} />,
          label: "Trade Replay",
          active: activeRoute === "/dashboard/replay",
          badge: "SOON",
        },
      ],
    },
    {
      title: "Performance",
      items: [
        {
          href: "/dashboard/discipline-board",
          icon: <Target size={16} />,
          label: "Discipline Tracker",
          active: activeRoute === "/dashboard/discipline-board",
          showLock: true,
        },
        {
          href: "/dashboard/leaderboard",
          icon: <Trophy size={16} />,
          label: "Leaderboard",
          active: activeRoute === "/dashboard/leaderboard",
          showStar: true,
        },
        {
          href: "/dashboard/coach",
          icon: <GraduationCap size={16} />,
          label: "Coach",
          active: activeRoute === "/dashboard/coach",
          badge: "SOON",
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          href: "/dashboard/settings",
          icon: <Settings size={16} />,
          label: "Settings & Profile",
          active: activeRoute === "/dashboard/settings",
        },
      ],
    },
  ];

  const navRouteOrder = useMemo(
    () => navSections.flatMap((s) => s.items.map((i) => i.href)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const idx = navRouteOrder.indexOf(pathname);
    if (idx !== -1 && idx !== prevNavIndexRef.current) {
      setNavDirection(idx > prevNavIndexRef.current ? 1 : -1);
      prevNavIndexRef.current = idx;
    }
  }, [pathname, navRouteOrder]);

  // Prefetch all dashboard sidebar routes on mount so side nav transitions are instant
  useEffect(() => {
    const timer = setTimeout(() => {
      navRouteOrder.forEach((href) => {
        try {
          router.prefetch(href);
        } catch {}
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [navRouteOrder, router]);

  const navigateWithDirection = useCallback(
    (href: string) => {
      const nextIdx = navRouteOrder.indexOf(href);
      const currIdx = navRouteOrder.indexOf(activeRoute);
      if (nextIdx !== -1 && currIdx !== -1 && nextIdx !== currIdx) {
        setNavDirection(nextIdx > currIdx ? 1 : -1);
        prevNavIndexRef.current = nextIdx;
      }
      setOptimisticPath(href);
      setIsMobileMenuOpen(false);
    },
    [navRouteOrder, activeRoute]
  );

  const renderNavLinks = (collapsed = false) => (
    <div className="space-y-3.5 pb-2">
      {navSections.map((section, idx) => {
        const itemsMarkup = section.items.map((item) => {
          const isProOrPremium = Boolean(
            user?.isPro ||
              user?.isPremium ||
              user?.tier === "pro" ||
              user?.tier === "premium"
          );
          const isPremiumOnly = Boolean(
            user?.isPremium || user?.tier === "premium"
          );
          const itemLocked = (item as any).isPremiumFeature
            ? !isPremiumOnly
            : !isProOrPremium;
          return (
            <NavItem
              key={item.href}
              href={item.href}
              isCollapsed={collapsed}
              icon={item.icon}
              label={item.label}
              active={item.active}
              onClick={() => navigateWithDirection(item.href)}
              isProFeature={(item as any).isProFeature}
              isPremiumFeature={(item as any).isPremiumFeature}
              showLock={(item as any).showLock}
              isLocked={itemLocked}
              activeBadgeIcon={(item as any).activeBadgeIcon}
              showStar={(item as any).showStar}
              badge={(item as any).badge}
            />
          );
        });

        return (
          <div key={section.title} className="space-y-1.5">
            {collapsed ? (
              idx > 0 && <div className="my-2 border-t border-border/50 mx-1" />
            ) : (
              <div className="px-2 pt-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground/70 select-none">
                {section.title}
              </div>
            )}
            {collapsed ? (
              <div className="space-y-1">{itemsMarkup}</div>
            ) : (
              <div className="rounded-2xl bg-secondary/30 border border-border/50 p-1.5 space-y-0.5">
                {itemsMarkup}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="bg-background text-foreground h-[100dvh] w-full font-sans transition-colors duration-300">
      <div className="flex h-[100dvh] overflow-hidden">
        
          {/* Desktop Sidebar */}
          <aside className={`flex-col hidden md:flex border-r border-border bg-background z-20 shrink-0 transition-all duration-300 ease-in-out overflow-hidden ${isCollapsed ? 'w-[80px]' : 'w-[230px]'}`}>
            <div className={`pt-6 pb-4 flex flex-col transition-all duration-300 ease-in-out ${isCollapsed ? 'items-center px-4' : 'px-3'}`}>
              <LogoLink
                isCollapsed={isCollapsed}
                className="h-9 md:h-14 w-auto transform origin-left"
              />
            </div>

            <nav
              className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar"
              data-lenis-prevent="true"
            >
              {renderNavLinks(isCollapsed)}
            </nav>

            <div className="p-4 border-t border-border bg-secondary/50 flex flex-col gap-3">
              {!isCollapsed ? (
                <LogTradeModal />
              ) : (
                <LogTradeModal customTrigger={
                  <button className="flex items-center justify-center p-2 rounded-md bg-[#2E5D9F] text-white hover:opacity-90 transition-opacity w-full" title="Log Trade">
                    <Plus size={20} />
                  </button>
                } />
              )}
              <div className="flex items-center justify-between gap-2 px-1">
                {!isCollapsed && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-[11px] text-muted-foreground uppercase font-mono font-medium tracking-wider">
                      PLAN
                    </span>
                    <PlanBadge plan={user?.tier} />
                  </div>
                )}
                <button 
                  onClick={() => setIsCollapsed(!isCollapsed)}
                  className={`flex items-center justify-center p-2 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors ${isCollapsed ? 'w-full' : 'ml-auto'}`}
                  title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                >
                  {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                </button>
              </div>
            </div>
          </aside>


        {/* Mobile Slide-out Drawer */}
        <MobileDrawer
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          user={user}
        />

        {/* Main Content */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col relative z-10 overflow-hidden bg-background">

          {/* Mobile Topbar */}
          <MobileTopBar
            isDrawerOpen={isMobileMenuOpen}
            onToggleDrawer={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            onOpenLogTrade={() => {
              if (activeAccountReadOnly) {
                toast.error("This account is in Read-Only mode on your current plan. Switch to Primary Account or upgrade to log trades.");
                return;
              }
              setTradeDrafts(getTradeDrafts(user?.id));
              setShowMobileLogModeSheet(true);
            }}
            user={user}
            currentAvatar={currentAvatar}
            mergedNotifications={mergedNotifications}
            totalUnreadCount={totalUnreadCount}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onClearAll={handleClearAllNotifications}
            onOpenFeedback={openFeedback}
            hiddenOnScroll={mobileNavHidden}
          />

          {/* Desktop Topbar */}
          <header className="h-16 hidden md:flex items-center justify-between px-4 md:px-8 border-b border-border bg-background/60 backdrop-blur-xl relative z-30">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="md:hidden p-2 -ml-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <Menu size={20} />
              </button>

              <div className="flex items-center gap-2.5">
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground tracking-tight" suppressHydrationWarning>
                      {firstName ? `${greeting}, ${firstName}` : greeting}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground hidden lg:inline">
                    Disciplined execution &amp; risk management
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 md:gap-6 relative">
              <div className="hidden lg:block">
                <AccountSwitcher isPro={user?.isPro} tier={user?.tier} />
              </div>
              <div className="hidden lg:block h-4 w-px bg-border"></div>

              <div className="flex items-center gap-3 md:gap-4 relative">
                <Link
                  href={user?.username ? `/@${user.username}` : "/dashboard/settings"}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold text-foreground transition-colors"
                  title={user?.username ? `Open /@${user.username} Persona` : "Set up your Persona"}
                >
                  <Globe size={14} className="text-emerald-500 shrink-0" />
                  <span className="hidden sm:inline">
                    {user?.username ? `@${user.username}` : "Persona"}
                  </span>
                </Link>

                <Link
                  href="/dashboard/support"
                  className="hidden md:inline-flex p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                  title="Help & Support Desk"
                >
                  <HelpCircle size={18} />
                </Link>

                <ThemeToggle />

                {/* Real Action-Driven & Admin Broadcast Notifications */}
                <div className="relative">
                  <Dropdown.Root>
                    <Button
                      onClick={() => {
                        if (showBellPointer) setShowBellPointer(false);
                      }}
                      className={`relative p-1.5 rounded-xl transition-all outline-none cursor-pointer border ${
                        totalUnreadCount > 0
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-500 ring-2 ring-emerald-500/30 shadow-[0_0_14px_rgba(16,185,129,0.45)] animate-pulse"
                          : "bg-transparent border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Bell size={18} />
                      {totalUnreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[9px] font-bold rounded-full border border-card flex items-center justify-center">
                          {totalUnreadCount > 9 ? "9+" : totalUnreadCount}
                        </span>
                      )}
                    </Button>
                    <Dropdown.Popover className="w-80 p-0 bg-card rounded-xl shadow-lg border border-border z-50">
                      <div className="p-3 border-b border-border flex justify-between items-center bg-card rounded-t-xl">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-foreground">
                            Notifications
                          </span>
                          {totalUnreadCount > 0 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-primary/10 text-primary rounded-full">
                              {totalUnreadCount > 9 ? "9+" : totalUnreadCount} new
                            </span>
                          )}
                        </div>
                        {mergedNotifications.length > 0 && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleMarkAllNotificationsRead}
                              className="text-[11px] text-primary cursor-pointer hover:underline bg-transparent border-none p-0 font-medium"
                            >
                              Mark read
                            </button>
                            <span className="text-muted-foreground/40">•</span>
                            <button
                              type="button"
                              onClick={handleClearAllNotifications}
                              className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground hover:underline bg-transparent border-none p-0"
                            >
                              Clear
                            </button>
                          </div>
                        )}
                      </div>
                      <div
                        className="p-2 bg-card rounded-b-xl max-h-72 overflow-y-auto custom-scrollbar space-y-1"
                        data-lenis-prevent="true"
                      >
                        {mergedNotifications.length === 0 ? (
                          <div className="py-8 text-center text-xs text-muted-foreground">
                            No notifications yet
                          </div>
                        ) : (
                          mergedNotifications.slice(0, 15).map((n) => {
                            const content = (
                              <div
                                key={n.id}
                                className={`p-2.5 rounded-lg border transition-colors ${
                                  n.read
                                    ? "bg-transparent border-transparent hover:bg-secondary/40"
                                    : "bg-primary/[0.04] border-primary/20 hover:bg-primary/[0.08]"
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-semibold text-foreground leading-tight flex items-center gap-1.5">
                                    {(n.type === "blog" || n.type === "announcement") && (
                                      <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                        {n.type === "blog" ? "Blog" : "New"}
                                      </span>
                                    )}
                                    {n.title}
                                  </p>
                                  <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0 font-mono">
                                    {formatRelativeTime(n.timestamp)}
                                  </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                                  {n.message}
                                </p>
                                {n.link && (
                                  <span className="text-[10px] font-semibold text-primary inline-flex items-center gap-1 mt-1 hover:underline">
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
                                className="block no-underline"
                              >
                                {content}
                              </a>
                            ) : (
                              <div key={n.id}>{content}</div>
                            );
                          })
                        )}
                      </div>
                    </Dropdown.Popover>
                  </Dropdown.Root>

                  {/* Instagram-style Pointer Badge on New Login / Unread Broadcast */}
                  {showBellPointer && unreadBroadcastCount > 0 && (
                    <div
                      onClick={() => setShowBellPointer(false)}
                      className="absolute right-0 top-full mt-2 z-50 cursor-pointer animate-in fade-in slide-in-from-top-1 duration-200"
                    >
                      <div className="relative bg-rose-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-lg whitespace-nowrap flex items-center gap-1.5">
                        <span className="absolute -top-1 right-2.5 w-2.5 h-2.5 bg-rose-500 rotate-45 rounded-[1px]" />
                        <Bell size={11} className="fill-white" />
                        <span>
                          {unreadBroadcastCount} new {unreadBroadcastCount === 1 ? "alert" : "alerts"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile */}
                <Dropdown.Root>
                  <Button className="outline-none cursor-pointer border-none bg-transparent p-0 focus:outline-none">
                    <PlanAvatarRing plan={user?.tier}>
                      <Avatar
                        src={
                          currentAvatar ||
                          user?.avatarUrl ||
                          "https://api.dicebear.com/7.x/notionists/svg?seed=Felix&backgroundColor=transparent"
                        }
                        alt="Avatar"
                        size="sm"
                        className="cursor-pointer"
                      />
                    </PlanAvatarRing>
                  </Button>
                  <Dropdown.Popover className="w-60 p-1.5 bg-card rounded-2xl shadow-xl border border-border">
                    <div className="px-2.5 py-2 border-b border-border mb-1 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm text-foreground flex items-center gap-1.5">
                          <span>{user?.fullName || "Trader"}</span>
                          {userCountry && (
                            <CountryFlag code={userCountry.code} name={userCountry.name} size="xs" />
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground truncate max-w-[130px]">
                          {user?.email}
                        </p>
                      </div>
                      <PlanBadge plan={user?.tier} size="sm" />
                    </div>
                    <Dropdown.Menu className="outline-none space-y-0.5">
                      <Dropdown.Item
                        href="/dashboard/settings"
                        label="Profile Settings"
                      />
                      <Dropdown.Item href="/dashboard/settings?tab=subscription" label="Membership & Plan" />
                      <Dropdown.Separator />
                      <Dropdown.Item
                        onAction={() => openFeedback("SUGGESTION")}
                        label="Suggest an Idea"
                        className="cursor-pointer"
                      />
                      <Dropdown.Item
                        onAction={() => openFeedback("REPORT")}
                        label="Report an Issue"
                        className="cursor-pointer"
                      />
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

          {/* Daily Loss Limit Warning / Stop-Trading Nudge */}
          <DailyLossAlertBanner userId={user?.id} />

          {/* Scrollable Page Content with Smooth Directional Vertical Slide */}
          <main
            onScroll={handleMainScroll}
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden w-full max-w-full min-w-0 px-4 pb-4 pt-[calc(3.5rem+env(safe-area-inset-top,0px)+1rem)] md:p-8 relative z-10 custom-scrollbar"
            data-lenis-prevent="true"
          >
            <motion.div
              key={pathname}
              initial={{
                opacity: 0.75,
                y: navDirection > 0 ? 6 : -6,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.14,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ willChange: "transform, opacity" }}
              className="max-w-[1400px] w-full min-w-0 mx-auto"
            >
              {activeAccountReadOnly && (
                <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                    <Lock size={16} className="text-amber-500 shrink-0" />
                    <span className="text-foreground font-medium">
                      <strong className="text-amber-500">Read-Only Account:</strong> You can view historical trades and analytics in this downgraded account, but adding, editing, or deleting is disabled on your current plan.
                    </span>
                  </div>
                  <Link
                    href="/pricing"
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0 self-start sm:self-center transition-colors"
                  >
                    Upgrade to Unlock
                  </Link>
                </div>
              )}
              {children}
            </motion.div>
          </main>

          <CountryPromptModal
            isOpen={!isUserLoading && Boolean(user?.id) && !userCountry && !countrySavedInSession}
            onSaved={async (_country, updatedUser) => {
              setCountrySavedInSession(true);
              if (updatedUser) {
                updateUser(updatedUser);
              }
              await refreshUser();
            }}
          />

          {/* Mobile Floating Action Button ("+" Log Trade) - Strictly restricted to Dashboard & Trade Logs (Journal) */}
          {(activeRoute === "/dashboard" || activeRoute === "/dashboard/journal") && (
            <FloatingActionButton
              onClick={handleOpenTradeLogger}
              isSheetOpen={isLogTradeModalOpen || isMobileMenuOpen || showTradeDraftMenu}
            />
          )}

          {/* Slide-up Drafts vs New Trade Selector (Mobile & Desktop) */}
          {showTradeDraftMenu && tradeDrafts.length > 0 && (
            <div
              className="fixed inset-0 z-[998] bg-black/30 backdrop-blur-[2px] flex items-end justify-end p-4 sm:p-6"
              onClick={() => setShowTradeDraftMenu(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.96 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-xs rounded-2xl border border-border bg-card shadow-2xl overflow-hidden mb-2"
              >
                <div className="px-4 py-2.5 border-b border-border/60 bg-muted/40 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <FileEdit size={12} className="text-amber-500" />
                    Trade Drafts ({tradeDrafts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTradeDraftMenu(false)}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-border/50">
                  {tradeDrafts.map((d) => (
                    <div
                      key={d.id}
                      onClick={() => {
                        setSelectedTradeDraft(d);
                        setShowTradeDraftMenu(false);
                        setIsLogTradeModalOpen(true);
                      }}
                      className="px-4 py-3 flex items-center justify-between gap-2 hover:bg-secondary/60 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {Array.isArray(d.csvTrades) && d.csvTrades.length > 0
                            ? `${d.csvFileName || "CSV Batch"} (${d.csvTrades.length} trades)`
                            : d.symbol?.trim() || "Untitled Trade"}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {Array.isArray(d.csvTrades) && d.csvTrades.length > 0
                            ? `CSV Batch · ${d.csvTrades.length} trades`
                            : d.tradeMode === "BINARY"
                            ? d.optionType || "Binary"
                            : d.side}{" "}
                          · {formatDraftTimestamp(d.savedAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const next = deleteTradeDraft(d.id, user?.id);
                          setTradeDrafts(next);
                          if (next.length === 0) setShowTradeDraftMenu(false);
                        }}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        aria-label="Delete draft"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTradeDraft(null);
                    setShowTradeDraftMenu(false);
                    setIsLogTradeModalOpen(true);
                  }}
                  className="w-full px-4 py-3 border-t border-border bg-primary/5 hover:bg-primary/10 text-xs font-semibold text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>New Trade</span>
                </button>
              </motion.div>
            </div>
          )}

          {/* Mobile Bottom Sheet: Choose Fast Log vs Normal Log */}
          <AnimatePresence>
            {showMobileLogModeSheet && (
              <div
                className="fixed inset-0 z-[10020] md:hidden bg-black/50 backdrop-blur-xs flex items-end"
                onClick={() => setShowMobileLogModeSheet(false)}
              >
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-t-3xl border-t border-border bg-card shadow-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-3"
                >
                  <div className="w-10 h-1 rounded-full bg-border mx-auto" />
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-foreground">Log a Trade</p>
                    <button
                      type="button"
                      onClick={() => setShowMobileLogModeSheet(false)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                      aria-label="Close"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTradeDraft(null);
                        setLogTradeFastMode(true);
                        setShowMobileLogModeSheet(false);
                        setIsLogTradeModalOpen(true);
                      }}
                      className="w-full px-3.5 py-3 rounded-2xl bg-primary/10 hover:bg-primary/15 border border-primary/25 text-left flex items-center gap-3 transition-colors cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                        <Zap size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground leading-tight">Fast Log</p>
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          Market, asset, currency, side, entry/exit &amp; brokerage
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTradeDraft(null);
                        setLogTradeFastMode(false);
                        setShowMobileLogModeSheet(false);
                        setIsLogTradeModalOpen(true);
                      }}
                      className="w-full px-3.5 py-3 rounded-2xl bg-secondary/50 hover:bg-secondary border border-border/80 text-left flex items-center gap-3 transition-colors cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-xl bg-secondary text-foreground flex items-center justify-center shrink-0">
                        <FileText size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground leading-tight">Normal Log</p>
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          Full details, risk, psychology, notes, screenshot &amp; CSV
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Saved Trade Drafts (shown directly beneath Fast Log / Normal Log when present) */}
                  {tradeDrafts.length > 0 && (
                    <div className="pt-2 border-t border-border/70 space-y-2">
                      <div className="flex items-center justify-between px-0.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                          <FileEdit size={12} className="text-amber-500" />
                          Trade Drafts ({tradeDrafts.length})
                        </span>
                      </div>
                      <div className="max-h-48 overflow-y-auto divide-y divide-border/50 rounded-2xl border border-border/80 bg-secondary/20">
                        {tradeDrafts.map((d) => (
                          <div
                            key={d.id}
                            onClick={() => {
                              setSelectedTradeDraft(d);
                              setLogTradeFastMode(false);
                              setShowMobileLogModeSheet(false);
                              setIsLogTradeModalOpen(true);
                            }}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-secondary/60 cursor-pointer transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground truncate">
                                {Array.isArray(d.csvTrades) && d.csvTrades.length > 0
                                  ? `${d.csvFileName || "CSV Batch"} (${d.csvTrades.length} trades)`
                                  : d.symbol?.trim() || "Untitled Trade"}
                              </p>
                              <p className="text-[10px] text-muted-foreground truncate">
                                {Array.isArray(d.csvTrades) && d.csvTrades.length > 0
                                  ? `CSV Batch · ${d.csvTrades.length} trades`
                                  : d.tradeMode === "BINARY"
                                  ? d.optionType || "Binary"
                                  : d.side}{" "}
                                · {formatDraftTimestamp(d.savedAt)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const next = deleteTradeDraft(d.id, user?.id);
                                setTradeDrafts(next);
                              }}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                              aria-label="Delete draft"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Controlled Log Trade Bottom Sheet for Mobile & Header Actions */}
          <LogTradeModal
            customTrigger={<span className="hidden" aria-hidden="true" />}
            initialDraft={selectedTradeDraft}
            initialFastLog={logTradeFastMode}
            isOpen={isLogTradeModalOpen}
            onClose={() => {
              setIsLogTradeModalOpen(false);
              setSelectedTradeDraft(null);
            }}
          />

          {/* Daily & Post-Trade Mood Check-In Slider (Pro & Premium only, deferred until country & welcome are settled) */}
          {(user?.isPro || user?.isPremium || user?.tier === "pro" || user?.tier === "premium") &&
            !showWelcomeSplash &&
            !(!isUserLoading && Boolean(user?.id) && !userCountry && !countrySavedInSession) && (
            <MoodCheckinModal
              userId={user?.id}
              initialMoodCheckinDate={(user?.publicProfileConfig as any)?.moodCheckinDate}
            />
          )}
        </div>
      </div>

      {/* Suggest / Report Modal */}
      <FeedbackModal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        initialType={feedbackType}
      />

      {/* Cinematic Welcome / Welcome Back Splash (once per day) */}
      <WelcomeSplash
        isOpen={showWelcomeSplash}
        name={firstName}
        variant={welcomeVariant}
        onComplete={handleWelcomeComplete}
      />
    </div>
  );
}

function NavItem({
  href,
  icon,
  label,
  active = false,
  onClick,
  isProFeature,
  isPremiumFeature,
  showLock = false,
  isLocked = false,
  activeBadgeIcon,
  showStar = false,
  badge,
  isCollapsed = false,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
  isProFeature?: boolean;
  isPremiumFeature?: boolean;
  showLock?: boolean;
  isLocked?: boolean;
  activeBadgeIcon?: "shield" | "crown";
  showStar?: boolean;
  badge?: string;
  isCollapsed?: boolean;
}) {
  const [justClicked, setJustClicked] = useState(false);

  const handleClick = () => {
    playSound("click");
    setJustClicked(true);
    setTimeout(() => setJustClicked(false), 260);
    onClick?.();
  };

  return (
    <Link
      href={href}
      prefetch={true}
      onClick={handleClick}
      className={`w-full text-left group relative flex items-center rounded-xl text-sm font-medium transition-all duration-150 ease-out overflow-hidden select-none cursor-pointer active:scale-[0.97] ${
        isCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2"
      } ${
        active
          ? "text-foreground font-semibold"
          : "text-muted-foreground hover:text-foreground hover:bg-secondary/70 dark:hover:bg-white/[0.05]"
      } ${justClicked ? "ring-1 ring-primary/40 bg-primary/10" : ""}`}
    >
      {/* Spring-animated active pill */}
      {active && (
        <motion.span
          layoutId="dashboard-sidebar-active-pill"
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          className="absolute inset-0 rounded-xl bg-secondary dark:bg-white/[0.08] border border-border/70 dark:border-white/[0.08] shadow-2xs pointer-events-none"
        />
      )}

      {/* Active left bar */}
      {active && !isCollapsed && (
        <motion.span
          layoutId="dashboard-sidebar-active-bar"
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-primary pointer-events-none"
        />
      )}

      <span
        className={`relative z-10 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
          active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
        }`}
      >
        {icon}
      </span>

      <span
        className={`relative z-10 whitespace-nowrap transition-all duration-200 ease-out ${
          isCollapsed
            ? "opacity-0 max-w-0 ml-0 overflow-hidden"
            : "opacity-100 max-w-[200px] group-hover:translate-x-0.5"
        }`}
      >
        {label}
      </span>

      {/* Hover indicator dot when not active & no badge */}
      {!isCollapsed && !active && !isProFeature && !isPremiumFeature && !showLock && !showStar && !badge && (
        <span className="relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-foreground/40 opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150" />
      )}

      {/* Badges for Pro / Premium features or Coming Soon */}
      {!isCollapsed && (isPremiumFeature || isProFeature || showLock || showStar || badge) && (
        <div className="relative z-10 ml-auto flex items-center gap-1.5 shrink-0">
          {showStar && (
            <Star className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 fill-violet-600 dark:fill-violet-400 shrink-0" />
          )}
          {(isPremiumFeature || isProFeature) && !isLocked && (
            <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 tracking-wider font-mono select-none">
              ADV
            </span>
          )}
          {showLock && isLocked && (
            <Lock size={12} className="text-violet-600 dark:text-violet-400 shrink-0" />
          )}
          {showLock && !isLocked && activeBadgeIcon === "shield" && (
            <ShieldCheck size={12} className="text-violet-600 dark:text-violet-400 shrink-0" />
          )}
          {showLock && !isLocked && activeBadgeIcon === "crown" && (
            <ProDiamondIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          )}
          {badge && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-foreground text-background tracking-wider">
              {badge}
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
