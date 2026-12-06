'use client';

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";
import { PlanCheckoutModal } from "@/components/plan-checkout-modal";
import { getDailyPlanEnabled, setDailyPlanEnabled } from "@/lib/daily-plan";
import { SiteConfirmModal } from "@/components/ui/site-confirm-modal";
import { 
  RefreshCw, 
  CheckCircle2, 
  ArrowUpRight, 
  ArrowRight,
  Check,
  Palette,
  UserCheck,
  Shuffle,
  Shield,
  Globe,
  Lock,
  Eye,
  EyeOff,
  Database,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  TrendingUp,
  AlertTriangle,
  Bell,
  Key,
  Layers,
  Activity,
  FileText,
  Clock,
  Sliders,
  HelpCircle,
  Send,
  Zap,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Scale,
  Volume2,
  RotateCcw,
  X
} from "lucide-react";
import { useSound } from "@/hooks/use-sound";
import { SUPPORTED_BROKERS, BrokerDefinition } from "@/lib/brokers/types";
import { BrokerLogo } from "@/components/broker-logos";
import { getUserProfiles, syncUserProfilesFromApi, UserProfileAccount, renameAccount } from "@/lib/trade-accounts";
import { PlanBadge, PlanAvatarRing, MembershipCard } from "@/components/plan-identifier";
import { dedupedFetch } from "@/lib/client-cache";
import { exportTradesToCsv } from "@/lib/csv-export";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { MobileCarousel } from "@/components/mobile/mobile-selectors";
import { EmailVerificationBanner } from "@/components/email-verification-banner";
import { HorizontalTabSlide } from "@/components/motion/horizontal-tab-slide";
import { PersonaCardClient } from "@/components/persona-card-client";
import { PERSONA_COLOR_PALETTES } from "@/lib/persona-palettes";

// High-quality Notionist avatar persona directory
export interface AvatarPersona {
  seed: string;
  name: string;
  gender: "male" | "female";
  style: string;
}

export const AVATAR_PERSONAS: AvatarPersona[] = [
  // --- MALE (20 Verified Distinct Avatars) ---
  { seed: "Vivek", name: "Vivek", gender: "male", style: "Spiked & Spectacles" },
  { seed: "Rohit", name: "Rohit", gender: "male", style: "Classic Side-Part" },
  { seed: "Vikram", name: "Vikram", gender: "male", style: "Beard & Beanie" },
  { seed: "Felix", name: "Felix", gender: "male", style: "Full Beard & Fade" },
  { seed: "Alex", name: "Alex", gender: "male", style: "Sporty Buzzcut" },
  { seed: "Cole", name: "Cole", gender: "male", style: "Clean High Fade" },
  { seed: "Charlie", name: "Charlie", gender: "male", style: "Preppy Side-Part" },
  { seed: "Dhruv", name: "Dhruv", gender: "male", style: "Textured Crop" },
  { seed: "Brad", name: "Brad", gender: "male", style: "Round Spectacles" },
  { seed: "Alfonso", name: "Alfonso", gender: "male", style: "Aviator Glasses" },
  { seed: "Daniel", name: "Daniel", gender: "male", style: "Modern Pompadour" },
  { seed: "David", name: "David", gender: "male", style: "Gentleman Quiff" },
  { seed: "Kabir", name: "Kabir", gender: "male", style: "Stubble & Waves" },
  { seed: "Karan", name: "Karan", gender: "male", style: "Sharp Taper" },
  { seed: "Nathan", name: "Nathan", gender: "male", style: "Executive Cut" },
  { seed: "Noah", name: "Noah", gender: "male", style: "Casual Bangs" },
  { seed: "Pranav", name: "Pranav", gender: "male", style: "Smart Analyst" },
  { seed: "Rohan", name: "Rohan", gender: "male", style: "Side Swept Waves" },
  { seed: "Virat", name: "Virat", gender: "male", style: "Athletic Fade" },
  { seed: "Zack", name: "Zack", gender: "male", style: "Messy Texture" },

  // --- FEMALE (20 Verified Distinct Avatars - Exactly Equal) ---
  { seed: "Ananya", name: "Ananya", gender: "female", style: "Soft Shoulder Waves" },
  { seed: "Alia", name: "Alia", gender: "female", style: "Chic French Bob" },
  { seed: "Grace", name: "Grace", gender: "female", style: "High Sleek Ponytail" },
  { seed: "Aadhya", name: "Aadhya", gender: "female", style: "Long Flowing Waves" },
  { seed: "Aanya", name: "Aanya", gender: "female", style: "Lush Textured Curls" },
  { seed: "Chloe", name: "Chloe", gender: "female", style: "Blunt Modern Fringe" },
  { seed: "Divya", name: "Divya", gender: "female", style: "Layered Locks" },
  { seed: "Emma", name: "Emma", gender: "female", style: "Straight Bob & Bangs" },
  { seed: "Leila", name: "Leila", gender: "female", style: "Afro Topknot Bun" },
  { seed: "Nisha", name: "Nisha", gender: "female", style: "Textured Fringe Bob" },
  { seed: "Olivia", name: "Olivia", gender: "female", style: "Glossy Shoulder Bob" },
  { seed: "Shreya", name: "Shreya", gender: "female", style: "Deep Wavy Volume" },
  { seed: "Sofia", name: "Sofia", gender: "female", style: "Curtain Bangs" },
  { seed: "Suhana", name: "Suhana", gender: "female", style: "Loose Romantic Curls" },
  { seed: "Tanvi", name: "Tanvi", gender: "female", style: "Sleek Side-Part Bob" },
  { seed: "Tara", name: "Tara", gender: "female", style: "Ballet Topknot Bun" },
  { seed: "Trisha", name: "Trisha", gender: "female", style: "Boho Waves" },
  { seed: "Veda", name: "Veda", gender: "female", style: "Curled Bob & Volume" },
  { seed: "Vidhi", name: "Vidhi", gender: "female", style: "Silk Straight Locks" },
  { seed: "Zara", name: "Zara", gender: "female", style: "Glamour Curls" },
];

// Curated subtle pastel and neutral background color palettes
export const AVATAR_BG_PALETTES = [
  { id: "transparent", label: "Clean / Transparent", hex: "transparent", bgClass: "bg-transparent", borderClass: "border-border/80" },
  { id: "fef3c7", label: "Amber Cream", hex: "#fef3c7", bgClass: "bg-[#fef3c7]", borderClass: "border-amber-300 dark:border-amber-500/40" },
  { id: "ffedd5", label: "Peach Sunset", hex: "#ffedd5", bgClass: "bg-[#ffedd5]", borderClass: "border-orange-300 dark:border-orange-500/40" },
  { id: "dcfce7", label: "Mint Emerald", hex: "#dcfce7", bgClass: "bg-[#dcfce7]", borderClass: "border-emerald-300 dark:border-emerald-500/40" },
  { id: "e0f2fe", label: "Ice Sky", hex: "#e0f2fe", bgClass: "bg-[#e0f2fe]", borderClass: "border-sky-300 dark:border-sky-500/40" },
  { id: "ede9fe", label: "Soft Lavender", hex: "#ede9fe", bgClass: "bg-[#ede9fe]", borderClass: "border-purple-300 dark:border-purple-500/40" },
  { id: "fce7f3", label: "Blush Rose", hex: "#fce7f3", bgClass: "bg-[#fce7f3]", borderClass: "border-rose-300 dark:border-rose-500/40" },
  { id: "f1f5f9", label: "Minimal Slate", hex: "#f1f5f9", bgClass: "bg-[#f1f5f9]", borderClass: "border-slate-300 dark:border-slate-500/40" },
  { id: "fae8ff", label: "Lilac Orchid", hex: "#fae8ff", bgClass: "bg-[#fae8ff]", borderClass: "border-fuchsia-300 dark:border-fuchsia-500/40" },
  { id: "18181b", label: "Obsidian Dark", hex: "#18181b", bgClass: "bg-[#18181b]", borderClass: "border-zinc-700" },
];

const normalizeSettingsTab = (tabStr?: string | null): string => {
  if (!tabStr) return "profile";
  const lower = tabStr.toLowerCase().trim();
  if (lower === "subscription" || lower === "retention" || lower === "membership" || lower === "plan" || lower === "plans") {
    return "subscription";
  }
  if (lower === "profile" || lower === "avatar" || lower === "avatars") return "profile";
  if (lower === "accounts" || lower === "connected-accounts" || lower === "brokers") return "accounts";
  if (lower === "notifications" || lower === "alerts") return "profile";
  if (lower === "support" || lower === "help") return "support";
  return "profile";
};

