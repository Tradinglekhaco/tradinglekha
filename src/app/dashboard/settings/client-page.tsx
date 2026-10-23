'use client';

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";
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
  Sparkles
} from "lucide-react";
import { PlanBadge, PlanAvatarRing, MembershipCard } from "@/components/plan-identifier";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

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

export function SettingsClientPage({ user }: { user: any }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || "");
  const [bio, setBio] = useState(user?.bio || "");
  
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
  const [activeTab, setActiveTab] = useState('profile');
  const [isSaved, setIsSaved] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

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

  // Live telemetry metrics
  const [aiQuota, setAiQuota] = useState<{ used: number; totalLimit: number; remaining: number; resetDate: string } | null>(null);
  const [retentionStatus, setRetentionStatus] = useState<{ isGracePeriod: boolean; graceDaysRemaining: number; retentionWindowText: string } | null>(null);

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

  const handleRefresh = () => {
    setIsRefreshing(true);
    router.refresh();
    setTimeout(() => setIsRefreshing(false), 800);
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
          phoneNumber, 
          bio, 
          avatarUrl,
          leaderboardPrivacy: safeDbPrivacy
        })
      });
      if (res.ok) {
        setIsSaved(true);
        toast.success("Profile and avatar updated successfully!");
        // Dispatch live event to update top header avatar instantaneously
        window.dispatchEvent(new CustomEvent("userProfileUpdated", { detail: { avatarUrl } }));
        router.refresh();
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
  const activeColorObj = AVATAR_BG_PALETTES.find(c => c.id === avatarBgColor) || AVATAR_BG_PALETTES[0];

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
      name: "Basic",
      subtitle: "Habit Builder",
      desc: "For traders establishing disciplined daily journaling in a single primary market.",
      price: 0,
      period: "forever",
      billingNote: "Free forever • No credit card required",
      badge: null,
      badgeColor: "",
      specs: [
        { label: "Profile", val: "1 Isolated" },
        { label: "AI Scans", val: "10 / mo" },
        { label: "Retention", val: "90 Days" },
      ],
      features: [
        "1 Primary Trading Profile (India, Forex, Crypto, Gold)",
        "Custom Profile Renaming & Broker Setup",
        "10 AI Vision Scans / month",
        "90-Day Trade History retention (sliding rolling window)",
        "Strict Single-Profile Isolation (No mixed metrics)",
        "Basic Discipline Board & Rule Tracker",
        "Leaderboard Access (Basic Rank)",
      ],
      ctaText: "Current Basic Plan",
      ctaHref: "/auth/signup",
      planKey: "basic",
    },
    {
      name: "Pro",
      subtitle: "Monthly Plan",
      desc: "Flexible monthly plan for traders seeking 2-year storage and dual isolated portfolios.",
      price: 199,
      period: "/mo",
      billingNote: "Billed monthly • Instant activation • Cancel anytime",
      badge: "Most Affordable",
      badgeColor: "bg-sky-600 text-white",
      specs: [
        { label: "Profiles", val: "2 Dual" },
        { label: "AI Scans", val: "150 / mo" },
        { label: "Exports", val: "Clean CSV" },
      ],
      features: [
        "2 Isolated Trading Profiles (Primary + Secondary)",
        "Independent Profile Currencies, Rules & Trade Logs",
        "150 AI Vision Scans / month",
        "2-Year Trade History retention + 14-day grace period",
        "Clean CSV Trade Logs Export",
        "Full Discipline Board (Unlimited rules & alerts)",
        "Full Leaderboard with Verified Trader Badges",
        "Multi-Currency Dashboard (INR & USD)",
      ],
      ctaText: "Get Pro Monthly",
      ctaHref: "/pricing/checkout?plan=pro",
      planKey: "pro",
    },
    {
      name: "Premium",
      subtitle: "Yearly Plan (Pro Yearly)",
      desc: "Get upgraded to Premium with Lifetime permanent data storage and Trade Replay engine.",
      price: 1499,
      period: "/yr",
      billingNote: "Billed ₹1,499 yearly (Just ₹125/mo) • Save 37%",
      badge: "Most Popular",
      badgeColor: "bg-emerald-500 text-white",
      specs: [
        { label: "Profiles", val: "3 Multi" },
        { label: "AI Scans", val: "1,000 / mo" },
        { label: "Engine", val: "Replay TV" },
      ],
      features: [
        "3 Trading Profiles (Primary + Secondary + Additional)",
        "1,000 AI Vision Scans / month",
        "Lifetime Trade History Retention (Permanent Archive, Never Pruned)",
        "CSV + PDF & CA Tax Reports Export",
        "Trade Replay & Bar-by-Bar Backtesting Engine",
        "Consolidated Cross-Profile Portfolio Dashboard",
        "Multi-Market Isolation + Cross-Profile Analytics",
        "Priority 24/7 Dedicated Support",
      ],
      ctaText: "Get Premium Yearly",
      ctaHref: "/pricing/checkout?plan=premium",
      planKey: "premium",
    },
  ];

  return (
    <div className={`w-full max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-24 transition-all ${isRefreshing ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Settings & Profile</h1>
            <PlanBadge plan={user?.tier} size="sm" />
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Configure your public trader identity, AI OCR extraction quotas, connected accounts, and permanent data retention.
          </p>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button 
            onClick={handleRefresh} 
            disabled={isRefreshing}
            className="p-2.5 rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 disabled:opacity-50 border border-border/80 cursor-pointer shadow-2xs"
            title="Refresh Data"
          >
            <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Main Tab Navigation with Magnetic Pill */}
      <div className="flex items-center gap-1.5 p-1 bg-secondary/70 rounded-2xl border border-border/80 overflow-x-auto no-scrollbar">
        {[
          { id: 'profile', label: 'Profile & Avatars', icon: <UserCheck size={14} /> },
          { id: 'subscription', label: 'Subscription & Retention', icon: <TrendingUp size={14} /> },
          { id: 'accounts', label: 'Connected Accounts', icon: <Layers size={14} /> },
          { id: 'notifications', label: 'Risk & Alerts', icon: <Bell size={14} /> },
          { id: 'support', label: 'Help & Knowledge Base', icon: <HelpCircle size={14} /> },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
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

      <AnimatePresence mode="wait">
        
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
            {/* Top Telemetry Row: AI Scans & Historical Retention (Fintech Style) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Telemetry Block 1: AI Vision Scans */}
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

              {/* Telemetry Block 2: Data Retention Window */}
              <div className="bg-card rounded-2xl border border-border/80 p-5 sm:p-6 shadow-xs relative overflow-hidden flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground block">
                      ARCHIVE POLICY
                    </span>
                    <h3 className="text-base font-bold text-foreground mt-0.5">Historical Data Retention</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Trade logs, journal entries & analytics lifecycle</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                    {user?.tier === "premium" ? "Lifetime Storage" : user?.isPro ? "2-Year Archive" : "90-Day Sliding"}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed my-2">
                  {user?.tier === "premium" ? (
                    <>Your Premium status unlocks <strong className="text-foreground">Permanent Lifetime Storage</strong>. Your journaled trades, setups, and notes remain perpetually archived with zero pruning.</>
                  ) : user?.isPro ? (
                    <>Your Pro status guarantees <strong className="text-foreground">2-Year Storage (730 days)</strong> with a 14-day grace window before sliding back to 90 days if inactive.</>
                  ) : (
                    <>Your Basic account keeps your newest <strong className="text-foreground">90 calendar days</strong>. Older days are automatically pruned on a rolling FIFO window.</>
                  )}
                </p>

                <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs mt-2">
                  <Link 
                    href="/dashboard/support#faq-section" 
                    className="text-muted-foreground hover:text-foreground underline decoration-muted-foreground/40 text-[11px]"
                  >
                    Pruning policy details
                  </Link>
                  <Link
                    href="/dashboard/journal"
                    className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 text-xs"
                  >
                    <FileSpreadsheet size={13} />
                    <span>Export CSV Backup</span>
                  </Link>
                </div>
              </div>

            </div>

            {/* 2-Column Responsive Workspace: Left Controls (8 cols) + Right Live Preview (4 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* LEFT COLUMN: Controls & Settings (lg:col-span-7 xl:col-span-8) */}
              <div className="lg:col-span-7 xl:col-span-8 space-y-7">
                
                {/* 1. Personal & Contact Details */}
                <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-border/60 pb-3">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                        <UserCheck size={16} className="text-primary" />
                        <span>1. Personal & Trader Information</span>
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">Your official name and bio shown on your verified trade reports.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                {/* 2. Choose Subtle Background Tone */}
                <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-border/60 pb-3">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                        <Palette size={16} className="text-primary" />
                        <span>2. Avatar Background Tone</span>
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Select a soft pastel tint or neutral obsidian dark to frame your avatar.
                      </p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-muted-foreground">
                      Selected: <strong className="text-foreground">{activeColorObj.label}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                    {AVATAR_BG_PALETTES.map((color) => {
                      const isSelected = avatarBgColor === color.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() => setAvatarBgColor(color.id)}
                          className={`group relative flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/40 font-bold"
                              : "border-border/70 hover:border-border hover:bg-secondary/40"
                          }`}
                        >
                          <span 
                            className="w-4 h-4 rounded-full border border-black/10 shrink-0 flex items-center justify-center shadow-2xs"
                            style={{ backgroundColor: color.hex === "transparent" ? "rgba(150,150,150,0.15)" : color.hex }}
                          >
                            {isSelected && <Check size={10} className="text-foreground stroke-[3]" />}
                          </span>
                          <span className="text-xs truncate">{color.label.split(" ")[0]}</span>
                        </button>
                      );
                    })}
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

                  {/* Clean Focused Persona Showcase Card */}
                  <div className="p-5 rounded-2xl border border-border/80 bg-secondary/30 flex flex-col sm:flex-row items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                      <div 
                        className="w-16 h-16 rounded-2xl overflow-hidden border border-border shadow-xs flex items-center justify-center shrink-0 transition-transform hover:scale-105"
                        style={{ backgroundColor: activeColorObj.hex }}
                      >
                        <img 
                          src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(avatarSeed)}&backgroundColor=${avatarBgColor}${activePersonaObj?.gender === "female" ? "&beardProbability=0" : ""}`}
                          alt={avatarSeed}
                          className="w-full h-full object-cover scale-105"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-foreground">
                            {activePersonaObj?.name || avatarSeed}
                          </h4>
                          <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-secondary border border-border text-muted-foreground">
                            {activePersonaObj?.gender ? activePersonaObj.gender : "Custom"}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {activePersonaObj?.style || "Custom trader persona seed"}
                        </p>
                        <span className="text-[10px] font-mono text-muted-foreground/80 block mt-1">
                          Active Seed: <code className="text-foreground font-semibold font-mono">{avatarSeed}</code>
                        </span>
                      </div>
                    </div>

                    {/* Navigation & Shuffle Controls */}
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => {
                          const list = genderFilter === "all" ? AVATAR_PERSONAS : AVATAR_PERSONAS.filter(p => p.gender === genderFilter);
                          const idx = list.findIndex(p => p.seed.toLowerCase() === avatarSeed.toLowerCase());
                          const prevIdx = idx <= 0 ? list.length - 1 : idx - 1;
                          setAvatarSeed(list[prevIdx].seed);
                        }}
                        className="p-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold cursor-pointer transition-all flex items-center justify-center shadow-2xs"
                        title="Previous Persona"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={handleShuffleAvatar}
                        className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-2 shadow-2xs active:scale-95"
                        title="Shuffle Persona"
                      >
                        <Shuffle size={14} />
                        <span>Shuffle Persona</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const list = genderFilter === "all" ? AVATAR_PERSONAS : AVATAR_PERSONAS.filter(p => p.gender === genderFilter);
                          const idx = list.findIndex(p => p.seed.toLowerCase() === avatarSeed.toLowerCase());
                          const nextIdx = idx < 0 || idx >= list.length - 1 ? 0 : idx + 1;
                          setAvatarSeed(list[nextIdx].seed);
                        }}
                        className="p-2.5 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-semibold cursor-pointer transition-all flex items-center justify-center shadow-2xs"
                        title="Next Persona"
                      >
                        <ChevronRight size={16} />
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

                {/* 4. Leaderboard & Profile Privacy Sharing */}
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

              </div>

              {/* RIGHT COLUMN: Sticky Live Preview & Quick Actions (lg:col-span-5 xl:col-span-4) */}
              <div className="lg:col-span-5 xl:col-span-4 sticky top-6 space-y-6">
                
                {/* Live Card Preview Box */}
                <div className="bg-card rounded-2xl border-2 border-border/90 shadow-md p-6 space-y-5 relative overflow-hidden bg-gradient-to-b from-card via-card to-secondary/30">
                  <div className="flex items-center justify-between border-b border-border/60 pb-3">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <ShieldCheck size={13} className="text-primary" />
                      <span>Public Trader Card</span>
                    </span>
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>Leaderboard Ready</span>
                    </span>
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
                          style={{ backgroundColor: activeColorObj.hex }}
                        >
                          <img 
                            src={`https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(avatarSeed)}&backgroundColor=${avatarBgColor}${activePersonaObj?.gender === "female" ? "&beardProbability=0" : ""}`}
                            alt={avatarSeed}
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
                      <p className="text-xs text-muted-foreground mt-0.5 font-mono">{user?.email}</p>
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
            {/* Active Membership Hero Banner */}
            <div className="bg-card rounded-2xl border border-border/80 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">Current Subscription</span>
                  <PlanBadge plan={user?.tier} size="sm" />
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
              </div>
              <div className="shrink-0 w-full md:w-auto">
                <Link 
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-2 w-full md:w-auto px-6 py-3 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-sm font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  <ShieldCheck size={16} />
                  <span>{user?.isPro ? 'Manage / Renew Plan' : 'Upgrade Membership'}</span>
                </Link>
              </div>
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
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
                      className={`rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden transition-all duration-200 cursor-pointer border ${
                        isSelected 
                          ? "bg-gradient-to-b from-sky-100 to-sky-50 dark:from-sky-950/40 dark:to-sky-900/20 border-2 border-sky-400 dark:border-sky-500/50 ring-2 ring-sky-500/25 shadow-xl shadow-sky-500/10 scale-[1.01]" 
                          : "border-border/80 bg-card hover:border-border"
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
                          <Link
                            href={plan.ctaHref}
                            className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 ${
                              plan.planKey === "premium" 
                                ? "bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold"
                                : "bg-primary hover:opacity-90 text-primary-foreground"
                            }`}
                          >
                            <span>{plan.ctaText}</span>
                            <ArrowRight size={13} />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Full Pricing & Feature Comparison Link */}
              <div className="p-4 sm:p-5 rounded-2xl border border-sky-500/30 bg-sky-500/5 dark:bg-sky-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 font-mono">Detailed Feature Matrix</span>
                    <span className="text-[10px] font-mono font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 px-2 py-0.5 rounded-full border border-sky-500/20">All Tiers Breakdown</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Compare every granular feature including CA Tax Reports, Bar-by-Bar Trade Replay, and multi-market isolation side-by-side on our main pricing page.
                  </p>
                </div>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shrink-0 transition-all shadow-sm active:scale-95"
                >
                  <span>Compare All Plans on Pricing Page</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            {/* Retention Matrix Table */}
            <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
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
            {/* Multi-Profile Portfolios */}
            <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <Layers size={16} className="text-primary" />
                    <span>Isolated Trading Profiles</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Keep your Indian Equity, Forex & Gold, and Crypto trades completely separated with zero metric bleed.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-secondary border border-border text-foreground">
                  {user?.tier === "premium" ? "3 Profiles Unlocked" : user?.isPro ? "2 Profiles Unlocked" : "1 Profile (Basic)"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div className="p-4 rounded-xl border-2 border-primary/40 bg-primary/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Primary Profile</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/20 text-primary font-bold">Active</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Indian Equity & FnO (INR)</p>
                  <span className="text-[11px] font-mono text-foreground font-semibold block pt-1">Broker: Zerodha Kite</span>
                </div>

                <div className={`p-4 rounded-xl border ${user?.isPro ? 'border-border bg-card' : 'border-border/60 bg-secondary/30 opacity-70'} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Secondary Profile</span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${user?.isPro ? 'bg-secondary text-muted-foreground' : 'bg-secondary text-muted-foreground'}`}>
                      {user?.isPro ? 'Available' : 'Pro Required'}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">Forex, Gold & Commodities (USD)</p>
                  <span className="text-[11px] font-mono text-muted-foreground block pt-1">
                    {user?.isPro ? 'Broker: MetaTrader 5' : 'Upgrade to Pro to unlock'}
                  </span>
                </div>

                <div className={`p-4 rounded-xl border ${user?.tier === 'premium' ? 'border-border bg-card' : 'border-border/60 bg-secondary/30 opacity-70'} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Additional Profile</span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${user?.tier === 'premium' ? 'bg-secondary text-muted-foreground' : 'bg-secondary text-muted-foreground'}`}>
                      {user?.tier === 'premium' ? 'Available' : 'Premium Only'}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">Crypto & Experimental Strategies</p>
                  <span className="text-[11px] font-mono text-muted-foreground block pt-1">
                    {user?.tier === 'premium' ? 'Broker: Delta / Binance' : 'Upgrade to Premium'}
                  </span>
                </div>
              </div>
            </div>

            {/* Broker Integrations */}
            <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <Key size={16} className="text-primary" />
                    <span>Broker Sync & API Webhooks</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Automate trade ingestion directly from broker fills.</p>
                </div>
                <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                  Coming Soon
                </span>
              </div>

              {/* Blurred Preview Container with Institutional Overlay */}
              <div className="relative rounded-xl overflow-hidden mt-2">
                {/* Visual Broker List Underneath (Blurred) */}
                <div className="space-y-3 filter blur-[3px] opacity-40 pointer-events-none select-none">
                  {[
                    { name: "Zerodha Kite Connect", status: "Connected", category: "Indian Stocks & FnO", autoSync: true },
                    { name: "Groww Trade Terminal", status: "Available", category: "Equities & F&O", autoSync: true },
                    { name: "Angel One SmartAPI", status: "Available", category: "Multi-Asset", autoSync: false },
                    { name: "MetaTrader 5 EA Webhook", status: "Configured", category: "Forex & Gold", autoSync: true },
                    { name: "Delta Exchange Crypto", status: "Available", category: "Crypto Derivatives", autoSync: false },
                  ].map((broker) => (
                    <div key={broker.name} className="p-4 rounded-xl border border-border/70 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-secondary border border-border flex items-center justify-center font-bold text-xs text-foreground font-mono">
                          {broker.name[0]}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-foreground block">{broker.name}</span>
                          <span className="text-[11px] text-muted-foreground">{broker.category}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border">
                          {broker.status}
                        </span>
                        <div className="px-3 py-1 text-xs font-semibold rounded-lg bg-secondary text-muted-foreground border border-border">
                          Configure
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Webhook Endpoint Box Placeholder */}
                  <div className="p-4 rounded-xl border border-border/70 bg-secondary/30 space-y-2 mt-4">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Key size={13} className="text-primary" />
                      Your Dedicated MT5 / TradingView Webhook URL
                    </span>
                    <div className="flex items-center gap-2">
                      <code className="text-[11px] font-mono bg-card px-3 py-2 rounded-lg border border-border text-foreground flex-1 truncate">
                        https://api.tradinglekha.com/v1/webhook/ingest?token=tl_live_99817x
                      </code>
                    </div>
                  </div>
                </div>

                {/* Centered Modern Coming Soon Overlay Card */}
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-background/50 backdrop-blur-[1.5px] z-10">
                  <div className="w-12 h-12 rounded-2xl bg-card border border-border shadow-md flex items-center justify-center mb-3">
                    <Lock className="w-5 h-5 text-primary" />
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary bg-primary/10 border border-primary/20 px-3 py-1 rounded-full mb-2">
                    Direct Broker Sync · Coming Soon
                  </span>
                  <h4 className="text-sm sm:text-base font-bold text-foreground max-w-sm">
                    Automated Read-Only Broker Synchronization
                  </h4>
                  <p className="text-xs text-muted-foreground max-w-md mt-1.5 leading-relaxed">
                    Official API bridges for Zerodha Kite, Groww, Angel One, and MetaTrader 5 are currently undergoing institutional security verification and compliance auditing. They will activate automatically upon launch.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: NOTIFICATIONS & RISK GUARDRAILS */}
        {/* ============================================================ */}
        {activeTab === 'notifications' && (
          <motion.div
            key="notifications"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Risk Guardrails & Circuit Breakers */}
            <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <AlertTriangle size={16} className="text-amber-500" />
                    <span>Discipline Guardrails & Risk Circuit Breakers</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Receive instant terminal alerts when your psychological rules are in jeopardy.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: "drawdownAlert",
                    title: "Daily Max Drawdown Warning",
                    desc: "Notify when your intraday loss reaches 80% of your max daily risk limit.",
                    val: notificationSettings.drawdownAlert,
                  },
                  {
                    key: "overtradingAlert",
                    title: "Overtrading Speed Trap",
                    desc: "Alert when more than 4 positions are executed within a 30-minute window.",
                    val: notificationSettings.overtradingAlert,
                  },
                  {
                    key: "revengeAlert",
                    title: "Revenge Trade Detection",
                    desc: "Flash circuit breaker warning when opening a new order within 2 minutes of a stopped-out trade.",
                    val: notificationSettings.revengeAlert,
                  },
                  {
                    key: "journalReminder",
                    title: "Market Close Journal Reminder",
                    desc: "Prompt a reminder at 3:45 PM IST to log emotions and tag rule compliance.",
                    val: notificationSettings.journalReminder,
                  },
                ].map((item) => (
                  <div key={item.key} className="p-4 rounded-xl border border-border/70 bg-card flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-foreground block">{item.title}</span>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.val}
                      onClick={() => {
                        const nextVal = !(notificationSettings as any)[item.key];
                        setNotificationSettings(prev => {
                          const updated = { ...prev, [item.key]: nextVal };
                          if (typeof window !== "undefined") {
                            localStorage.setItem("tradinglekha_risk_alerts", JSON.stringify(updated));
                          }
                          return updated;
                        });
                        toast.success(`${item.title} ${nextVal ? "enabled" : "disabled"}.`);
                      }}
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

            {/* Notification Delivery Channels */}
            <div className="bg-card rounded-2xl border border-border/80 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <Bell size={16} className="text-primary" />
                    <span>Delivery Channels</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Choose where you want to receive alerts and daily summaries.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { key: "inAppToast", title: "In-App Audio Chimes", desc: "Terminal popups while trading", val: notificationSettings.inAppToast, isComingSoon: false },
                  { key: "emailDigest", title: "Daily EOD Email", desc: "Automated end-of-day digest to registered email", val: false, isComingSoon: true },
                  { key: "webhookAlerts", title: "Telegram Dispatch", desc: "Real-time circuit breaker bot notifications", val: false, isComingSoon: true },
                ].map((ch) => (
                  <div key={ch.key} className="p-4 rounded-xl border border-border/70 bg-card flex flex-col justify-between gap-3 relative">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground block">{ch.title}</span>
                        {ch.isComingSoon && (
                          <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                            Coming Soon
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-muted-foreground block mt-1 leading-snug">{ch.desc}</span>
                    </div>

                    {ch.isComingSoon ? (
                      <div className="flex items-center gap-2 pt-1 text-[11px] text-muted-foreground font-mono">
                        <span className="w-2 h-2 rounded-full bg-amber-500/60 animate-pulse" />
                        <span>Under integration</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={ch.val}
                        onClick={() => {
                          const nextVal = !notificationSettings.inAppToast;
                          setNotificationSettings(prev => {
                            const updated = { ...prev, inAppToast: nextVal };
                            if (typeof window !== "undefined") {
                              localStorage.setItem("tradinglekha_risk_alerts", JSON.stringify(updated));
                            }
                            return updated;
                          });
                          toast.success(`${ch.title} ${nextVal ? "enabled" : "disabled"}.`);
                        }}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none self-start ${
                          ch.val ? "bg-primary" : "bg-secondary border-border"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                            ch.val ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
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

      </AnimatePresence>

    </div>
  );
}