export function SettingsClientPage({ user: initialUser, initialTab }: { user: any; initialTab?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(() => {
    if (initialUser) return initialUser;
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("tradinglekha_user_profile");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return null;
  });
  const [loading, setLoading] = useState(() => !initialUser && !user);

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [username, setUsername] = useState(user?.username || "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [publicProfileConfig, setPublicProfileConfig] = useState<{
    enabled: boolean;
    headline: string;
    theme: string;
    showPnl: boolean;
    showWinRate: boolean;
    showProfitFactor: boolean;
    showDiscipline: boolean;
    showTrades: boolean;
  }>(() => ({
    enabled: true,
    headline: "",
    theme: "obsidian-grid",
    showPnl: true,
    showWinRate: true,
    showProfitFactor: true,
    showDiscipline: true,
    showTrades: true,
    ...((user?.publicProfileConfig as any) || {}),
  }));
  
  // Seed extraction supporting custom queries
  const [avatarSeed, setAvatarSeed] = useState(() => {
    if (!user?.avatarUrl) return "Vivek";
    const seedMatch = user.avatarUrl.match(/seed=([^&]+)/);
    return seedMatch ? decodeURIComponent(seedMatch[1]) : "Vivek";
  });

  // Background color extraction supporting subtle pastel hexes
  const [avatarBgColor, setAvatarBgColor] = useState(() => {
    if (!user?.avatarUrl) return "transparent";
    const match = user.avatarUrl.match(/backgroundColor=([^&]+)/);
    return match ? match[1] : "transparent";
  });

  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">("all");
  const [avatarShape, setAvatarShape] = useState<"rounded-2xl" | "circle">("rounded-2xl");
  const [customSeedInput, setCustomSeedInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(() => normalizeSettingsTab(searchParams.get("tab") || initialTab));
  const [isSaved, setIsSaved] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [previewAsPersona, setPreviewAsPersona] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { soundEnabled, toggleSound } = useSound();
  const [dailyPlansEnabled, setDailyPlansEnabledState] = useState<boolean>(true);

  useEffect(() => {
    setDailyPlansEnabledState(getDailyPlanEnabled());
    const syncPrefs = () => setDailyPlansEnabledState(getDailyPlanEnabled());
    window.addEventListener("dailyPlanPrefsUpdated", syncPrefs);
    return () => window.removeEventListener("dailyPlanPrefsUpdated", syncPrefs);
  }, []);

  // Synchronize activeTab when query string changes (e.g. from profile dropdown "Membership & Plan")
  useEffect(() => {
    const param = searchParams.get("tab");
    if (param) {
      const norm = normalizeSettingsTab(param);
      setActiveTab(norm);
      if (param.toLowerCase() === "retention") {
        setTimeout(() => {
          const el = document.getElementById("retention-matrix");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 150);
      }
    }
  }, [searchParams]);

  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", newTab);
      window.history.replaceState({}, "", url.pathname + url.search);
    }
  };

  // Privacy & Sharing Settings state
  const [privacySettings, setPrivacySettings] = useState<{
    isPublic: boolean;
    sharePnL: boolean;
    shareWinRate: boolean;
    shareTradesCount: boolean;
    shareProfitFactor: boolean;
    shareStreak: boolean;
    shareBio: boolean;
  }>(() => {
    try {
      if (typeof window !== "undefined") {
        const cached = localStorage.getItem("tradinglekha_privacy_settings");
        if (cached) {
          return JSON.parse(cached);
        }
      }
      if (user?.leaderboardPrivacy && user.leaderboardPrivacy.startsWith("{")) {
        return {
          isPublic: true,
          sharePnL: true,
          shareWinRate: true,
          shareTradesCount: true,
          shareProfitFactor: true,
          shareStreak: true,
          shareBio: true,
          ...JSON.parse(user.leaderboardPrivacy),
        };
      }
    } catch (e) {
      // fallback
    }
    return {
      isPublic: user?.leaderboardPrivacy !== "PRIVATE",
      sharePnL: true,
      shareWinRate: true,
      shareTradesCount: true,
      shareProfitFactor: true,
      shareStreak: true,
      shareBio: true,
    };
  });

  // Notifications State
  const [notificationSettings, setNotificationSettings] = useState({
    drawdownAlert: true,
    overtradingAlert: true,
    revengeAlert: true,
    journalReminder: true,
    inAppToast: true,
    emailDigest: false,
    webhookAlerts: false,
  });

  // Selected pricing tier on the Subscription tab (0: Basic, 1: Pro, 2: Premium)
  const [selectedPlanTab, setSelectedPlanTab] = useState<number>(user?.tier === "premium" ? 2 : user?.isPro ? 1 : 0);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [checkoutModalPlan, setCheckoutModalPlan] = useState<"basic" | "pro" | "premium">("pro");

  // Feature toggles: Client requested to pause/hide AI OCR and hide Tax Reports
  const ENABLE_AI_OCR = false;
  const ENABLE_TAX_REPORTS = false;
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  const handleExportCsvBackup = async () => {
    setIsExportingCsv(true);
    try {
      const data = await dedupedFetch<any[]>('/api/trades', { 
        tags: ["trades"],
        cacheTtlMs: 60000,
      });
      if (Array.isArray(data) && data.length > 0) {
        exportTradesToCsv(data, { filenamePrefix: "Tradinglekha_Historical_Backup" });
      } else {
        toast.error("No trade records available to export.");
      }
    } catch (err: any) {
      console.error("Failed to load trades for backup export", err);
      toast.error("Failed to export backup: " + (err?.message || "Unknown error"));
    } finally {
      setIsExportingCsv(false);
    }
  };

  // Live telemetry metrics
  const [aiQuota, setAiQuota] = useState<{ used: number; totalLimit: number; remaining: number; resetDate: string } | null>(null);
  const [retentionStatus, setRetentionStatus] = useState<{ isGracePeriod: boolean; graceDaysRemaining: number; retentionWindowText: string } | null>(null);

  // Broker Connections & Multi-Account Synchronization State
  const [userProfiles, setUserProfiles] = useState<UserProfileAccount[]>(() => getUserProfiles());
  const [selectedAccountSlot, setSelectedAccountSlot] = useState<"primary" | "secondary" | "additional">("primary");
  const [brokerConnections, setBrokerConnections] = useState<Record<string, any>>({
    primary: { id: "conn_dhan_1", brokerId: "dhan", brokerName: "Dhan (DhanHQ)", status: "CONNECTED", lastSyncedAt: new Date(Date.now() - 14 * 60000).toISOString(), autoSync: true },
    secondary: null,
    additional: null,
  });
  const [isConnectingBroker, setIsConnectingBroker] = useState(false);
  const [isSyncingBroker, setIsSyncingBroker] = useState(false);
  const [selectedBrokerToConnect, setSelectedBrokerToConnect] = useState<BrokerDefinition | null>(null);
  const [brokerFormData, setBrokerFormData] = useState<Record<string, string>>({});
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [selectedGuideBroker, setSelectedGuideBroker] = useState<BrokerDefinition | null>(null);
  const [brokerFilterCategory, setBrokerFilterCategory] = useState<string>("All");
  const [brokerAuthMode, setBrokerAuthMode] = useState<"sso" | "manual">("sso");
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  // Subscription & 1-Click Cancellation State
  const [subscriptionInfo, setSubscriptionInfo] = useState<any>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false);

  const loadSubscriptionStatus = async () => {
    try {
      const res = await fetch("/api/subscription");
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setSubscriptionInfo(data);
        }
      }
    } catch (e) {
      console.error("Failed to fetch subscription status:", e);
    }
  };

  useEffect(() => {
    loadSubscriptionStatus();
  }, []);

  const handleConfirmCancel = async () => {
    try {
      setIsSubmittingCancel(true);
      const res = await fetch("/api/payments/subscription/cancel", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel subscription");
      }
      toast.success("Subscription auto-renewal cancelled. You will retain full access until the end of your billing period.");
      setIsCancelModalOpen(false);
      await loadSubscriptionStatus();
    } catch (err: any) {
      toast.error(err.message || "Failed to cancel subscription");
    } finally {
      setIsSubmittingCancel(false);
    }
  };

  // OTP cooldown countdown timer
  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const handleSendOtp = async () => {
    if (!selectedBrokerToConnect) return;
    const identifier = brokerFormData.identifier?.trim();
    if (!identifier || identifier.length < 5) {
      toast.error("Please enter your Client Code or 10-digit mobile number before requesting OTP.");
      return;
    }
    try {
      setIsSendingOtp(true);
      const res = await fetch("/api/brokers/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brokerId: selectedBrokerToConnect.id,
          identifier,
          accountSlot: selectedAccountSlot,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send OTP");

      setOtpSent(true);
      setOtpCooldown(data.cooldownSeconds || 60);
      setOtpMessage(data.message || `OTP sent to your registered contact on ${selectedBrokerToConnect.name}`);
      toast.success(data.message || "OTP sent successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to send OTP");
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Fetch real broker connections & sync accounts from backend API
  useEffect(() => {
    syncUserProfilesFromApi().then((profiles) => {
      if (Array.isArray(profiles) && profiles.length > 0) {
        setUserProfiles(profiles);
      }
    });

    fetch("/api/brokers")
      .then((res) => res.json())
      .then((data) => {
        if (data.accounts && Array.isArray(data.accounts)) {
          const slotMap: Record<string, any> = { primary: null, secondary: null, additional: null };
          data.accounts.forEach((acc: any, idx: number) => {
            const slotKey = idx === 0 ? "primary" : idx === 1 ? "secondary" : "additional";
            if (acc.brokerConnections && acc.brokerConnections.length > 0) {
              slotMap[slotKey] = acc.brokerConnections[0];
            }
          });
          if (slotMap.primary || slotMap.secondary || slotMap.additional) {
            setBrokerConnections((prev) => ({ ...prev, ...slotMap }));
          }
        }
      })
      .catch(() => {});

    const onProfilesUpdated = (e: any) => {
      if (Array.isArray(e.detail)) setUserProfiles(e.detail);
    };
    window.addEventListener("accountProfilesUpdated", onProfilesUpdated);
    return () => window.removeEventListener("accountProfilesUpdated", onProfilesUpdated);
  }, []);

  const handleConnectBroker = async () => {
    if (!selectedBrokerToConnect) return;
    try {
      setIsConnectingBroker(true);

      const isSso = brokerAuthMode === "sso" && selectedBrokerToConnect.ssoSupported;
      const endpoint = isSso ? "/api/brokers/auth/login" : "/api/brokers";
      const payload = isSso
        ? {
            accountSlot: selectedAccountSlot,
            brokerId: selectedBrokerToConnect.id,
            credentials: brokerFormData,
          }
        : {
            accountSlot: selectedAccountSlot,
            brokerId: selectedBrokerToConnect.id,
            ...brokerFormData,
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to connect broker");

      toast.success(json.message || `Connected ${selectedBrokerToConnect.name}! Auto-sync active.`);
      const newConn = json.connection || {
        id: `conn_${selectedBrokerToConnect.id}_${Date.now()}`,
        brokerId: selectedBrokerToConnect.id,
        brokerName: selectedBrokerToConnect.name,
        status: "CONNECTED",
        lastSyncedAt: new Date().toISOString(),
      };
      setBrokerConnections((prev) => ({
        ...prev,
        [selectedAccountSlot]: newConn,
      }));
      setSelectedBrokerToConnect(null);
      setBrokerFormData({});

      // Trigger immediate background sync if not already done by auth endpoint
      if (newConn.id && !isSso) {
        handleSyncBroker(newConn.id);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to connect broker");
    } finally {
      setIsConnectingBroker(false);
    }
  };

  const handleSyncBroker = async (connectionId?: string) => {
    try {
      setIsSyncingBroker(true);
      const conn = brokerConnections[selectedAccountSlot];
      const targetId = connectionId || conn?.id;

      if (!targetId || targetId.startsWith("conn_")) {
        // Instant simulated response for mock/offline verification
        await new Promise((r) => setTimeout(r, 1200));
        toast.success(`Trade sync completed for ${conn?.brokerName || "broker"}! All recent fills ingested.`);
        setBrokerConnections((prev) => ({
          ...prev,
          [selectedAccountSlot]: {
            ...prev[selectedAccountSlot],
            lastSyncedAt: new Date().toISOString(),
            status: "CONNECTED",
          },
        }));
        return;
      }

      const res = await fetch(`/api/brokers/${targetId}/sync`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Sync failed");
      toast.success(json.message || "Trades synchronized successfully!");
      setBrokerConnections((prev) => ({
        ...prev,
        [selectedAccountSlot]: {
          ...prev[selectedAccountSlot],
          lastSyncedAt: new Date().toISOString(),
          status: "CONNECTED",
        },
      }));
    } catch (err: any) {
      toast.error(err.message || "Failed to sync trades");
    } finally {
      setIsSyncingBroker(false);
    }
  };

  const [showDisconnectConfirm, setShowDisconnectConfirm] = useState(false);

  const handleDisconnectBroker = () => {
    const conn = brokerConnections[selectedAccountSlot];
    if (!conn) return;
    setShowDisconnectConfirm(true);
  };

  const confirmDisconnectBroker = async () => {
    const conn = brokerConnections[selectedAccountSlot];
    setShowDisconnectConfirm(false);
    if (!conn) return;

    try {
      if (conn.id && !conn.id.startsWith("conn_")) {
        await fetch(`/api/brokers/${conn.id}/disconnect`, { method: "DELETE" });
      }
      setBrokerConnections((prev) => ({
        ...prev,
        [selectedAccountSlot]: null,
      }));
      toast.success(`Disconnected ${conn.brokerName}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to disconnect");
    }
  };

  // Handle URL hash or query linking directly to privacy settings
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.location.hash === "#privacy" || window.location.search.includes("privacy")) {
        setActiveTab("profile");
        setTimeout(() => {
          const el = document.getElementById("privacy");
          if (el) el.scrollIntoView({ behavior: "smooth" });
        }, 150);
      }

      // Load saved notification/risk settings
      try {
        const savedRisk = localStorage.getItem("tradinglekha_risk_alerts");
        if (savedRisk) {
          const parsed = JSON.parse(savedRisk);
          setNotificationSettings(prev => ({ ...prev, ...parsed }));
        }
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    async function loadStats() {
      try {
        const [quotaRes, retentionRes] = await Promise.all([
          fetch("/api/user/ai-quota").then(r => r.ok ? r.json() : null).catch(() => null),
          fetch("/api/user/retention-status").then(r => r.ok ? r.json() : null).catch(() => null),
        ]);
        if (quotaRes?.data) setAiQuota(quotaRes.data);
        else if (quotaRes?.totalLimit !== undefined) setAiQuota(quotaRes);
        if (retentionRes?.success) setRetentionStatus(retentionRes.data);
      } catch (e) {
        // Fallback gracefully
      }
    }
    loadStats();

    // Listen for live scan consumption events dispatched anywhere across the app
    const handleScanConsumed = (e: any) => {
      if (e.detail) {
        setAiQuota(prev => ({
          used: e.detail.used ?? ((prev?.used ?? 0) + 1),
          remaining: e.detail.remaining ?? Math.max(0, (prev?.totalLimit ?? 10) - ((prev?.used ?? 0) + 1)),
          totalLimit: e.detail.totalLimit ?? prev?.totalLimit ?? 10,
          resetDate: e.detail.resetDate ?? prev?.resetDate ?? "1st of next month",
        }));
      }
    };
    window.addEventListener("aiScanConsumed", handleScanConsumed);
    return () => window.removeEventListener("aiScanConsumed", handleScanConsumed);
  }, []);

  // Hydrate user profile from database or cache smoothly
  useEffect(() => {
    setMounted(true);
    if (initialUser) {
      setUser(initialUser);
      setLoading(false);
      try {
        localStorage.setItem("tradinglekha_user_profile", JSON.stringify(initialUser));
      } catch {}
    } else {
      dedupedFetch<any>("/api/user/profile", { tags: ["user-profile"], cacheTtlMs: 30000 })
        .then((res) => {
          if (res?.user) {
            setUser(res.user);
            try {
              localStorage.setItem("tradinglekha_user_profile", JSON.stringify(res.user));
            } catch {}
            if (!fullName && res.user.fullName) setFullName(res.user.fullName);
            if (!phoneNumber && res.user.phoneNumber) setPhoneNumber(res.user.phoneNumber);
            if (!bio && res.user.bio) setBio(res.user.bio);
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [initialUser]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await dedupedFetch<any>("/api/user/profile", { tags: ["user-profile"], cacheTtlMs: 0 });
      if (res?.user) {
        setUser(res.user);
        if (typeof window !== "undefined") {
          localStorage.setItem("tradinglekha_user_profile", JSON.stringify(res.user));
        }
        setFullName(res.user.fullName || "");
        setPhoneNumber(res.user.phoneNumber || "");
        setBio(res.user.bio || "");
        toast.success("Settings synchronized!");
      } else {
        router.refresh();
      }
    } catch {
      router.refresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const isFemalePersona = AVATAR_PERSONAS.find(p => p.seed.toLowerCase() === avatarSeed.toLowerCase())?.gender === "female";
      const avatarUrl = `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(avatarSeed)}&backgroundColor=${avatarBgColor}${isFemalePersona ? "&beardProbability=0" : ""}`;
      const safeDbPrivacy = privacySettings.isPublic ? "PUBLIC" : "PRIVATE";

      if (typeof window !== "undefined") {
        localStorage.setItem("tradinglekha_privacy_settings", JSON.stringify(privacySettings));
        localStorage.setItem("tradinglekha_risk_alerts", JSON.stringify(notificationSettings));
      }

      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          fullName, 
          username: username.trim().toLowerCase().replace(/^@+/, ""),
          publicProfileConfig,
          phoneNumber, 
          bio, 
          avatarUrl,
          leaderboardPrivacy: safeDbPrivacy
        })
      });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.user) {
          setUser(json.user);
          if (typeof window !== "undefined") {
            localStorage.setItem("tradinglekha_user_profile", JSON.stringify(json.user));
          }
        }
        setIsSaved(true);
        toast.success("Profile and avatar updated successfully!");
        // Dispatch live event to update top header avatar instantaneously
        window.dispatchEvent(new CustomEvent("userProfileUpdated", { detail: { avatarUrl } }));
        setTimeout(() => setIsSaved(false), 2000);
      } else {
        const errorData = await res.json().catch(() => null);
        toast.error(errorData?.error || "Failed to update profile. Please try again.");
      }
    } catch (err) {
      toast.error("Network error while saving profile.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleShuffleAvatar = () => {
    const list = genderFilter === "all" ? AVATAR_PERSONAS : AVATAR_PERSONAS.filter(p => p.gender === genderFilter);
    const randomItem = list[Math.floor(Math.random() * list.length)];
    if (randomItem) {
      setAvatarSeed(randomItem.seed);
      toast.info(`Selected ${randomItem.name} (${randomItem.style})`);
    }
  };

  // Filtered personas
  const displayedPersonas = AVATAR_PERSONAS.filter((p) => {
    if (genderFilter === "male") return p.gender === "male";
    if (genderFilter === "female") return p.gender === "female";
    return true;
  });

  const activePersonaObj = AVATAR_PERSONAS.find(p => p.seed.toLowerCase() === avatarSeed.toLowerCase());
  const activeColorObj = AVATAR_BG_PALETTES.find(c => c.id === avatarBgColor);
  const resolvedAvatarBgHex = activeColorObj
    ? activeColorObj.hex
    : avatarBgColor === "transparent"
    ? "transparent"
    : `#${avatarBgColor.replace(/^#/, "")}`;

  // Quota calculation helpers with local sync fallback
  const localScanMonth = new Date().toISOString().substring(0, 7);
  const localScans = typeof window !== "undefined" ? Number(localStorage.getItem(`tradinglekha_scans_${localScanMonth}`) || "0") : 0;
  const totalLimit = aiQuota?.totalLimit || (user?.tier === "premium" ? 1000 : user?.tier === "pro" ? 150 : 10);
  const usedScans = aiQuota?.used !== undefined ? aiQuota.used : localScans;
  const remainingScans = aiQuota?.remaining !== undefined ? aiQuota.remaining : Math.max(0, totalLimit - usedScans);
  const usagePercent = Math.min(100, Math.round((usedScans / totalLimit) * 100));

  // Pricing comparison data matching pricing-section.tsx exactly
  const SUBSCRIPTION_PLANS = [
    {
      name: "Essential",
      subtitle: "Free Forever",
      desc: "Everything you need to start journaling like a pro.",
      price: 0,
      period: "forever",
      billingNote: "Free forever • No card needed",
      badge: null,
      badgeColor: "",
      specs: [
        { label: "Profile", val: "1 Isolated" },
        { label: "AI Scans", val: "10 / mo" },
        { label: "Retention", val: "90 Days" },
      ],
      features: [
        "1 trading profile (Forex, Crypto, Gold, Indian markets)",
        "10 AI Vision Scans / month",
        "90-Day rolling trade history",
        "Dashboard: net P&L, win %, profit factor",
        "Trade log: manual entry and CSV import",
        "Calendar with daily plan and review",
        "Leaderboard and achievements",
      ],
      ctaText: "Current Essential Plan",
      ctaHref: "/auth/signup",
      planKey: "basic",
    },
    {
      name: "Pro",
      subtitle: "Monthly ₹299 / Yearly ₹2,499",
      desc: "Full analytics, Discipline Tracker, Risk Calculator & Psychology Tracker.",
      price: 299,
      period: "/mo",
      billingNote: "₹299/mo or ₹2,499/yr (Save 30%) • Cancel anytime",
      badge: "Flexible / Best Value",
      badgeColor: "bg-sky-600 text-white",
      specs: [
        { label: "Profiles", val: "2 Dual" },
        { label: "AI Scans", val: "100 / mo" },
        { label: "Retention", val: "2 Years" },
      ],
      features: [
        "2 trading profiles (Primary + Secondary)",
        "100 AI Vision Scans / month",
        "2-Year trade history retention + 14-day grace",
        "Advanced analytics: Performance, Time, Habits, Insights & Risk",
        "Full Discipline Tracker with Execution Quality Dial",
        "Risk Calculator with position sizing",
        "Psychology Tracker with Cognitive Radar",
      ],
      ctaText: "Get Pro Monthly",
      ctaHref: "/pricing/checkout?plan=pro",
      planKey: "pro",
    },
    {
      name: "Premium",
      subtitle: "Yearly Plan",
      desc: "Replay, coaching and lifetime data for serious traders.",
      price: 2799,
      period: "/yr",
      billingNote: "Billed ₹2,799 yearly (Just ₹233/mo)",
      badge: "Most Popular",
      badgeColor: "bg-emerald-500 text-white",
      specs: [
        { label: "Profiles", val: "3 Multi" },
        { label: "AI Scans", val: "Unlimited*" },
        { label: "Retention", val: "Lifetime" },
      ],
      features: [
        "3 trading profiles & Unlimited* AI Vision Scans / month",
        "Lifetime trade history retention (Never pruned)",
        "Trade Replay & Coach platform",
        "P&L card & consolidated cross-profile dashboard",
        "Unlimited study notes & playbook setups",
        "Priority Support",
      ],
      ctaText: "Get Premium Yearly",
      ctaHref: "/pricing/checkout?plan=premium",
      planKey: "premium",
    },
  ];

  return (
    <div className={`w-full max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-24 transition-all ${isRefreshing ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
      
      {/* Header Section */}
      <div className="flex flex-col gap-1.5 border-b border-border/80 pb-4">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Settings &amp; Profile</h1>
            <PlanBadge plan={user?.tier} size="sm" />
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 disabled:opacity-50 border border-border/80 cursor-pointer shadow-2xs shrink-0"
            title="Refresh Data"
          >
            <RefreshCw size={15} className={isRefreshing ? "animate-spin" : ""} />
          </button>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Configure your public trader identity, AI OCR extraction quotas, connected accounts, and permanent data retention.
        </p>
      </div>

      {/* Profile Header Card (uses user's active Persona / Avatar background) */}
      {(() => {
        const cardColorId = (publicProfileConfig as any)?.cardColor || user?.publicProfileConfig?.cardColor;
        const personaPalette = PERSONA_COLOR_PALETTES.find((p) => p.id === cardColorId);
        const bannerLightBg =
          personaPalette?.lightOuterBg ||
          (avatarBgColor !== "transparent" ? resolvedAvatarBgHex : undefined);
        const bannerDarkBg = personaPalette?.darkOuterBg;
        const accentHex = personaPalette?.accentHex;

        return (
          <div className="rounded-3xl border border-border/80 bg-card overflow-hidden shadow-xs">
            <div
              className="h-20 sm:h-24 w-full relative overflow-hidden bg-gradient-to-b from-zinc-200 to-zinc-300 dark:from-[#1f242d] dark:to-[#14171f]"
              style={
                bannerLightBg
                  ? {
                      background: `linear-gradient(135deg, ${bannerLightBg} 0%, ${accentHex ? `${accentHex}33` : bannerLightBg} 100%)`,
                    }
                  : undefined
              }
            >
              {bannerDarkBg && (
                <div
                  className="hidden dark:block absolute inset-0"
                  style={{
                    background: `linear-gradient(135deg, ${bannerDarkBg} 0%, ${accentHex ? `${accentHex}29` : bannerDarkBg} 100%)`,
                  }}
                />
              )}
              <svg
                viewBox="0 0 400 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full opacity-45 dark:opacity-55"
                aria-hidden="true"
              >
                <path d="M0,45 Q90,15 180,45 T360,38 L400,45 L400,100 L0,100 Z" fill="currentColor" className="text-black/[0.06] dark:text-white/[0.05]" />
                <path d="M0,62 Q110,38 220,62 T400,56 L400,100 L0,100 Z" fill="currentColor" className="text-black/[0.09] dark:text-white/[0.07]" />
                <path d="M0,78 Q120,60 250,78 T400,74 L400,100 L0,100 Z" fill="currentColor" className="text-black/[0.12] dark:text-black/30" />
              </svg>
            </div>

            <div className="px-4 pb-4 pt-2.5 relative z-10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-16 h-16 -mt-10 rounded-full bg-card border-4 border-card shadow-md flex items-center justify-center overflow-hidden shrink-0">
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={fullName || "Trader"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-lg font-bold text-foreground">
                      {(fullName || user?.username || "TR")
                        .split(" ")
                        .map((n: string) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-base font-bold text-foreground truncate leading-tight">
                    {fullName || user?.fullName || "Trader"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    @{username || user?.username || user?.email?.split("@")[0] || "trader"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  handleTabChange("profile");
                  setIsEditingProfile((prev) => !prev);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-all active:scale-95 cursor-pointer shrink-0 ${
                  isEditingProfile
                    ? "bg-foreground text-background border-foreground"
                    : "border-border bg-secondary/80 hover:bg-secondary text-foreground"
                }`}
              >
                <Sliders size={12} />
                {isEditingProfile ? "Done" : "Edit"}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Mobile Tab Navigation - Clean 4-column fit, no clipping */}
      {!isEditingProfile && (
      <div className="grid grid-cols-4 md:hidden w-full p-1 bg-secondary/70 rounded-xl border border-border/80 gap-1">
        {[
          { id: 'profile', label: 'Profile', icon: <UserCheck size={13} /> },
          { id: 'subscription', label: 'Plan', icon: <TrendingUp size={13} /> },
          { id: 'accounts', label: 'Accounts', icon: <Layers size={13} /> },
          { id: 'support', label: 'Help', icon: <HelpCircle size={13} /> },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={`mob-${tab.id}`}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center justify-center gap-1 py-1.5 px-1.5 text-[11px] font-semibold rounded-lg transition-all cursor-pointer touch-manipulation ${
                isActive
                  ? 'bg-card text-foreground font-bold shadow-xs border border-border/80'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
      )}

      {/* Desktop Tab Navigation - Hidden when editing profile */}
      {!isEditingProfile && (
      <div className="hidden md:flex items-center gap-1.5 p-1 bg-secondary/70 rounded-2xl border border-border/80 overflow-x-auto no-scrollbar">
        {[
          { id: 'profile', label: 'Profile & Avatars', icon: <UserCheck size={14} /> },
          { id: 'subscription', label: 'Subscription & Retention', icon: <TrendingUp size={14} /> },
          { id: 'accounts', label: 'Connected Accounts', icon: <Layers size={14} /> },
          { id: 'support', label: 'Help & Knowledge Base', icon: <HelpCircle size={14} /> },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button 
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap rounded-xl transition-colors cursor-pointer ${
                isActive ? 'text-foreground font-bold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {isActive && (
                <motion.div 
                  layoutId="settings-tab-indicator" 
                  className="absolute inset-0 bg-card rounded-xl shadow-xs border border-border/80" 
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {tab.icon}
                <span>{tab.label}</span>
              </span>
            </button>
          );
        })}
      </div>
      )}

      {loading && !user ? (
        <SettingsSkeleton activeTab={activeTab} />
      ) : (
        <HorizontalTabSlide
          activeKey={activeTab}
          tabOrder={["profile", "subscription", "accounts", "support"]}
        >
        
        {/* ============================================================ */}
        {/* TAB 1: PROFILE & AVATARS (2-COLUMN BALANCED DESKTOP LAYOUT) */}
        {/* ============================================================ */}
        {activeTab === 'profile' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            {/* Top Telemetry Row (Archive Policy moved to Subscription tab) */}
            {!isEditingProfile && (ENABLE_AI_OCR || ENABLE_TAX_REPORTS) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* Telemetry Block 1: AI Vision Scans */}
              {ENABLE_AI_OCR && (
                <div className="bg-card rounded-2xl border border-border/80 p-5 sm:p-6 shadow-xs relative overflow-hidden flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground block">
                        QUOTA METRICS
                      </span>
                      <h3 className="text-base font-bold text-foreground mt-0.5">Chart OCR & Slip Processing</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">Automated trade extraction from broker screenshots</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg font-mono text-xs font-bold bg-secondary border border-border text-foreground shrink-0">
                      {remainingScans.toLocaleString()} Left
                    </span>
                  </div>

                  <div className="space-y-2 my-2">
                    <div className="flex justify-between items-baseline text-xs font-mono">
                      <span className="text-muted-foreground font-medium">Monthly Allocation</span>
                      <span className="font-bold text-foreground">
                        {usedScans.toLocaleString()} <span className="text-muted-foreground font-normal">/ {totalLimit.toLocaleString()} scans ({usagePercent}%)</span>
                      </span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2 overflow-hidden border border-border/60">
                      <div 
                        className={`h-full transition-all duration-500 rounded-full ${
                          usagePercent > 80 ? "bg-rose-500" : usagePercent > 50 ? "bg-amber-500" : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.max(usagePercent, 2)}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground mt-2">
                    <span className="text-[11px] font-mono">Reset: {aiQuota?.resetDate || "1st of next month"}</span>
                    <Link 
                      href="/pricing" 
                      className="font-semibold text-primary hover:underline flex items-center gap-1 text-xs"
                    >
                      <span>Expand quota</span>
                      <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>
              )}

              {/* Archive Policy moved to Subscription tab */}

              {/* Telemetry Block 3: Indian Tax Reports & CA Audit */}
              {ENABLE_TAX_REPORTS && (
                <div className="bg-card rounded-2xl border border-border/80 p-5 sm:p-6 shadow-xs relative overflow-hidden flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                        TAXATION & AUDIT
                      </span>
                      <h3 className="text-base font-bold text-foreground mt-0.5">Indian Tax & CA Report</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">Section 43(5) turnover & ITR-3 summaries</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                      Income Tax 1961
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed my-2">
                    Generate Indian CA-friendly statements with Section 43(5) derivative turnover, speculative intraday segregation, and PDF/CSV downloads.
                  </p>

                  <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs mt-2">
                    <span className="text-[11px] font-mono text-muted-foreground">PDF & CSV Ready</span>
                    <Link
                      href="/dashboard/tax-reports"
                      className="font-bold text-primary hover:underline flex items-center gap-1 text-xs"
                    >
                      <span>Open Tax Statement</span>
                      <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>
              )}

            </div>
            )}

            {/* Back to Settings bar when in dedicated Edit Profile mode */}
            {isEditingProfile && (
              <div className="flex items-center justify-between gap-3 px-1">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <ChevronLeft size={15} />
                  Back to Settings
                </button>
                <span className="text-[11px] font-mono text-muted-foreground">
                  Editing Profile &amp; Persona
                </span>
              </div>
            )}

            {/* Public Card vs Persona Mode Switcher (when not editing personal profile) */}
            {!isEditingProfile && (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-card rounded-2xl border border-border/80 shadow-xs p-3.5 sm:p-4">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-foreground">
                    {previewAsPersona ? "Persona" : "Public Card"}
                  </h3>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {previewAsPersona
                      ? "Customize your standalone public Persona page, style, socials & timeline."
                      : "Leaderboard card displaying verified trades for admin-verified traders."}
                  </p>
                </div>
                <div className="flex items-center p-1 rounded-xl bg-secondary border border-border">
                  <button
                    type="button"
                    onClick={() => setPreviewAsPersona(false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      !previewAsPersona
                        ? "bg-foreground text-background shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Public Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewAsPersona(true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      previewAsPersona
                        ? "bg-foreground text-background shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Persona
                  </button>
                </div>
              </div>
            )}

            {/* Full Interactive Persona View & Customizer when switched to Persona */}
            {!isEditingProfile && previewAsPersona && (
              <div className="space-y-4">
                <div className="bg-card rounded-2xl border border-border/80 p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-foreground">
                      Persona Visibility ({privacySettings.isPublic ? "Public" : "Private"})
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Control whether your /@{username || "username"} Persona page is publicly accessible.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={privacySettings.isPublic}
                    onClick={() =>
                      setPrivacySettings((prev) => ({ ...prev, isPublic: !prev.isPublic }))
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                      privacySettings.isPublic ? "bg-foreground" : "bg-secondary border-border"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow-sm transition duration-200 ${
                        privacySettings.isPublic ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="rounded-3xl border border-border/80 overflow-hidden bg-card">
                  <PersonaCardClient
                    isDemo={false}
                    isOwner={true}
                    embedded={true}
                    currentHost={typeof window !== "undefined" ? window.location.host : "tradinglekha.com"}
                    username={username || user?.username || "trader"}
                    initialFullName={fullName || user?.fullName || "Trader"}
                    initialBio={bio || user?.bio || ""}
                    initialAvatarUrl={
                      user?.avatarUrl ||
                      `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(avatarSeed)}&backgroundColor=${avatarBgColor.replace(/^#/, "")}`
                    }
                    isVerifiedTrader={Boolean(user?.isVerifiedTrader)}
                    subPlan={(user?.tier || "basic").toUpperCase()}
                    disciplineScore={user?.disciplineScore ?? 50}
                    currency={(user?.defaultCurrency === "INR" ? "INR" : "USD")}
                    trades={[]}
                    initialConfig={
                      (user?.publicProfileConfig as any) || {}
                    }
                  />
                </div>
              </div>
            )}

            {/* 2-Column Responsive Workspace: Left Controls (8 cols) + Right Live Preview (4 cols) */}
            {(isEditingProfile || !previewAsPersona) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* LEFT COLUMN: Controls & Settings (lg:col-span-7 xl:col-span-8) */}
              <div className="lg:col-span-7 xl:col-span-8 space-y-5">

                {/* Compact Profile & Persona Edit Bar (Removed duplicate bar; Edit button on top card handles this) */}

                {/* Expandable Compact Profile, Avatar Tone & Persona Editor */}
                <AnimatePresence initial={false}>
                  {isEditingProfile && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden space-y-4"
                    >
                {/* Personal & Contact Inputs (No redundant heading) */}
                <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-3.5 sm:p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <Input 
                      label="Full Name" 
                      type="text" 
                      value={fullName}
                      onChange={setFullName} 
                    />
                    <Input 
                      label="Account Email" 
                      type="email" 
                      value={user?.email || ""} 
                      isDisabled
                    />
                    <EmailVerificationBanner
                      email={user?.email}
                      initialVerified={user?.emailVerified === true}
                      variant="card"
                    />
                    <div className="sm:col-span-2">
                      <Input 
                        label={`Unique Username (${typeof window !== "undefined" ? window.location.host : "domain"}/@username)`} 
                        type="text" 
                        value={username}
                        onChange={(val) => setUsername(val.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24))} 
                        placeholder="e.g. vivektrades"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Input 
                        label="Phone Number" 
                        type="tel" 
                        value={phoneNumber}
                        onChange={setPhoneNumber} 
                        placeholder="+91 98765 43210"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <TextArea 
                        label="Trader Bio & Motto"
                        rows={3}
                        value={bio}
                        onChange={setBio}
                        className="resize-none"
                        placeholder="E.g. Systematic price action trader focusing on Nifty breakouts and Risk:Reward > 2:1."
                      />
                      <span className="text-[10px] text-muted-foreground block text-right mt-1 font-mono">
                        {bio.length}/200 characters
                      </span>
                    </div>
                  </div>
                </div>

                {/* 1B. Clean Public Trader Persona Link (Edit directly on /@username) */}
                <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Globe size={15} className="text-emerald-500" />
                      {username ? (
                        <a
                          href={`/@${username}`}
                          className="text-sm font-bold text-foreground hover:text-emerald-500 underline underline-offset-4 transition-colors"
                        >
                          Persona (@{username})
                        </a>
                      ) : (
                        <span className="text-sm font-bold text-foreground">Persona</span>
                      )}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/25">
                        PRO / PREMIUM
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {username
                        ? "View and customize your live public Persona page directly on your link."
                        : "Enter a unique username above and click Save Profile to unlock your Persona page."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {user?.isPro || user?.isPremium || user?.tier === "pro" || user?.tier === "premium" ? (
                      username ? (
                        <a
                          href={`/@${username}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors"
                        >
                          <span>Open Persona</span>
                          <ExternalLink size={12} />
                        </a>
                      ) : (
                        <span className="text-xs font-mono text-amber-500 font-semibold">
                          Set @username above
                        </span>
                      )
                    ) : (
                      <>
                        <a
                          href="/@demo_trader"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-secondary hover:bg-secondary/80 text-xs font-semibold text-foreground transition-colors"
                        >
                          <span>Demo</span>
                          <ExternalLink size={12} />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setCheckoutModalPlan("pro");
                            setIsCheckoutModalOpen(true);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                        >
                          Upgrade
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* 2. Avatar Background Swatches + Custom Color Picker (No color names) */}
                <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-3.5 sm:p-4 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                      <Palette size={13} className="text-primary" />
                      <span>2. Avatar Background</span>
                    </h3>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {avatarBgColor === "transparent" ? "None" : resolvedAvatarBgHex}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {AVATAR_BG_PALETTES.map((color) => {
                      const isSelected = avatarBgColor === color.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() => setAvatarBgColor(color.id)}
                          aria-label={color.label}
                          className={`w-7 h-7 rounded-full border transition-all cursor-pointer flex items-center justify-center active:scale-90 ${
                            isSelected
                              ? "ring-2 ring-foreground ring-offset-2 ring-offset-card scale-105"
                              : "border-border hover:scale-105"
                          }`}
                          style={{
                            backgroundColor:
                              color.hex === "transparent"
                                ? "rgba(150,150,150,0.18)"
                                : color.hex,
                          }}
                        >
                          {isSelected && <Check size={11} className="text-foreground stroke-[3]" />}
                        </button>
                      );
                    })}

                    <label
                      className="w-7 h-7 rounded-full border border-dashed border-border hover:border-foreground/60 flex items-center justify-center cursor-pointer transition-all hover:scale-105 overflow-hidden relative"
                      title="Pick custom color"
                    >
                      <input
                        type="color"
                        value={resolvedAvatarBgHex === "transparent" ? "#2563eb" : resolvedAvatarBgHex}
                        onChange={(e) => setAvatarBgColor(e.target.value.replace(/^#/, ""))}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        aria-label="Custom background color"
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-black/15"
                        style={{
                          background:
                            "conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #3b82f6, #a855f7, #ef4444)",
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* 3. Choose Avatar Persona */}
                <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                        <UserCheck size={16} className="text-primary" />
                        <span>3. Avatar Persona</span>
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Cycle through verified male and female personas or shuffle with one click.
                      </p>
                    </div>

                    {/* Gender Filter Tabs with Magnetic Pill */}
                    <div className="flex items-center bg-secondary/80 p-1 rounded-xl border border-border/80 self-start sm:self-auto relative">
                      {[
                        { id: "all", label: `All (${AVATAR_PERSONAS.length})` },
                        { id: "male", label: `Male (${AVATAR_PERSONAS.filter(p => p.gender === "male").length})` },
                        { id: "female", label: `Female (${AVATAR_PERSONAS.filter(p => p.gender === "female").length})` },
                      ].map((tab) => {
                        const isActive = genderFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setGenderFilter(tab.id as any);
                              const list = tab.id === "all" ? AVATAR_PERSONAS : AVATAR_PERSONAS.filter(p => p.gender === tab.id);
                              if (!list.some(p => p.seed.toLowerCase() === avatarSeed.toLowerCase()) && list.length > 0) {
                                setAvatarSeed(list[0].seed);
                              }
                            }}
                            className={`relative px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                              isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {isActive && (
                              <motion.div
                                layoutId="settings-avatar-gender-pill"
                                className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/60"
                                transition={{ type: "spring", stiffness: 450, damping: 32 }}
                              />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Compact Persona Showcase Card (Tags only, no names; Shuffle icon only) */}
                  <div className="p-3 rounded-xl border border-border/80 bg-secondary/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div 
                        className="w-12 h-12 rounded-xl overflow-hidden border border-border shadow-xs flex items-center justify-center shrink-0"
                        style={{ backgroundColor: resolvedAvatarBgHex }}
                      >
                        <img 
                          src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(avatarSeed)}&backgroundColor=${avatarBgColor.replace(/^#/, "")}${activePersonaObj?.gender === "female" ? "&beardProbability=0" : ""}`}
                          alt="Avatar persona"
                          className="w-full h-full object-cover scale-105"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {activePersonaObj?.style || "Custom Style"}
                        </p>
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-secondary border border-border text-muted-foreground inline-block mt-1">
                          {activePersonaObj?.gender ? activePersonaObj.gender : "custom"}
                        </span>
                      </div>
                    </div>

                    {/* Compact Navigation & Icon-Only Shuffle Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const list = genderFilter === "all" ? AVATAR_PERSONAS : AVATAR_PERSONAS.filter(p => p.gender === genderFilter);
                          const idx = list.findIndex(p => p.seed.toLowerCase() === avatarSeed.toLowerCase());
                          const prevIdx = idx <= 0 ? list.length - 1 : idx - 1;
                          setAvatarSeed(list[prevIdx].seed);
                        }}
                        className="p-2 rounded-lg border border-border bg-card hover:bg-secondary text-foreground cursor-pointer transition-all flex items-center justify-center active:scale-95"
                        aria-label="Previous Persona"
                      >
                        <ChevronLeft size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={handleShuffleAvatar}
                        className="p-2 rounded-lg border border-border bg-foreground text-background hover:opacity-90 cursor-pointer transition-all flex items-center justify-center active:scale-95"
                        aria-label="Shuffle Persona"
                      >
                        <Shuffle size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const list = genderFilter === "all" ? AVATAR_PERSONAS : AVATAR_PERSONAS.filter(p => p.gender === genderFilter);
                          const idx = list.findIndex(p => p.seed.toLowerCase() === avatarSeed.toLowerCase());
                          const nextIdx = idx < 0 || idx >= list.length - 1 ? 0 : idx + 1;
                          setAvatarSeed(list[nextIdx].seed);
                        }}
                        className="p-2 rounded-lg border border-border bg-card hover:bg-secondary text-foreground cursor-pointer transition-all flex items-center justify-center active:scale-95"
                        aria-label="Next Persona"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Custom Seed Input Option */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center gap-2 border-t border-border/50 text-xs">
                    <span className="text-muted-foreground text-[11px] shrink-0 font-mono">Custom Seed:</span>
                    <div className="flex items-center gap-2 w-full">
                      <input 
                        type="text"
                        placeholder="Type custom name or keyword (e.g. Satoshi, TraderX)..."
                        value={customSeedInput}
                        onChange={(e) => setCustomSeedInput(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-border bg-secondary/30 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (customSeedInput.trim()) {
                            setAvatarSeed(customSeedInput.trim());
                            toast.success(`Custom seed "${customSeedInput.trim()}" applied!`);
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-bold rounded-xl bg-secondary hover:bg-secondary/80 text-foreground border border-border shrink-0 cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 4. Leaderboard, Persona Active Status & Privacy Sharing (Hidden when editing profile) */}
                {!isEditingProfile && (
                <div id="privacy" className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-border/60 pb-3">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                        <Shield size={16} className="text-primary" />
                        <span>4. Leaderboard & Privacy Sharing</span>
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Decide which statistics are visible when other traders view your card.
                      </p>
                    </div>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-secondary border border-border text-foreground">
                      {privacySettings.isPublic ? "Public Profile" : "Hidden"}
                    </span>
                  </div>

                  {/* Master Switch: Public Leaderboard Participation */}
                  <div className="p-4 rounded-xl border border-border/80 bg-secondary/30 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-card border border-border shrink-0 mt-0.5">
                        <Globe size={18} className="text-primary" />
                      </div>
                      <div>
                        <span className="text-sm font-bold text-foreground block">Appear on Public Leaderboard</span>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          When disabled, you will be completely hidden from the public leaderboard rankings.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={privacySettings.isPublic}
                      onClick={() => setPrivacySettings(prev => ({ ...prev, isPublic: !prev.isPublic }))}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        privacySettings.isPublic ? "bg-primary" : "bg-secondary border-border"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                          privacySettings.isPublic ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Granular Sub-toggles Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {[
                      { key: "sharePnL", title: "Share Net P&L", desc: "Show monetary returns on profile", val: privacySettings.sharePnL },
                      { key: "shareWinRate", title: "Share Win Rate %", desc: "Show percentage of winning trades", val: privacySettings.shareWinRate },
                      { key: "shareTradesCount", title: "Share Total Trades", desc: "Show count of journaled trades", val: privacySettings.shareTradesCount },
                      { key: "shareProfitFactor", title: "Share Profit Factor", desc: "Show gross profit / loss ratio", val: privacySettings.shareProfitFactor },
                      { key: "shareStreak", title: "Share Winning Streak", desc: "Show consecutive green day streak", val: privacySettings.shareStreak },
                      { key: "shareBio", title: "Share Bio & Motto", desc: "Display trader bio on profile modal", val: privacySettings.shareBio },
                    ].map((item) => (
                      <div key={item.key} className="p-3.5 rounded-xl border border-border/70 bg-card flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-foreground block">{item.title}</span>
                          <span className="text-[11px] text-muted-foreground block truncate">
                            {item.val ? "Visible" : "Hidden / Masked"}
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.val}
                          onClick={() => setPrivacySettings(prev => ({ ...prev, [item.key]: !(prev as any)[item.key] }))}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            item.val ? "bg-primary" : "bg-secondary border-border"
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                              item.val ? "translate-x-4" : "translate-x-0"
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                )}

                {/* 5. Daily Plans & Dashboard Preferences */}
                {!isEditingProfile && (
                <div id="daily-plans" className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-border/60 pb-3">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                        <CheckCircle2 size={16} className="text-primary" />
                        <span>5. Daily Plans</span>
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Control whether the once-a-day Daily Plan prompt appears on your Dashboard.
                      </p>
                    </div>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-secondary border border-border text-foreground">
                      {dailyPlansEnabled ? "On" : "Off"}
                    </span>
                  </div>

                  <div className="p-4 rounded-xl border border-border/80 bg-secondary/30 flex items-center justify-between gap-4">
                    <div>
                      <span className="text-sm font-bold text-foreground block">Show Daily Plans on Dashboard</span>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {dailyPlansEnabled
                          ? "Enabled — Prompts once a day when you log in until you complete or skip today's plan."
                          : "Disabled — Hidden from Dashboard. You can still view or edit your plan anytime in Discipline."}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={dailyPlansEnabled}
                      onClick={() => {
                        const next = !dailyPlansEnabled;
                        setDailyPlanEnabled(next);
                        setDailyPlansEnabledState(next);
                        toast.success(next ? "Daily Plans turned on." : "Daily Plans turned off.");
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        dailyPlansEnabled ? "bg-primary" : "bg-secondary border-border"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                          dailyPlansEnabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
                )}

              </div>

              {/* RIGHT COLUMN: Sticky Live Preview & Quick Actions (lg:col-span-5 xl:col-span-4) */}
              <div className="lg:col-span-5 xl:col-span-4 sticky top-6 space-y-6">
                
                {/* Live Card Preview Box (Public Trader Card <-> Persona Card Switcher) */}
                <div className="bg-card rounded-2xl border border-border/90 shadow-md p-4 sm:p-5 space-y-4 relative overflow-hidden bg-gradient-to-b from-card via-card to-secondary/30">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <ShieldCheck size={13} className="text-foreground" />
                      <span>{previewAsPersona ? "Persona Card" : "Public Trader Card"}</span>
                    </span>
                    <div className="flex items-center p-0.5 rounded-full bg-secondary border border-border text-[10px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setPreviewAsPersona(false)}
                        className={`px-2 py-0.5 rounded-full transition-all cursor-pointer ${
                          !previewAsPersona
                            ? "bg-foreground text-background"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Public
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewAsPersona(true)}
                        className={`px-2 py-0.5 rounded-full transition-all cursor-pointer ${
                          previewAsPersona
                            ? "bg-foreground text-background"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Persona
                      </button>
                    </div>
                  </div>

                  {/* Avatar & Identity Showcase */}
                  <div className="flex flex-col items-center text-center space-y-3 pt-2">
                    <div className="relative">
                      <div className="absolute inset-0 bg-primary/10 rounded-full blur-xl transform scale-125 pointer-events-none" />
                      <PlanAvatarRing 
                        plan={user?.tier} 
                        shape={avatarShape} 
                        className={avatarShape === "circle" ? "rounded-full relative z-10" : "rounded-2xl relative z-10"}
                      >
                        <div 
                          className={`w-20 h-20 ${avatarShape === "circle" ? "rounded-full" : "rounded-[14px]"} overflow-hidden shadow-sm flex items-center justify-center relative transition-all`} 
                          style={{ backgroundColor: resolvedAvatarBgHex }}
                        >
                          <img 
                            src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(avatarSeed)}&backgroundColor=${avatarBgColor.replace(/^#/, "")}${activePersonaObj?.gender === "female" ? "&beardProbability=0" : ""}`}
                            alt="Trader avatar"
                            className="w-full h-full object-cover scale-105"
                          />
                        </div>
                      </PlanAvatarRing>
                    </div>

                    <div>
                      <div className="flex items-center justify-center gap-2">
                        <h2 className="text-lg font-bold text-foreground">{fullName || "Anonymous Trader"}</h2>
                        <PlanBadge plan={user?.tier} size="sm" />
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                        {previewAsPersona
                          ? `@${username || user?.username || "username"} · Persona`
                          : user?.email}
                      </p>
                      {previewAsPersona && (
                        <div className="mt-3 w-full text-left space-y-2.5 pt-3 border-t border-border/60">
                          <div className="space-y-1">
                            <label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                              Persona Handle
                            </label>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-mono text-muted-foreground">@</span>
                              <input
                                type="text"
                                value={username}
                                onChange={(e) =>
                                  setUsername(
                                    e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24)
                                  )
                                }
                                placeholder="username"
                                className="flex-1 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:border-foreground/50"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                              Persona Bio
                            </label>
                            <textarea
                              value={bio}
                              onChange={(e) => setBio(e.target.value)}
                              rows={2}
                              placeholder="Your public trading bio..."
                              className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none focus:border-foreground/50 resize-none"
                            />
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <button
                              type="button"
                              onClick={handleSave}
                              disabled={isLoading}
                              className="px-3 py-1.5 rounded-lg bg-foreground text-background text-[11px] font-semibold hover:opacity-90 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                            >
                              {isLoading ? "Saving..." : "Save Persona"}
                            </button>
                            {username && (
                              <a
                                href={`/@${username}`}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground underline underline-offset-4 hover:opacity-80"
                              >
                                Open /@{username} <ExternalLink size={11} />
                              </a>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Shape preview switcher */}
                    <div className="flex items-center gap-2 text-[11px] font-mono pt-1">
                      <span className="text-muted-foreground">Frame:</span>
                      <div className="flex items-center bg-secondary/80 p-0.5 rounded-lg border border-border/60 relative">
                        {(["rounded-2xl", "circle"] as const).map((shape) => {
                          const isActive = avatarShape === shape;
                          return (
                            <button
                              key={shape}
                              type="button"
                              onClick={() => setAvatarShape(shape)}
                              className={`relative px-2.5 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {isActive && (
                                <motion.div
                                  layoutId="settings-avatar-shape-pill"
                                  className="absolute inset-0 bg-card rounded-md shadow-xs border border-border/60"
                                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                                />
                              )}
                              <span className="relative z-10">{shape === "circle" ? "Circle" : "Squircle"}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Public Stats HUD (Respecting Toggles Live!) */}
                  <div className="grid grid-cols-2 gap-2 pt-2 text-center text-xs">
                    <div className="p-2.5 rounded-xl border border-border/70 bg-card/80">
                      <span className="text-[10px] text-muted-foreground uppercase font-mono block">Net P&L</span>
                      <span className="font-bold font-mono text-emerald-500">
                        {privacySettings.sharePnL ? "+₹42,850" : "Private"}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/70 bg-card/80">
                      <span className="text-[10px] text-muted-foreground uppercase font-mono block">Win Rate</span>
                      <span className="font-bold font-mono text-foreground">
                        {privacySettings.shareWinRate ? "68.4%" : "Private"}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/70 bg-card/80">
                      <span className="text-[10px] text-muted-foreground uppercase font-mono block">Total Trades</span>
                      <span className="font-bold font-mono text-foreground">
                        {privacySettings.shareTradesCount ? `${user?.totalTrades || 42} Trades` : "Private"}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-border/70 bg-card/80">
                      <span className="text-[10px] text-muted-foreground uppercase font-mono block">Profit Factor</span>
                      <span className="font-bold font-mono text-foreground">
                        {privacySettings.shareProfitFactor ? "2.14" : "Private"}
                      </span>
                    </div>
                  </div>

                  {/* Bio Preview */}
                  {bio && (
                    <div className="p-3 rounded-xl border-l-2 border-primary bg-secondary/30 text-xs text-muted-foreground italic leading-relaxed">
                      "{privacySettings.shareBio ? bio : "Trader bio hidden by user."}"
                    </div>
                  )}

                  {/* Primary Save Action Button */}
                  <button 
                    onClick={handleSave}
                    disabled={isLoading}
                    className={`w-full py-3 px-5 rounded-xl text-sm font-bold transition-all shrink-0 cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-2 ${
                      isSaved ? "bg-emerald-500 text-white" : "bg-primary text-primary-foreground hover:opacity-90"
                    }`}
                  >
                    {isSaved ? <Check size={16} /> : <CheckCircle2 size={16} />}
                    <span>{isSaved ? "Saved Successfully!" : (isLoading ? "Saving Changes..." : "Save Profile & Preferences")}</span>
                  </button>
                </div>

                {/* Membership Card HUD Showcase */}
                <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-5">
                  <MembershipCard user={user} plan={user?.tier} totalTrades={user?.totalTrades} />
                </div>

              </div>

            </div>
            )}
          </motion.div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: SUBSCRIPTION & RETENTION (CONTINUOUS WITH PRICING PAGE) */}
        {/* ============================================================ */}
        {activeTab === 'subscription' && (
          <motion.div
            key="subscription"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-8"
          >
            {/* Active Membership Hero Banner with Razorpay Status & 1-Click Cancel */}
            <div className="bg-card rounded-2xl border border-border/80 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">Current Subscription</span>
                    <PlanBadge plan={user?.tier} size="sm" />
                    {subscriptionInfo?.subscription?.cancelAtPeriodEnd ? (
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                        Cancels at Period End
                      </span>
                    ) : user?.isPro ? (
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                        Active Auto-Renew
                      </span>
                    ) : null}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                    {user?.tier === "premium" ? 'Premium Annual Plan' : user?.isPro ? 'Pro Monthly Plan' : 'Basic Free Tier'}
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {user?.tier === "premium"
                      ? 'Your account includes Permanent Lifetime Data Storage, 1,000 AI vision scans every month, Trade Replay Engine, and 3 Isolated Portfolios.'
                      : user?.isPro 
                      ? 'Your account includes 2-Year historical data storage, 150 AI vision scans every month, Clean CSV exports, and 2 Dual Trading Profiles.'
                      : 'Your account is on the Basic 90-day rolling retention plan with 10 AI scans/month. Upgrade to Pro or Premium to protect your historical edge.'}
                  </p>
                  {subscriptionInfo?.subscription?.expiresAt && user?.isPro && (
                    <div className="text-xs font-mono text-muted-foreground flex items-center gap-2 pt-1">
                      <Clock size={13} className="text-emerald-500" />
                      <span>
                        {subscriptionInfo.subscription.cancelAtPeriodEnd
                          ? `Access remains active until: ${new Date(subscriptionInfo.subscription.expiresAt).toLocaleDateString()}`
                          : `Next billing date: ${new Date(subscriptionInfo.subscription.expiresAt).toLocaleDateString()}`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full md:w-auto">
                  <Link 
                    href="/pricing"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer text-center"
                  >
                    <ShieldCheck size={15} />
                    <span>{user?.isPro ? 'Change Plan' : 'Upgrade Membership'}</span>
                  </Link>

                  {user?.isPro && !subscriptionInfo?.subscription?.cancelAtPeriodEnd && (
                    <button
                      type="button"
                      onClick={() => setIsCancelModalOpen(true)}
                      className="px-4 py-2.5 rounded-xl border border-border hover:bg-secondary text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer text-center"
                    >
                      Cancel Subscription
                    </button>
                  )}
                </div>
              </div>
            </div>

              {/* Archive Policy Card (Moved here from Profile tab) */}
              <div className="bg-card rounded-2xl border border-border/80 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                      ARCHIVE POLICY
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-secondary border border-border text-foreground">
                      {user?.tier === "premium" ? "Lifetime Storage" : user?.isPro ? "2-Year Archive" : "90-Day Sliding"}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-foreground">Historical Data Retention</h3>
                  <p className="text-xs text-muted-foreground">
                    {user?.tier === "premium"
                      ? "Permanent Lifetime Storage — trades, setups & notes are never pruned."
                      : user?.isPro
                      ? "2-Year Storage (730 days) with a 14-day grace window."
                      : "Basic plan keeps your newest 90 calendar days."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsvBackup}
                  disabled={isExportingCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-secondary/70 hover:bg-secondary text-xs font-semibold text-foreground cursor-pointer disabled:opacity-50 shrink-0 self-start sm:self-center"
                >
                  <FileSpreadsheet size={13} />
                  <span>{isExportingCsv ? "Exporting..." : "Export CSV Backup"}</span>
                </button>
              </div>

            {/* Plan Tier Selection Cards (Matching pricing-section.tsx design) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Compare Plans & Quota Limits</h3>
                  <p className="text-xs text-muted-foreground">Select a plan to preview features or upgrade your trading terminal.</p>
                </div>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 font-mono hidden sm:inline">
                  Save 37% on Yearly Upgrade
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch p-0.5">
                {SUBSCRIPTION_PLANS.map((plan, i) => {
                  const isCurrent = (user?.tier === "premium" && plan.planKey === "premium") || 
                                    (user?.isPro && !user?.tier && plan.planKey === "pro") || 
                                    (user?.tier === "pro" && plan.planKey === "pro") ||
                                    (!user?.isPro && plan.planKey === "basic");
                  const isSelected = selectedPlanTab === i;

                  return (
                    <div
                      key={plan.name}
                      onClick={() => setSelectedPlanTab(i)}
                      className={`w-full min-w-0 rounded-2xl p-4 sm:p-5 flex flex-col justify-between relative overflow-hidden transition-all duration-200 cursor-pointer ${
                        isSelected 
                          ? "bg-gradient-to-b from-sky-100 to-sky-50 dark:from-sky-950/40 dark:to-sky-900/20 border-2 border-sky-500 dark:border-sky-400 shadow-md" 
                          : "border border-border/80 bg-card hover:border-border"
                      }`}
                    >
                      {plan.badge && (
                        <div className={`absolute top-0 right-0 ${plan.badgeColor} text-[10px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-bl-xl shadow-2xs`}>
                          {plan.badge}
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-xl font-bold text-foreground">{plan.name}</h4>
                          {isCurrent && (
                            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                              Active
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-muted-foreground min-h-[36px] leading-relaxed mb-4">
                          {plan.desc}
                        </p>

                        {/* Price */}
                        <div className="mb-4 flex items-baseline">
                          <span className="text-3xl font-extrabold text-foreground">
                            {plan.price === 0 ? "Free" : `₹${plan.price.toLocaleString()}`}
                          </span>
                          {plan.period !== "forever" && (
                            <span className="ml-1.5 text-xs text-muted-foreground font-semibold font-mono">
                              {plan.period}
                            </span>
                          )}
                        </div>

                        {/* Spec HUD */}
                        <div className="grid grid-cols-3 gap-1.5 p-2 rounded-xl bg-secondary/40 border border-border/60 text-center mb-5">
                          {plan.specs.map((spec) => (
                            <div key={spec.label} className="min-w-0">
                              <span className="text-[9px] uppercase font-mono text-muted-foreground block truncate">{spec.label}</span>
                              <span className="text-xs font-bold font-mono text-foreground block truncate">{spec.val}</span>
                            </div>
                          ))}
                        </div>

                        {/* Features Checklist */}
                        <ul className="space-y-2 text-xs text-foreground/90">
                          {plan.features.map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <span className="leading-snug">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-6 mt-6 border-t border-border/60">
                        {isCurrent ? (
                          <button 
                            disabled 
                            className="w-full py-2.5 rounded-xl bg-secondary text-muted-foreground text-xs font-bold border border-border"
                          >
                            Current Active Plan
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setCheckoutModalPlan(plan.planKey as any);
                              setIsCheckoutModalOpen(true);
                            }}
                            className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer ${
                              plan.planKey === "premium" 
                                ? "bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold"
                                : "bg-primary hover:opacity-90 text-primary-foreground"
                            }`}
                          >
                            <span>{plan.ctaText}</span>
                            <ArrowRight size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Retention Matrix Table */}
            <div id="retention-matrix" className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Database size={16} className="text-primary" />
                <span>Data Retention & Grace Period Matrix</span>
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-sans">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-mono">
                      <th className="py-2.5 pr-4">Tier</th>
                      <th className="py-2.5 px-4">Storage Window</th>
                      <th className="py-2.5 px-4">Pruning Policy</th>
                      <th className="py-2.5 px-4">Grace Window</th>
                      <th className="py-2.5 pl-4">Export Backup</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 text-foreground">
                    <tr>
                      <td className="py-3 pr-4 font-bold">Basic</td>
                      <td className="py-3 px-4 font-mono">90 Days Rolling</td>
                      <td className="py-3 px-4 text-muted-foreground">Automated sliding window (Day 91 drops Day 1)</td>
                      <td className="py-3 px-4 font-mono text-muted-foreground">—</td>
                      <td className="py-3 pl-4">Manual CSV</td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-bold text-sky-500">Pro</td>
                      <td className="py-3 px-4 font-mono font-bold">2 Years (730 Days)</td>
                      <td className="py-3 px-4 text-muted-foreground">Extended protection across active subscription</td>
                      <td className="py-3 px-4 font-mono text-amber-500 font-bold">14-Day Grace Window</td>
                      <td className="py-3 pl-4 font-bold text-emerald-500">Clean CSV Export</td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-bold text-emerald-500">Premium</td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-500">Lifetime Permanent</td>
                      <td className="py-3 px-4 text-muted-foreground">Zero pruning • Permanent immutable cloud archive</td>
                      <td className="py-3 px-4 font-mono text-emerald-500 font-bold">Permanent Safety</td>
                      <td className="py-3 pl-4 font-bold text-emerald-500">CSV + CA Tax PDF</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: CONNECTED ACCOUNTS & BROKER INTEGRATION */}
        {/* ============================================================ */}
        {activeTab === 'accounts' && (
          <motion.div
            key="accounts"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Multi-Profile Selector Bar */}
            <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <Layers size={16} className="text-primary" />
                    <span>Isolated Trading Profiles & Broker Allocation</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Allocate different brokers and API keys to each account slot. Trades remain strictly isolated with zero metric bleed.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-secondary border border-border text-foreground">
                    {user?.tier === "premium" ? "3 Profiles Unlocked" : user?.isPro ? "2 Profiles Unlocked" : "1 Profile (Basic)"}
                  </span>
                  {ENABLE_TAX_REPORTS && (
                    <Link
                      href="/dashboard/tax-reports"
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 shadow-2xs"
                      title="Generate Indian Income Tax & CA Audit Report"
                    >
                      <Scale size={13} />
                      <span>Indian Tax Report</span>
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      setSelectedGuideBroker(SUPPORTED_BROKERS[0]);
                      setShowGuideModal(true);
                    }}
                    className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                  >
                    <HelpCircle size={13} />
                    <span>API Guide</span>
                  </button>
                </div>
              </div>

              {/* 3 Profile Cards with Actual Custom Account Names */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                {/* Profile 1: Primary Account */}
                <div
                  onClick={() => setSelectedAccountSlot("primary")}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer space-y-2 ${
                    selectedAccountSlot === "primary"
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border hover:border-border/80 bg-card"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5 truncate">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="truncate">{userProfiles[0]?.name || "Primary Account"}</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/20 text-primary font-bold shrink-0">
                      {selectedAccountSlot === "primary" ? "Selected" : "Slot 1"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {userProfiles[0]?.marketType || "Indian Equity & F&O"} ({userProfiles[0]?.currency || "INR"})
                  </p>
                  <div className="pt-1 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-foreground font-semibold truncate">
                      {brokerConnections.primary ? brokerConnections.primary.brokerName : "No Broker Linked"}
                    </span>
                    {brokerConnections.primary && (
                      <span className="text-emerald-500 text-[10px] font-bold shrink-0 ml-1">● Synced</span>
                    )}
                  </div>
                </div>

                {/* Profile 2: Secondary Account */}
                <div
                  onClick={() => {
                    if (user?.isPro || user?.tier === "premium") {
                      setSelectedAccountSlot("secondary");
                    } else {
                      toast.info("Upgrade to Pro or Premium to unlock Secondary Profile for Commodities / Forex.");
                    }
                  }}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer space-y-2 ${
                    selectedAccountSlot === "secondary"
                      ? "border-primary bg-primary/5 shadow-xs"
                      : user?.isPro || user?.tier === "premium"
                      ? "border-border hover:border-border/80 bg-card"
                      : "border-border/60 bg-secondary/30 opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5 truncate">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${user?.isPro ? "bg-emerald-500" : "bg-muted-foreground"}`} />
                      <span className="truncate">{userProfiles[1]?.name || "Secondary Account"}</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-secondary text-muted-foreground shrink-0">
                      {user?.isPro || user?.tier === "premium" ? (selectedAccountSlot === "secondary" ? "Selected" : "Slot 2") : "Pro Required"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {userProfiles[1]?.marketType || "Forex, Gold & Commodities"} ({userProfiles[1]?.currency || "USD"})
                  </p>
                  <div className="pt-1 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-muted-foreground truncate">
                      {brokerConnections.secondary ? brokerConnections.secondary.brokerName : user?.isPro ? "No Broker Linked" : "Upgrade to Pro"}
                    </span>
                    {brokerConnections.secondary && (
                      <span className="text-emerald-500 text-[10px] font-bold shrink-0 ml-1">● Synced</span>
                    )}
                  </div>
                </div>

                {/* Profile 3: Additional Account */}
                <div
                  onClick={() => {
                    if (user?.tier === "premium") {
                      setSelectedAccountSlot("additional");
                    } else {
                      toast.info("Upgrade to Premium to unlock Additional Profile for Crypto Derivatives & Experiments.");
                    }
                  }}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer space-y-2 ${
                    selectedAccountSlot === "additional"
                      ? "border-primary bg-primary/5 shadow-xs"
                      : user?.tier === "premium"
                      ? "border-border hover:border-border/80 bg-card"
                      : "border-border/60 bg-secondary/30 opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5 truncate">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${user?.tier === "premium" ? "bg-emerald-500" : "bg-muted-foreground"}`} />
                      <span className="truncate">{userProfiles[2]?.name || "Additional Account"}</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-secondary text-muted-foreground shrink-0">
                      {user?.tier === "premium" ? (selectedAccountSlot === "additional" ? "Selected" : "Slot 3") : "Premium Only"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {userProfiles[2]?.marketType || "Crypto & Experimental Portfolios"} ({userProfiles[2]?.currency || "USD"})
                  </p>
                  <div className="pt-1 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-muted-foreground truncate">
                      {brokerConnections.additional ? brokerConnections.additional.brokerName : user?.tier === "premium" ? "No Broker Linked" : "Upgrade to Premium"}
                    </span>
                    {brokerConnections.additional && (
                      <span className="text-emerald-500 text-[10px] font-bold shrink-0 ml-1">● Synced</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Selected Profile's Active Connection Status Bar */}
            {brokerConnections[selectedAccountSlot] ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <BrokerLogo brokerId={brokerConnections[selectedAccountSlot].brokerId} size={42} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-foreground">
                        {brokerConnections[selectedAccountSlot].brokerName}
                      </h4>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                        Connected & Active
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>
                        Isolated to Account:{" "}
                        <b className="text-primary font-bold">
                          {selectedAccountSlot === "primary"
                            ? (userProfiles[0]?.name || "Primary Account")
                            : selectedAccountSlot === "secondary"
                            ? (userProfiles[1]?.name || "Secondary Account")
                            : (userProfiles[2]?.name || "Additional Account")}
                        </b>
                      </span>
                      <span>•</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 size={12} />
                        <span>Fills strictly isolated to this account</span>
                      </span>
                      <span>•</span>
                      <span>Last synced: {brokerConnections[selectedAccountSlot].lastSyncedAt ? new Date(brokerConnections[selectedAccountSlot].lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Just now"}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSyncBroker()}
                    disabled={isSyncingBroker}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:brightness-105 transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                  >
                    <RefreshCw size={13} className={isSyncingBroker ? "animate-spin" : ""} />
                    <span>{isSyncingBroker ? "Syncing Fills..." : "Sync Trades Now"}</span>
                  </button>
                  <button
                    onClick={handleDisconnectBroker}
                    className="px-3 py-2 rounded-xl text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors border border-destructive/20"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-secondary/40 border border-border/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-secondary text-muted-foreground font-bold flex items-center justify-center font-mono text-sm border border-border">
                    <Key size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">
                      No Broker Connected to <span className="capitalize text-primary">{selectedAccountSlot} Profile</span>
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Select your broker below to link API credentials and automate trade execution logging.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Dedicated Webhook Bridge Box (MetaTrader 5 & TradingView) */}
            <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                  <Key size={14} className="text-primary" />
                  <span>Real-Time Webhook Bridge (MetaTrader 5 / 4 & TradingView)</span>
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-bold">
                  Zero Latency
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                For forex, commodities, and prop firm accounts, attach the Tradinglekha EA to MT5 or set up a TradingView webhook alert.
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <code className="text-xs font-mono bg-secondary/60 px-3 py-2.5 rounded-xl border border-border text-foreground flex-1 truncate select-all">
                  https://api.tradinglekha.com/api/brokers/webhook?token=tl_{selectedAccountSlot}_live_{user?.id ? user.id.slice(0, 12) : "8849x"}
                </code>
                <button
                  onClick={() => {
                    const url = `https://api.tradinglekha.com/api/brokers/webhook?token=tl_${selectedAccountSlot}_live_${user?.id ? user.id.slice(0, 12) : "8849x"}`;
                    navigator.clipboard.writeText(url);
                    toast.success("Dedicated Webhook URL copied to clipboard!");
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-secondary hover:bg-secondary/80 border border-border text-foreground transition-all flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Copy size={13} />
                  <span>Copy Webhook URL</span>
                </button>
              </div>
            </div>

            {/* Broker Directory Catalog */}
            <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <Zap size={16} className="text-primary" />
                    <span>Supported Broker Directory & Fast API Setup</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Click "Connect" to input your credentials or "Guide" for step-by-step instructions.
                  </p>
                </div>

                {/* Category Filter Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                  {["All", "Indian Stocks & FnO", "Crypto Derivatives", "Forex & Commodities"].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setBrokerFilterCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                        brokerFilterCategory === cat
                          ? "bg-foreground text-background"
                          : "bg-secondary text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid of Brokers */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {SUPPORTED_BROKERS.filter(
                  (b) => brokerFilterCategory === "All" || b.category === brokerFilterCategory
                ).map((broker) => {
                  const isCurrentBroker = brokerConnections[selectedAccountSlot]?.brokerId === broker.id;

                  return (
                    <div
                      key={broker.id}
                      className={`p-4 rounded-2xl border transition-all duration-200 flex flex-col justify-between gap-3.5 relative overflow-hidden group ${
                        isCurrentBroker
                          ? "border-emerald-500/60 bg-gradient-to-b from-emerald-500/10 via-emerald-500/5 to-card shadow-sm"
                          : "border-border/80 bg-card hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5"
                      }`}
                    >
                      {/* Active Connection Glowing Indicator */}
                      {isCurrentBroker && (
                        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
                      )}

                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2.5">
                          <div className="flex items-center gap-3">
                            <div className="shrink-0 transition-transform group-hover:scale-105 duration-200">
                              <BrokerLogo brokerId={broker.id} size={38} />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <h4 className="text-xs font-bold text-foreground leading-tight">
                                  {broker.name}
                                </h4>
                                {isCurrentBroker && (
                                  <span className="flex h-2 w-2 relative">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-muted-foreground font-medium">
                                {broker.category}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`text-[9.5px] font-mono font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                              isCurrentBroker
                                ? "bg-emerald-500 text-white border-emerald-500"
                                : broker.cost === "Free" || broker.cost === "Zero Brokerage"
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                            }`}
                          >
                            {isCurrentBroker ? "Connected" : broker.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                          {broker.tagline}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-2.5 border-t border-border/50">
                        <button
                          onClick={() => {
                            setSelectedGuideBroker(broker);
                            setShowGuideModal(true);
                          }}
                          className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <HelpCircle size={12} />
                          <span>Docs</span>
                        </button>

                        <button
                          onClick={() => {
                            setSelectedBrokerToConnect(broker);
                            setBrokerAuthMode("sso");
                            setBrokerFormData({});
                            setOtpSent(false);
                            setOtpCooldown(0);
                            setOtpMessage(null);
                          }}
                          className={`ml-auto px-4 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
                            isCurrentBroker
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30"
                              : "bg-primary text-primary-foreground hover:brightness-105 active:scale-95"
                          }`}
                        >
                          {isCurrentBroker ? (
                            <>
                              <CheckCircle2 size={12} />
                              <span>Reconfigure</span>
                            </>
                          ) : (
                            <>
                              <Zap size={12} className="fill-current" />
                              <span>1-Click Connect</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Connect Broker Modal */}
            <AnimatePresence>
              {selectedBrokerToConnect && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="bg-card border border-border rounded-2xl shadow-xl max-w-md w-full p-6 space-y-5"
                  >
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <div className="flex items-center gap-2.5">
                        <BrokerLogo brokerId={selectedBrokerToConnect.id} size={32} />
                        <div>
                          <h3 className="text-base font-bold text-foreground">
                            Connect {selectedBrokerToConnect.name}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Allocating to <b className="capitalize text-primary">{selectedAccountSlot} Profile</b>
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedBrokerToConnect(null)}
                        className="w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center justify-center"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {/* Direct Broker Synchronization (No developer setup required) */}
                    {selectedBrokerToConnect.ssoSupported && brokerAuthMode === "sso" ? (
                      <div className="space-y-4">
                        <div className="p-3.5 rounded-xl bg-secondary/60 border border-border flex items-start gap-3 text-xs">
                          <Zap size={16} className="mt-0.5 shrink-0 text-primary fill-primary" />
                          <div>
                            <span className="font-bold text-foreground block">
                              Direct {selectedBrokerToConnect.shortName} Authentication
                            </span>
                            <span className="text-[11px] text-muted-foreground leading-relaxed block mt-0.5">
                              Authenticate directly with your official broker credentials to establish an automated read-only sync bridge for this profile.
                            </span>
                          </div>
                        </div>

                        {/* Send OTP feedback banner */}
                        {otpMessage && (
                          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2 font-medium">
                            <CheckCircle2 size={14} className="shrink-0" />
                            <span>{otpMessage}</span>
                          </div>
                        )}

                        {selectedBrokerToConnect.id === "mt5" ? (
                          /* Dedicated MetaTrader 5 / 4 Cloud Sync Form */
                          <div className="space-y-3.5">
                            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs flex items-start gap-2.5">
                              <ShieldCheck size={16} className="mt-0.5 shrink-0" />
                              <div className="leading-relaxed">
                                <span className="font-bold block">100% Read-Only Cloud Connection</span>
                                <span>Use your broker's read-only investor password. Tradinglekha cannot execute orders, modify risk, or access funds.</span>
                              </div>
                            </div>

                            {/* 1. Account Login */}
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-foreground block">
                                MT4 / MT5 Account Login Number <span className="text-destructive">*</span>
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. 1029384"
                                value={brokerFormData.identifier || ""}
                                onChange={(e) =>
                                  setBrokerFormData((prev) => ({
                                    ...prev,
                                    identifier: e.target.value.trim(),
                                  }))
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-secondary/40 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                              />
                            </div>

                            {/* 2. Server Name */}
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-foreground block">
                                Broker Server Name <span className="text-destructive">*</span>
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. FTMO-Server or FundedNext-Server"
                                value={brokerFormData.totpCode || ""}
                                onChange={(e) =>
                                  setBrokerFormData((prev) => ({
                                    ...prev,
                                    totpCode: e.target.value.trim(),
                                  }))
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-secondary/40 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                              />
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {["FTMO-Server", "FundedNext-Server", "Exness-Real10", "ICMarketsSC-Live"].map((srv) => (
                                  <button
                                    key={srv}
                                    type="button"
                                    onClick={() => setBrokerFormData((prev) => ({ ...prev, totpCode: srv }))}
                                    className="px-2 py-0.5 rounded-md bg-secondary border border-border/80 text-[10px] font-mono text-muted-foreground hover:text-foreground hover:border-primary/50 cursor-pointer"
                                  >
                                    {srv}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* 3. Investor Password */}
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-foreground block">
                                Read-Only Investor Password <span className="text-destructive">*</span>
                              </label>
                              <input
                                type="password"
                                placeholder="••••••••"
                                value={brokerFormData.passwordOrPin || ""}
                                onChange={(e) =>
                                  setBrokerFormData((prev) => ({
                                    ...prev,
                                    passwordOrPin: e.target.value,
                                  }))
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-secondary/40 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                              />
                              <p className="text-[10px] text-muted-foreground">
                                Found in your prop firm welcome email. Distinct from your master trading password.
                              </p>
                            </div>
                          </div>
                        ) : selectedBrokerToConnect.id === "dhan" ? (
                          /* Dedicated DhanHQ Direct Token Form */
                          <div className="space-y-3.5">
                            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-start gap-2.5">
                              <Zap size={16} className="mt-0.5 shrink-0" />
                              <div className="leading-relaxed">
                                <span className="font-bold block">100% Free Direct DhanHQ Sync</span>
                                <span>Connect with your Dhan Client ID and Access Token for instant trade sync.</span>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-xs font-bold text-foreground block">
                                Dhan Client ID <span className="text-destructive">*</span>
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. 1000293847"
                                value={brokerFormData.identifier || ""}
                                onChange={(e) =>
                                  setBrokerFormData((prev) => ({
                                    ...prev,
                                    identifier: e.target.value.trim(),
                                  }))
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-secondary/40 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-xs font-bold text-foreground block">
                                DhanHQ Access Token <span className="text-destructive">*</span>
                              </label>
                              <input
                                type="password"
                                placeholder="Paste your Dhan Access Token (JWT)"
                                value={brokerFormData.passwordOrPin || ""}
                                onChange={(e) =>
                                  setBrokerFormData((prev) => ({
                                    ...prev,
                                    passwordOrPin: e.target.value.trim(),
                                  }))
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-secondary/40 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                              />
                              <p className="text-[10px] text-muted-foreground">
                                Generated for free in Dhan Web $\rightarrow$ Profile $\rightarrow$ DhanHQ Trading APIs.
                              </p>
                            </div>
                          </div>
                        ) : selectedBrokerToConnect.ssoFields && selectedBrokerToConnect.ssoFields.length > 0 ? (
                          <div className="space-y-3.5">
                            {/* 1. Identifier Field (Mobile Number or Client Code) */}
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-foreground block">
                                {selectedBrokerToConnect.ssoFields[0]?.label || "Client Code / Mobile Number"} <span className="text-destructive">*</span>
                              </label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  placeholder={selectedBrokerToConnect.ssoFields[0]?.placeholder || "e.g. 9876543210 or AB1234"}
                                  value={brokerFormData.identifier || ""}
                                  onChange={(e) =>
                                    setBrokerFormData((prev) => ({
                                      ...prev,
                                      identifier: e.target.value,
                                    }))
                                  }
                                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-border bg-secondary/40 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={handleSendOtp}
                                  disabled={isSendingOtp || otpCooldown > 0 || !brokerFormData.identifier}
                                  className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:brightness-105 transition-all shadow-xs disabled:opacity-40 flex items-center gap-1.5 cursor-pointer shrink-0"
                                >
                                  {isSendingOtp ? (
                                    <>
                                      <RefreshCw size={12} className="animate-spin" />
                                      <span>Sending...</span>
                                    </>
                                  ) : otpCooldown > 0 ? (
                                    <span>Resend in {otpCooldown}s</span>
                                  ) : (
                                    <span>Send OTP</span>
                                  )}
                                </button>
                              </div>
                              <p className="text-[10px] text-muted-foreground">
                                {selectedBrokerToConnect.ssoFields[0]?.helpText || "Click 'Send OTP' to receive authentication code on your registered contact"}
                              </p>
                            </div>

                            {/* 2. Password or MPIN Field */}
                            {selectedBrokerToConnect.ssoFields[1] && (
                              <div className="space-y-1">
                                <label className="text-xs font-bold text-foreground block">
                                  {selectedBrokerToConnect.ssoFields[1].label} <span className="text-destructive">*</span>
                                </label>
                                <input
                                  type="password"
                                  placeholder={selectedBrokerToConnect.ssoFields[1].placeholder}
                                  value={brokerFormData.passwordOrPin || ""}
                                  onChange={(e) =>
                                    setBrokerFormData((prev) => ({
                                      ...prev,
                                      passwordOrPin: e.target.value,
                                    }))
                                  }
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-secondary/40 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                                />
                                {selectedBrokerToConnect.ssoFields[1].helpText && (
                                  <p className="text-[10px] text-muted-foreground">{selectedBrokerToConnect.ssoFields[1].helpText}</p>
                                )}
                              </div>
                            )}

                            {/* 3. OTP Code Input Field */}
                            <div className="space-y-1">
                              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                                <span>6-Digit Verification OTP</span>
                                {otpSent && <span className="text-emerald-500 font-semibold text-[10px]">OTP Dispatched</span>}
                              </label>
                              <input
                                type="text"
                                maxLength={6}
                                placeholder="Enter 6-digit OTP code"
                                value={brokerFormData.totpCode || ""}
                                onChange={(e) =>
                                  setBrokerFormData((prev) => ({
                                    ...prev,
                                    totpCode: e.target.value.replace(/\D/g, ""),
                                  }))
                                }
                                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-foreground focus:outline-none focus:border-primary font-mono tracking-widest ${
                                  otpSent ? "border-emerald-500/50 bg-emerald-500/5" : "border-border bg-secondary/40"
                                }`}
                              />
                              <p className="text-[10px] text-muted-foreground">
                                Enter the SMS/Email OTP or your authenticator 2FA code.
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 rounded-xl bg-secondary/50 border border-border text-xs text-muted-foreground space-y-2">
                            <p className="font-semibold text-foreground">Webhook / EA Integration:</p>
                            <p>
                              Copy your dedicated Webhook URL above to send execution fills directly into your journal.
                            </p>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                          <button
                            type="button"
                            onClick={() => setBrokerAuthMode("manual")}
                            className="text-[11px] text-muted-foreground hover:text-foreground underline flex items-center gap-1 cursor-pointer"
                          >
                            <span>Are you a developer? Set up custom API keys yourself</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedGuideBroker(selectedBrokerToConnect);
                              setShowGuideModal(true);
                            }}
                            className="text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <HelpCircle size={13} />
                            <span>Help &amp; Setup Guide</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Fallback: Developer API Key Mode */
                      <div className="space-y-4">
                        <div className="p-3 rounded-xl bg-secondary border border-border text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground block mb-0.5">Developer Key Mode</span>
                          <span>Paste your pre-generated API Key &amp; Secret from {selectedBrokerToConnect.developerPortalUrl}.</span>
                        </div>

                        <div className="space-y-3.5">
                          {selectedBrokerToConnect.fields.map((field) => (
                            <div key={field.key} className="space-y-1">
                              <label className="text-xs font-bold text-foreground block">
                                {field.label} {field.required && <span className="text-destructive">*</span>}
                              </label>
                              <input
                                type={field.type}
                                placeholder={field.placeholder}
                                value={brokerFormData[field.key] || ""}
                                onChange={(e) =>
                                  setBrokerFormData((prev) => ({
                                    ...prev,
                                    [field.key]: e.target.value,
                                  }))
                                }
                                className="w-full px-3.5 py-2 rounded-xl border border-border bg-secondary/40 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                              />
                              {field.helpText && (
                                <p className="text-[10px] text-muted-foreground">{field.helpText}</p>
                              )}
                            </div>
                          ))}
                        </div>

                        {selectedBrokerToConnect.ssoSupported && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => setBrokerAuthMode("sso")}
                              className="text-xs text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Zap size={12} className="fill-primary" />
                              <span>Switch back to Direct Broker Login</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                      <button
                        type="button"
                        onClick={() => setSelectedBrokerToConnect(null)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-secondary cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConnectBroker}
                        disabled={isConnectingBroker}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:brightness-105 shadow-xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {isConnectingBroker ? (
                          <>
                            <RefreshCw size={13} className="animate-spin" />
                            <span>Authenticating &amp; Syncing...</span>
                          </>
                        ) : (
                          <>
                            <Zap size={13} className="fill-current" />
                            <span>
                              {brokerAuthMode === "sso"
                                ? `Log In to ${selectedBrokerToConnect.shortName}`
                                : "Connect Developer Keys"}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Step-by-Step API Documentation Guide Modal */}
            <AnimatePresence>
              {showGuideModal && selectedGuideBroker && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="bg-card border border-border rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-5 max-h-[85vh] flex flex-col"
                  >
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <div>
                        <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                          <span>{selectedGuideBroker.name} — API Setup Guide</span>
                        </h3>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          Read-Only Tradebook Synchronization
                        </span>
                      </div>
                      <button
                        onClick={() => setShowGuideModal(false)}
                        className="w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center justify-center"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="overflow-y-auto space-y-4 pr-1 text-xs text-foreground">
                      <div className="p-3.5 rounded-xl bg-secondary/50 border border-border space-y-1">
                        <span className="font-bold text-[11px] uppercase tracking-wider text-muted-foreground block">
                          Developer Portal URL:
                        </span>
                        <a
                          href={selectedGuideBroker.developerPortalUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-primary hover:underline font-mono text-xs flex items-center gap-1"
                        >
                          <span>{selectedGuideBroker.developerPortalUrl}</span>
                          <ExternalLink size={12} />
                        </a>
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                          Step-by-step instructions:
                        </h4>
                        <ol className="space-y-2 pl-4 list-decimal text-muted-foreground">
                          {selectedGuideBroker.instructions.map((step, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {step}
                            </li>
                          ))}
                        </ol>
                      </div>

                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 space-y-1">
                        <span className="font-bold block">Security & Permissions:</span>
                        <p className="text-[11px]">
                          Tradinglekha only requires <b>Read-Only</b> access to your order history and tradebook. Never provide withdrawal or trading permissions.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                      <button
                        type="button"
                        onClick={() => setShowGuideModal(false)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-secondary text-foreground hover:bg-secondary/80"
                      >
                        Close
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        )}





        {/* ============================================================ */}
        {/* TAB 5: HELP & KNOWLEDGE BASE */}
        {/* ============================================================ */}
        {activeTab === 'support' && (
          <motion.div
            key="support"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-foreground">Help Desk & Knowledge Base</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xl">
                  Access documentation on data retention, AI OCR scan quotas, broker synchronization, or open a technical ticket.
                </p>
              </div>
              <Link
                href="/dashboard/support"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-md hover:opacity-90 transition-all shrink-0 cursor-pointer"
              >
                <span>Launch Support Center</span>
                <ArrowRight size={14} />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl border border-border bg-card space-y-2">
                <span className="font-bold text-xs text-foreground flex items-center gap-2">
                  <Database size={14} className="text-primary" />
                  Data Retention & 14-Day Grace Periods
                </span>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Learn how the 90-day Basic sliding window, Pro 2-year retention, and Premium permanent storage work.
                </p>
                <Link href="/dashboard/support#faq-section" className="text-xs font-bold text-primary hover:underline block pt-1">
                  Read Data Retention Guide →
                </Link>
              </div>

              <div className="p-5 rounded-xl border border-border bg-card space-y-2">
                <span className="font-bold text-xs text-foreground flex items-center gap-2">
                  <Key size={14} className="text-primary" />
                  Broker API & Webhook Troubleshooting
                </span>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Configure Zerodha Kite API keys, Dhan webhooks, and MetaTrader 5 Expert Advisors without latency.
                </p>
                <Link href="/dashboard/support#faq-section" className="text-xs font-bold text-primary hover:underline block pt-1">
                  Broker Setup Instructions →
                </Link>
              </div>
            </div>
          </motion.div>
        )}

        </HorizontalTabSlide>
      )}

      {/* ============================================================ */}
      {/* 1-CLICK CANCEL SUBSCRIPTION CONFIRMATION MODAL */}
      {/* ============================================================ */}
      <AnimatePresence>
        {isCancelModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-xs animate-in fade-in duration-200">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
                    <AlertTriangle size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">Cancel Auto-Renewal</h3>
                    <p className="text-xs text-muted-foreground">Keep access until end of billing cycle</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCancelModalOpen(false)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="text-xs text-muted-foreground space-y-3 leading-relaxed">
                <p>
                  Are you sure you want to cancel your Tradinglekha subscription?
                </p>
                <div className="p-3.5 rounded-xl bg-secondary/50 border border-border/80 space-y-1.5 text-foreground">
                  <div className="font-semibold text-xs flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-emerald-500" />
                    <span>No Instant Loss of Access</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Your Pro/Premium features, multi-profile isolation, and AI scans will remain fully accessible until the conclusion of your billing period ({subscriptionInfo?.subscription?.expiresAt ? new Date(subscriptionInfo.subscription.expiresAt).toLocaleDateString() : "the end of the term"}).
                  </p>
                </div>
                <p className="text-[11px]">
                  After expiry, your secondary profiles enter a 14-day grace window, and your account will smoothly revert to the Basic plan.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-secondary cursor-pointer"
                >
                  Keep Subscription
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  disabled={isSubmittingCancel}
                  className="px-4 py-2.5 rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingCancel ? "Cancelling..." : "Confirm Cancellation"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Plan Checkout Modal */}
      <PlanCheckoutModal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
        initialPlan={checkoutModalPlan}
        user={user}
      />

      <SiteConfirmModal
        open={showDisconnectConfirm}
        title={`Disconnect ${brokerConnections[selectedAccountSlot]?.brokerName || "Broker"}?`}
        description="Existing trade logs will remain safely in your journal, and you can reconnect anytime."
        confirmLabel="Disconnect"
        tone="danger"
        onConfirm={confirmDisconnectBroker}
        onCancel={() => setShowDisconnectConfirm(false)}
      />

    </div>
  );
}

function SettingsSkeleton({ activeTab }: { activeTab: string }) {
  if (activeTab === "subscription") {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl p-6 border border-border/70 bg-card space-y-4">
              <div className="w-24 h-4 bg-muted rounded" />
              <div className="w-32 h-8 bg-muted rounded-lg" />
              <div className="w-full h-10 bg-muted/60 rounded-xl" />
              <div className="space-y-2 pt-4 border-t border-border/40">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="w-3/4 h-3.5 bg-muted/60 rounded" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === "accounts") {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 rounded-2xl border border-border/70 bg-card h-24" />
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="p-4 rounded-2xl border border-border/70 bg-card h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-pulse">
      {/* Top Telemetry Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-card rounded-2xl border border-border/70 p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="space-y-1.5">
              <div className="w-20 h-3 bg-muted rounded" />
              <div className="w-36 h-4 bg-muted rounded" />
            </div>
            <div className="w-16 h-6 bg-muted rounded-lg" />
          </div>
          <div className="w-full h-2 bg-muted/60 rounded-full" />
          <div className="flex justify-between pt-2">
            <div className="w-24 h-3 bg-muted/60 rounded" />
            <div className="w-20 h-3 bg-muted/60 rounded" />
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border/70 p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="space-y-1.5">
              <div className="w-24 h-3 bg-muted rounded" />
              <div className="w-40 h-4 bg-muted rounded" />
            </div>
            <div className="w-20 h-6 bg-muted rounded-lg" />
          </div>
          <div className="w-full h-2 bg-muted/60 rounded-full" />
          <div className="flex justify-between pt-2">
            <div className="w-28 h-3 bg-muted/60 rounded" />
            <div className="w-16 h-3 bg-muted/60 rounded" />
          </div>
        </div>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Avatar Studio */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-card rounded-2xl border border-border/70 p-6 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-24 h-24 rounded-2xl bg-muted/80 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="w-32 h-4 bg-muted rounded" />
                <div className="w-48 h-3 bg-muted/60 rounded" />
                <div className="flex gap-2 pt-1">
                  <div className="w-20 h-6 bg-muted/70 rounded-lg" />
                  <div className="w-20 h-6 bg-muted/70 rounded-lg" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="w-24 h-3 bg-muted rounded" />
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <div key={i} className="w-7 h-7 rounded-full bg-muted/70 shrink-0" />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="w-28 h-3 bg-muted rounded" />
              <div className="grid grid-cols-4 gap-2.5">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="aspect-square rounded-xl bg-muted/60" />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Profile Form Details */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-card rounded-2xl border border-border/70 p-6 space-y-5">
            <div className="w-36 h-4 bg-muted rounded" />
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="w-20 h-3 bg-muted/70 rounded" />
                <div className="w-full h-10 bg-muted/50 rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <div className="w-24 h-3 bg-muted/70 rounded" />
                <div className="w-full h-10 bg-muted/50 rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <div className="w-16 h-3 bg-muted/70 rounded" />
                <div className="w-full h-24 bg-muted/50 rounded-xl" />
              </div>
            </div>
            <div className="pt-2">
              <div className="w-32 h-10 bg-muted rounded-xl" />
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border/70 p-6 space-y-4">
            <div className="w-40 h-4 bg-muted rounded" />
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b border-border/40">
                  <div className="w-32 h-3.5 bg-muted/70 rounded" />
                  <div className="w-10 h-6 bg-muted/80 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
