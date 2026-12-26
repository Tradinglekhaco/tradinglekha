'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { motion, AnimatePresence, PanInfo, useDragControls } from 'framer-motion';
import { LazyViewportSection } from '@/components/ui/lazy-viewport-section';
import {
  Search,
  X,
  ExternalLink,
  Plus,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Camera,
  Calendar,
  TrendingUp,
  TrendingDown,
  Upload,
  Image as ImageIcon,
  BookOpen,
  Trash2,
  Folder,
  Filter,
  Lock,
  Layers,
  Crown,
  Tag,
  Pencil
} from 'lucide-react';
import { getTradeScreenshots } from '@/lib/screenshots/trade-screenshots';
import dynamic from 'next/dynamic';
const LogTradeModal = dynamic(
  () => import('@/components/log-trade-modal').then((m) => m.LogTradeModal),
  { ssr: false }
);
import { MobileCarousel, MobileDropdown } from '@/components/mobile/mobile-selectors';
import { SiteConfirmModal } from '@/components/ui/site-confirm-modal';
import { dedupedFetch, reconcileTrades, getTradesFromMemory, setTradesInMemory, getStoredTrades, getCacheUserId } from '@/lib/client-cache';
import { filterTradesByAccount, getAccountName, getUserProfiles, isAccountReadOnlyForTier } from '@/lib/trade-accounts';
import { toast } from 'sonner';

export interface ScreenshotFolder {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export const FOLDER_COLORS: Array<{ id: string; label: string; dot: string; icon: string; border: string; bg: string }> = [
  { id: "amber", label: "Amber", dot: "bg-amber-500", icon: "text-amber-500", border: "border-amber-500/40", bg: "bg-amber-500/10" },
  { id: "blue", label: "Blue", dot: "bg-blue-500", icon: "text-blue-500", border: "border-blue-500/40", bg: "bg-blue-500/10" },
  { id: "rose", label: "Red", dot: "bg-rose-500", icon: "text-rose-500", border: "border-rose-500/40", bg: "bg-rose-500/10" },
  { id: "purple", label: "Purple", dot: "bg-purple-500", icon: "text-purple-500", border: "border-purple-500/40", bg: "bg-purple-500/10" },
  { id: "emerald", label: "Green", dot: "bg-emerald-500", icon: "text-emerald-500", border: "border-emerald-500/40", bg: "bg-emerald-500/10" },
  { id: "cyan", label: "Cyan", dot: "bg-cyan-500", icon: "text-cyan-500", border: "border-cyan-500/40", bg: "bg-cyan-500/10" },
  { id: "slate", label: "Slate", dot: "bg-slate-500", icon: "text-slate-500", border: "border-slate-500/40", bg: "bg-slate-500/10" },
];

export interface StudyScreenshot {
  id: string;
  itemType: "study";
  title: string;
  category: "study" | "setup" | "backtest" | "general";
  folderId?: string;
  notes?: string;
  tags?: string[];
  screenshotUrl: string;
  date: string;
  openedAt?: string;
  createdAt: number;
}

function getLocalStudyScreenshots(accountId: string = "profile_1"): StudyScreenshot[] {
  if (typeof window === "undefined") return [];
  try {
    const uid = getCacheUserId() || "anon";
    const raw = localStorage.getItem(`tradinglekha_study_screenshots_${uid}_${accountId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveLocalStudyScreenshots(list: StudyScreenshot[], accountId: string = "profile_1") {
  if (typeof window === "undefined") return;
  try {
    const uid = getCacheUserId() || "anon";
    localStorage.setItem(`tradinglekha_study_screenshots_${uid}_${accountId}`, JSON.stringify(list));
  } catch {}
}

async function syncStudyScreenshotsToDb(accountId: string, screenshots: StudyScreenshot[]): Promise<boolean> {
  if (typeof window === "undefined") return false;
  window.dispatchEvent(new CustomEvent("studyScreenshotsUpdated", { detail: { accountId } }));
  try {
    const res = await fetch("/api/study-screenshots", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, screenshots }),
    });
    return res.ok;
  } catch (err) {
    console.warn("Screenshot sync failed:", err);
    return false;
  }
}

async function syncStudyFoldersToDb(accountId: string, folders: ScreenshotFolder[]): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined") return { ok: false };
  try {
    const res = await fetch("/api/study-screenshots", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, folders }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      return { ok: false, error: data?.error || "Failed to save folders" };
    }
    return { ok: true };
  } catch (err) {
    console.warn("Folder sync failed:", err);
    return { ok: false, error: "Network error saving folders" };
  }
}

// Real-world trade examples with TradingView terminal captures


// Helper to normalize and extract trades with screenshots
function mapScreenshots(rawList: any[]) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter((t: any) => getTradeScreenshots(t).length > 0)
    .map((t: any) => {
      const shots = getTradeScreenshots(t);
      return {
        ...t,
        id: t.id,
        symbol: t.symbol,
        side: t.side,
        assetClass: t.assetClass || "Equity",
        currency: t.currency || (t.symbol?.endsWith(".NS") ? "INR" : "USD"),
        entryPrice: Number(t.entryPrice) || 0,
        exitPrice: Number(t.exitPrice) || 0,
        size: Number(t.size) || 1,
        realizedPnl: Number(t.realizedPnl ?? t.pnl ?? 0),
        fees: Number(t.fees) || 0,
        stopLoss: Number(t.stopLoss) || 0,
        target: Number(t.target) || 0,
        riskReward: Number(t.riskReward) || 0,
        openedAt: t.openedAt || t.entryTime || new Date().toISOString(),
        closedAt: t.closedAt || t.exitTime,
        holdMinutes: t.holdMinutes || 45,
        timeframe: t.timeframe || "5m",
        setup: (typeof t.setup === "object" && t.setup !== null ? t.setup.name : t.setup) || t.setupLegacy || "Discretionary Setup",
        emotion: t.emotion || "Focused",
        followedPlan: t.followedPlan ?? true,
        entryReason: t.entryReason || "Execution recorded from chart screenshot.",
        exitReason: t.exitReason || "Trade closed per strategy rules.",
        lessonLearned: t.lessonLearned || "Maintain disciplined risk on every setup.",
        screenshotUrl: shots[0],
        screenshotUrls: shots,
      };
    });
}

const ScreenshotCard = React.memo(function ScreenshotCard({
  t,
  index,
  pnlFormatted,
  dateFormatted,
  onSelect,
  onEditStudy,
}: {
  t: any;
  index: number;
  pnlFormatted: string;
  dateFormatted: string;
  onSelect: (index: number) => void;
  onEditStudy?: (study: any) => void;
}) {
  const isStudy = t.itemType === "study";
  const isWin = Number(t.realizedPnl ?? 0) >= 0;

  if (isStudy) {
    return (
      <div
        onClick={() => onSelect(index)}
        className="group bg-card border border-border rounded-xl overflow-hidden hover:border-border/80 transition-all cursor-pointer flex flex-col shadow-xs"
      >
        {/* Top Strip */}
        <div className="px-2.5 py-2 flex items-center justify-between border-b border-border/40 gap-1.5 min-w-0">
          <span className="text-[11px] font-bold text-foreground truncate min-w-0 flex-1 whitespace-nowrap">
            {t.title}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {onEditStudy && (
              <button
                type="button"
                title="Edit Study"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditStudy(t);
                }}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
              >
                <Pencil size={11} />
              </button>
            )}
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full text-primary bg-primary/10 border border-primary/20 shrink-0 capitalize whitespace-nowrap">
              {t.category || "Study"}
            </span>
          </div>
        </div>

        {/* Screenshot Frame */}
        <div className="relative aspect-video w-full bg-muted overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={t.screenshotUrl}
            alt={t.title}
            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-foreground/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-card/95 text-foreground shadow-sm border border-border">
              Inspect Study
            </span>
          </div>
        </div>

        {/* Bottom Meta */}
        <div className="px-2.5 py-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground border-t border-border/40 min-w-0">
          <span className="truncate min-w-0 flex-1 whitespace-nowrap">
            {t.notes || "Personal research screenshot"}
          </span>
          <span className="font-mono text-[10px] shrink-0 whitespace-nowrap">{dateFormatted}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => onSelect(index)}
      className="group bg-card border border-border rounded-xl overflow-hidden hover:border-border/80 transition-all cursor-pointer flex flex-col shadow-xs"
    >
      {/* Clean Top Strip */}
      <div className="px-2.5 py-2 flex items-center justify-between gap-1.5 border-b border-border/40 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <span className="text-[11px] font-bold text-foreground font-mono truncate whitespace-nowrap">
            {t.symbol}
          </span>
          <span
            className={`text-[9px] font-bold px-1 py-0.5 rounded shrink-0 whitespace-nowrap ${
              t.side === "LONG"
                ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                : "text-rose-600 dark:text-rose-400 bg-rose-500/10"
            }`}
          >
            {t.side}
          </span>
        </div>

        <span
          className={`text-[11px] font-bold font-mono whitespace-nowrap shrink-0 ${
            isWin
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {pnlFormatted}
        </span>
      </div>

      {/* Screenshot Frame */}
      <div className="relative aspect-video w-full bg-muted overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={t.screenshotUrl}
          alt={`${t.symbol} trade chart`}
          className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
          loading="lazy"
        />
        {Array.isArray(t.screenshotUrls) && t.screenshotUrls.length > 1 && (
          <div className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-950/80 backdrop-blur-xs text-white text-[10px] font-bold border border-white/15 shadow-sm">
            <Layers size={10} className="text-emerald-400" />
            <span>{t.screenshotUrls.length} Charts</span>
          </div>
        )}
        <div className="absolute inset-0 bg-foreground/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-card/95 text-foreground shadow-sm border border-border">
            {Array.isArray(t.screenshotUrls) && t.screenshotUrls.length > 1
              ? `Inspect ${t.screenshotUrls.length} Charts`
              : "Inspect Chart"}
          </span>
        </div>
      </div>

      {/* Clean Bottom Meta */}
      <div className="px-2.5 py-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground border-t border-border/40 min-w-0">
        <span className="font-medium text-foreground truncate min-w-0 flex-1 whitespace-nowrap">
          {(typeof t.setup === "object" && t.setup !== null ? t.setup.name : t.setup) || "Discretionary"}
        </span>
        <div className="flex items-center gap-1 font-mono text-[10px] shrink-0 whitespace-nowrap">
          <span>{dateFormatted}</span>
          {t.timeframe && <span>• {t.timeframe}</span>}
        </div>
      </div>
    </div>
  );
});

export default function ScreenshotsPage() {
  const tradeUploadBtnRef = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [trades, setTrades] = useState<any[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeShotIndex, setActiveShotIndex] = useState<number>(0);

  useEffect(() => {
    setActiveShotIndex(0);
  }, [selectedIndex]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [quickDateRange, setQuickDateRange] = useState<"all" | "today" | "yesterday" | "week" | "month">("all");
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [activeOutcome, setActiveOutcome] = useState<"ALL" | "WIN" | "LOSS" | "LONG" | "SHORT">("ALL");
  const [displayCurrency, setDisplayCurrency] = useState<"NATIVE" | "INR" | "USD">("NATIVE");
  const [zoomLevel, setZoomLevel] = useState(1);
  const [activeAccountId, setActiveAccountId] = useState<string>("profile_1");

  // Study Screenshots Category & Upload State
  const [activeTab, setActiveTab] = useState<"ALL" | "TRADES" | "STUDY">("ALL");
  const [studyScreenshots, setStudyScreenshots] = useState<StudyScreenshot[]>([]);
  const [lockedScreenshotsCount, setLockedScreenshotsCount] = useState<number>(0);
  const [retentionDays, setRetentionDays] = useState<number>(90);
  const [isStudyModalOpen, setIsStudyModalOpen] = useState(false);
  const [studyTitle, setStudyTitle] = useState("");
  const [studyCategory, setStudyCategory] = useState<"study" | "setup" | "backtest" | "general">("study");
  const [studyFolderId, setStudyFolderId] = useState<string>("");
  const [studyNotes, setStudyNotes] = useState("");
  const [studyTags, setStudyTags] = useState<string[]>([]);
  const [studyTagInput, setStudyTagInput] = useState("");
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>("ALL");
  const [folders, setFolders] = useState<ScreenshotFolder[]>([]);
  const [folderLimit, setFolderLimit] = useState<number>(1);
  const [lockedFoldersCount, setLockedFoldersCount] = useState<number>(0);
  const [selectedFolderId, setSelectedFolderId] = useState<string>("ALL");
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [folderNameInput, setFolderNameInput] = useState("");
  const [folderColorInput, setFolderColorInput] = useState("amber");
  const [studyImageUrl, setStudyImageUrl] = useState("");
  const [studyDate, setStudyDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [isSavingStudy, setIsSavingStudy] = useState(false);
  const [editingStudyId, setEditingStudyId] = useState<string | null>(null);

  const openAddStudyModal = () => {
    setEditingStudyId(null);
    setStudyTitle("");
    setStudyCategory("study");
    setStudyFolderId("");
    setStudyNotes("");
    setStudyTags([]);
    setStudyTagInput("");
    setStudyImageUrl("");
    setStudyDate(new Date().toISOString().split("T")[0]);
    setIsStudyModalOpen(true);
  };

  const openEditStudyModal = useCallback((study: any) => {
    setEditingStudyId(study.id);
    setStudyTitle(study.title || "");
    setStudyCategory((study.category as "study" | "setup" | "backtest" | "general") || "study");
    setStudyFolderId(study.folderId || "");
    setStudyNotes(study.notes || "");
    setStudyTags(Array.isArray(study.tags) ? study.tags : []);
    setStudyTagInput("");
    setStudyImageUrl(study.screenshotUrl || "");
    setStudyDate(study.date || (study.openedAt ? String(study.openedAt).split("T")[0] : new Date().toISOString().split("T")[0]));
    setIsStudyModalOpen(true);
  }, []);
  const [userTier, setUserTier] = useState<"basic" | "pro" | "premium">("basic");

  useEffect(() => {
    try {
      const cached = localStorage.getItem("tradinglekha_tier")?.toLowerCase();
      if (cached === "premium" || cached === "pro" || cached === "basic") {
        setUserTier(cached);
      }
    } catch {}
    fetch("/api/user/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const t = String(data?.user?.tier || data?.tier || "").toLowerCase();
        if (t === "premium" || t === "pro" || t === "basic") setUserTier(t);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setStudyScreenshots(getLocalStudyScreenshots(activeAccountId));
  }, [activeAccountId]);

  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const currentMonthStudyCount = studyScreenshots.filter((s) => (s.date || "").startsWith(currentMonthKey)).length;
  const currentMonthTradeCount = trades.filter((t) =>
    String(t.openedAt || t.entryTime || "").startsWith(currentMonthKey)
  ).length;
  const isMonthlyScreenshotLimitReached =
    userTier === "premium"
      ? currentMonthStudyCount >= 100
      : userTier === "pro"
      ? currentMonthStudyCount >= 50
      : currentMonthStudyCount + currentMonthTradeCount >= 10;

  const handleSaveStudyScreenshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studyTitle.trim()) {
      toast.error("Please enter a study title");
      return;
    }
    if (!studyImageUrl.trim()) {
      toast.error("Please provide an image URL or upload a file");
      return;
    }

    const targetMonth = (studyDate || new Date().toISOString().split("T")[0]).slice(0, 7);
    const monthlyStudyCount = studyScreenshots.filter((s) => (s.date || "").startsWith(targetMonth)).length;
    const monthlyTradeCount = trades.filter((t) =>
      String(t.openedAt || t.entryTime || "").startsWith(targetMonth)
    ).length;

    const isOverQuota =
      !editingStudyId &&
      (userTier === "premium"
        ? monthlyStudyCount >= 100
        : userTier === "pro"
        ? monthlyStudyCount >= 50
        : monthlyStudyCount + monthlyTradeCount >= 10);

    if (isOverQuota) {
      toast.error(
        userTier === "premium"
          ? "Premium plan allows up to 100 study screenshots per month (in addition to 1 per trade)."
          : userTier === "pro"
          ? "Pro plan allows up to 50 study screenshots per month (in addition to 1 per trade)."
          : "Essential plan allows up to 10 screenshots per month (trades & study). Upgrade to Pro for 1/trade + 50 study/month."
      );
      return;
    }

    const activeTier = typeof window !== "undefined" ? localStorage.getItem("tradinglekha_tier") : "basic";
    if (isAccountReadOnlyForTier(activeAccountId, activeTier)) {
      toast.error("This account is Read-Only on your current plan. Upgrade to upload screenshots.");
      return;
    }

    setIsSavingStudy(true);
    try {
      let resolvedImageUrl = studyImageUrl.trim();
      if (resolvedImageUrl.startsWith("data:")) {
        try {
          const uploadRes = await fetch("/api/uploads/screenshot", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageBase64: resolvedImageUrl }),
          });
          if (uploadRes.ok) {
            const uploadData = await uploadRes.json();
            if (uploadData?.url) {
              resolvedImageUrl = uploadData.url;
            }
          }
        } catch (uploadErr) {
          console.warn("Cloudinary upload failed, falling back to data URI:", uploadErr);
        }
      }

      const pendingTags = studyTagInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const finalTags = Array.from(new Set([...studyTags, ...pendingTags]));
      const wasEditing = Boolean(editingStudyId);

      const updated = wasEditing
        ? studyScreenshots.map((s) =>
            s.id === editingStudyId
              ? {
                  ...s,
                  title: studyTitle.trim(),
                  category: studyCategory,
                  folderId: studyFolderId || undefined,
                  notes: studyNotes.trim(),
                  tags: finalTags,
                  screenshotUrl: resolvedImageUrl,
                  date: studyDate,
                  openedAt: studyDate,
                }
              : s
          )
        : [
            {
              id: `study_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
              itemType: "study" as const,
              title: studyTitle.trim(),
              category: studyCategory,
              ...(studyFolderId ? { folderId: studyFolderId } : {}),
              notes: studyNotes.trim(),
              tags: finalTags,
              screenshotUrl: resolvedImageUrl,
              date: studyDate,
              openedAt: studyDate,
              createdAt: Date.now(),
            },
            ...studyScreenshots,
          ];

      // Cache-first optimistic update for 0ms UI, followed immediately by DB persistence
      saveLocalStudyScreenshots(updated, activeAccountId);
      setStudyScreenshots(updated);
      setIsStudyModalOpen(false);
      setEditingStudyId(null);
      setStudyTitle("");
      setStudyNotes("");
      setStudyTags([]);
      setStudyTagInput("");
      setStudyFolderId("");
      setStudyImageUrl("");
      if (!wasEditing) setActiveTab("ALL");

      const savedToDb = await syncStudyScreenshotsToDb(activeAccountId, updated);
      if (savedToDb) {
        toast.success(wasEditing ? "Study screenshot updated!" : "Screenshot & notes saved!");
      } else {
        toast.error("Failed to sync screenshot to database. Please try again.");
      }
    } finally {
      setIsSavingStudy(false);
    }
  };

  const [pendingDeleteStudyId, setPendingDeleteStudyId] = useState<string | null>(null);

  const handleDeleteStudyScreenshot = (id: string) => {
    setPendingDeleteStudyId(id);
  };

  const confirmDeleteStudyScreenshot = async () => {
    if (!pendingDeleteStudyId) return;
    const tier = typeof window !== "undefined" ? localStorage.getItem("tradinglekha_tier") : "basic";
    if (isAccountReadOnlyForTier(activeAccountId, tier)) {
      toast.error("This account is Read-Only on your current plan. Upgrade to delete screenshots.");
      setPendingDeleteStudyId(null);
      return;
    }
    const updated = studyScreenshots.filter((s) => s.id !== pendingDeleteStudyId);
    saveLocalStudyScreenshots(updated, activeAccountId);
    setStudyScreenshots(updated);
    setSelectedIndex(null);
    setPendingDeleteStudyId(null);

    const deletedInDb = await syncStudyScreenshotsToDb(activeAccountId, updated);
    if (deletedInDb) {
      toast.info("Study screenshot deleted");
    } else {
      toast.error("Failed to delete screenshot from database. Please try again.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error("File size exceeds 15MB limit");
      return;
    }
    try {
      const { compressImageForVision } = await import("@/lib/ai-extraction-engine");
      const compressed = await compressImageForVision(file, 1400, 0.82);
      setStudyImageUrl(compressed);
      toast.success("Image ready to save");
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setStudyImageUrl(reader.result);
          toast.success("Image loaded successfully");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const allowedProfiles = getUserProfiles();
      const allowedIds = new Set(allowedProfiles.map((p) => p.id));
      const stored = localStorage.getItem("tradinglekha_active_account");
      if (stored && allowedIds.has(stored)) {
        setActiveAccountId(stored);
      } else {
        setActiveAccountId("profile_1");
      }
    }
    const onAccountChanged = (e: any) => {
      const allowedProfiles = getUserProfiles();
      const allowedIds = new Set(allowedProfiles.map((p) => p.id));
      const candidate = e?.detail?.id || localStorage.getItem("tradinglekha_active_account") || "profile_1";
      const validated = allowedIds.has(candidate) ? candidate : "profile_1";
      setActiveAccountId(validated);
      setSelectedIndex(null);
    };
    window.addEventListener("accountChanged", onAccountChanged);
    window.addEventListener("accountProfilesUpdated", onAccountChanged);
    return () => {
      window.removeEventListener("accountChanged", onAccountChanged);
      window.removeEventListener("accountProfilesUpdated", onAccountChanged);
    };
  }, []);

  // Sync Study Screenshots from cache (0ms) + DB for cross-device consistency
  useEffect(() => {
    const localStudy = getLocalStudyScreenshots(activeAccountId);
    setStudyScreenshots(localStudy);

    let cancelled = false;
    const fetchStudyFromDb = () => {
      fetch(`/api/study-screenshots?accountId=${encodeURIComponent(activeAccountId)}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (cancelled || !data || !Array.isArray(data.screenshots)) return;
          const locked = Number(data.lockedCount || 0);
          setLockedScreenshotsCount(locked);
          if (typeof data.retentionDays === "number") setRetentionDays(data.retentionDays);
          if (Array.isArray(data.folders)) setFolders(data.folders);
          if (typeof data.folderLimit === "number") setFolderLimit(data.folderLimit);
          if (typeof data.lockedFoldersCount === "number") setLockedFoldersCount(data.lockedFoldersCount);

          const tier = typeof window !== "undefined" ? localStorage.getItem("tradinglekha_tier") : "basic";
          const isReadOnly = isAccountReadOnlyForTier(activeAccountId, tier);

          if (data.screenshots.length > 0 || locked > 0 || isReadOnly) {
            saveLocalStudyScreenshots(data.screenshots, activeAccountId);
            setStudyScreenshots(data.screenshots);
          } else if (localStudy.length > 0) {
            syncStudyScreenshotsToDb(activeAccountId, localStudy);
          }
        })
        .catch(() => {});
    };

    fetchStudyFromDb();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") fetchStudyFromDb();
    };
    window.addEventListener("focus", fetchStudyFromDb);
    window.addEventListener("remoteScreenshotsChanged", fetchStudyFromDb);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", fetchStudyFromDb);
      window.removeEventListener("remoteScreenshotsChanged", fetchStudyFromDb);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [activeAccountId]);

  // Load user trades from API & keep updated with smart delta reconciliation
  useEffect(() => {
    let initialTrades: any[] = [];
    try {
      const mem = getTradesFromMemory();
      if (mem && mem.length > 0) {
        initialTrades = mem;
      } else {
        const cached = getStoredTrades();
        if (cached && cached.length > 0) {
          initialTrades = cached;
          setTradesInMemory(cached);
        }
      }
    } catch {}

    if (initialTrades.length > 0) {
      const userScreenshots = mapScreenshots(initialTrades);
      if (userScreenshots.length > 0) {
        setTrades(userScreenshots);
        setLoading(false);
      }
    }

    async function loadTrades(force = false, showBriefSkeleton = false) {
      let refreshTimer: ReturnType<typeof setTimeout> | null = null;
      if (showBriefSkeleton) {
        setIsRefreshing(true);
        refreshTimer = setTimeout(() => setIsRefreshing(false), 1000);
      }
      try {
        const data = await dedupedFetch<any>("/api/trades", { tags: ["trades"], forceRefresh: force });
        const apiTrades = Array.isArray(data) ? data : data?.trades || [];
        const incoming = mapScreenshots(apiTrades);

        setTrades((current) => {
          const { items, changed } = reconcileTrades(current, incoming);
          if (!changed) {
            return current;
          }
          return items;
        });
      } catch (err) {
        console.error("Could not fetch user screenshots:", err);
      } finally {
        if (refreshTimer) clearTimeout(refreshTimer);
        setIsRefreshing(false);
        setLoading(false);
      }
    }
    loadTrades();

    const handleMutationRefresh = () => { loadTrades(true, true); };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") loadTrades(true, false);
    };
    window.addEventListener("tradeSaved", handleMutationRefresh);
    window.addEventListener("tradeConfirmed", handleMutationRefresh);
    window.addEventListener("tradeDeleted", handleMutationRefresh);
    window.addEventListener("remoteTradesChanged", handleVisibility);
    window.addEventListener("focus", handleVisibility);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("tradeSaved", handleMutationRefresh);
      window.removeEventListener("tradeConfirmed", handleMutationRefresh);
      window.removeEventListener("tradeDeleted", handleMutationRefresh);
      window.removeEventListener("remoteTradesChanged", handleVisibility);
      window.removeEventListener("focus", handleVisibility);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Filtered dataset scoped strictly to the selected active account
  const accountTrades = useMemo(() => {
    return filterTradesByAccount(trades, activeAccountId);
  }, [trades, activeAccountId]);

  const counts = useMemo(() => {
    let win = 0;
    let loss = 0;
    let long = 0;
    let short = 0;
    for (const t of accountTrades) {
      const pnl = Number(t.realizedPnl ?? 0);
      if (pnl > 0) win++;
      else if (pnl < 0) loss++;
      if (t.side === "LONG") long++;
      else if (t.side === "SHORT") short++;
    }
    return {
      all: accountTrades.length,
      win,
      loss,
      long,
      short,
    };
  }, [accountTrades]);

  // Combined Trade & Study Screenshots with category filtering
  const allScreenshots = useMemo(() => {
    const tradeItems = accountTrades.map((t) => ({ ...t, itemType: "trade" as const }));
    const studyItems = studyScreenshots.map((s) => ({ ...s, itemType: "study" as const, openedAt: s.date }));

    if (activeTab === "TRADES") return tradeItems;
    if (activeTab === "STUDY") return studyItems;

    const list = [...tradeItems, ...studyItems];
    list.sort((a, b) => {
      const dateA = new Date(a.openedAt || (a as any).date || 0).getTime();
      const dateB = new Date(b.openedAt || (b as any).date || 0).getTime();
      return dateB - dateA;
    });
    return list;
  }, [accountTrades, studyScreenshots, activeTab]);

  const tabCounts = useMemo(() => {
    return {
      all: accountTrades.length + studyScreenshots.length,
      trades: accountTrades.length,
      study: studyScreenshots.length,
    };
  }, [accountTrades.length, studyScreenshots.length]);

  const availableTags = useMemo(() => {
    const tagSet = new Map<string, string>();
    for (const item of allScreenshots as any[]) {
      const itemTags = Array.isArray(item?.tags) ? item.tags : [];
      for (const raw of itemTags) {
        const clean = String(raw || "").trim();
        if (clean && !tagSet.has(clean.toLowerCase())) {
          tagSet.set(clean.toLowerCase(), clean);
        }
      }
    }
    return Array.from(tagSet.values()).sort((a, b) => a.localeCompare(b));
  }, [allScreenshots]);

  const filteredTrades = useMemo(() => {
    return allScreenshots.filter((t: any) => {
      // Date filter
      const tradeDateStr = t.openedAt ? new Date(t.openedAt).toISOString().split("T")[0] : (t.date || "");
      if (selectedDate) {
        if (tradeDateStr !== selectedDate) return false;
      } else if (quickDateRange !== "all") {
        const todayStr = new Date().toISOString().split("T")[0];
        if (quickDateRange === "today" && tradeDateStr !== todayStr) return false;
        if (quickDateRange === "yesterday") {
          const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split("T")[0];
          if (tradeDateStr !== yesterdayStr) return false;
        }
        if (quickDateRange === "week") {
          const weekAgoStr = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
          if (tradeDateStr < weekAgoStr) return false;
        }
        if (quickDateRange === "month") {
          const monthAgoStr = new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];
          if (tradeDateStr < monthAgoStr) return false;
        }
      }

      // Query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = (t.title || "").toLowerCase().includes(q);
        const matchSymbol = (t.symbol || "").toLowerCase().includes(q);
        const sName = (typeof t.setup === "object" && t.setup !== null ? t.setup.name : t.setup) || "";
        const matchSetup = typeof sName === "string" && sName.toLowerCase().includes(q);
        const matchNotes = (t.entryReason || t.notes || "").toLowerCase().includes(q);
        const matchTags = Array.isArray(t.tags) && t.tags.some((tg: string) => String(tg).toLowerCase().includes(q));
        if (!matchTitle && !matchSymbol && !matchSetup && !matchNotes && !matchTags) return false;
      }

      // Folder filter
      if (selectedFolderId === "TRADES") {
        if (t.itemType !== "trade") return false;
      } else if (selectedFolderId !== "ALL") {
        if (t.itemType !== "study" || t.folderId !== selectedFolderId) return false;
      }

      // Tag filter
      if (selectedTagFilter !== "ALL") {
        const itemTags = Array.isArray(t.tags) ? t.tags.map((tg: string) => String(tg).toLowerCase()) : [];
        if (!itemTags.includes(selectedTagFilter.toLowerCase())) return false;
      }

      // Outcome filter for trade items
      if (t.itemType === "trade") {
        const pnl = Number(t.realizedPnl ?? 0);
        if (activeOutcome === "WIN" && pnl <= 0) return false;
        if (activeOutcome === "LOSS" && pnl >= 0) return false;
        if (activeOutcome === "LONG" && t.side !== "LONG") return false;
        if (activeOutcome === "SHORT" && t.side !== "SHORT") return false;

        // Currency
        if (displayCurrency !== "NATIVE" && t.currency !== displayCurrency) return false;
      } else if (activeOutcome !== "ALL") {
        return false;
      }

      return true;
    });
  }, [allScreenshots, searchQuery, selectedDate, quickDateRange, activeOutcome, displayCurrency, selectedTagFilter, selectedFolderId]);

  const selectedTrade = selectedIndex !== null ? filteredTrades[selectedIndex] : null;

  // Lock body scroll while modal is open
  useEffect(() => {
    if (selectedTrade && typeof document !== "undefined") {
      const origOverflow = document.body.style.overflow;
      const origPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }

      return () => {
        document.body.style.overflow = origOverflow;
        document.body.style.paddingRight = origPaddingRight;
      };
    }
  }, [selectedTrade]);

  // Next / Prev navigation in modal
  const handleNext = () => {
    if (selectedIndex === null) return;
    setZoomLevel(1);
    setSelectedIndex((selectedIndex + 1) % filteredTrades.length);
  };

  const handlePrev = () => {
    if (selectedIndex === null) return;
    setZoomLevel(1);
    setSelectedIndex((selectedIndex - 1 + filteredTrades.length) % filteredTrades.length);
  };

  const [isMobileView, setIsMobileView] = useState(false);
  const viewerDragControls = useDragControls();
  const mobileViewerSheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileView(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const handleMobileViewerDragEnd = (_: any, info: PanInfo) => {
    if (!isMobileView) return;
    const sheetH =
      mobileViewerSheetRef.current?.offsetHeight ||
      (typeof window !== "undefined" ? window.innerHeight * 0.92 : 650);
    if (info.offset.y > sheetH * 0.88 || (info.velocity.y > 1100 && info.offset.y > sheetH * 0.42)) {
      setSelectedIndex(null);
    }
  };

  const handleSelectTrade = useCallback((index: number) => {
    setSelectedIndex(index);
    setZoomLevel(1);
  }, []);

  // Currency Formatter
  const formatMoney = useCallback((val: number, currency: string = "INR") => {
    const isNeg = val < 0;
    const sym = currency === "INR" ? "₹" : "$";
    const locale = currency === "INR" ? "en-IN" : "en-US";
    const abs = Math.abs(val).toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${isNeg ? "-" : "+"}${sym}${abs}`;
  }, []);

  const formatDate = useCallback((isoString?: string) => {
    if (!isoString) return "-";
    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }, []);

  const renderViewerInner = (inlineDesktop: boolean) => {
    if (!selectedTrade) return null;
    const shots = getTradeScreenshots(selectedTrade);
    const safeIdx = activeShotIndex < shots.length ? activeShotIndex : 0;
    const activeUrl = shots[safeIdx] || selectedTrade.screenshotUrl;

    return (
      <>
        {/* Header */}
        <div
          onPointerDown={(e) => {
            if (inlineDesktop || !isMobileView) return;
            if ((e.target as HTMLElement)?.closest("button, a, input, select")) return;
            viewerDragControls.start(e);
          }}
          className="flex flex-wrap items-center justify-between px-4 sm:px-5 py-3 border-b border-border bg-card/95 backdrop-blur-md gap-2.5 shrink-0 select-none"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {inlineDesktop && (
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-xs font-semibold text-foreground transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>
            )}
            {selectedTrade.itemType === "study" ? (
              <>
                <span className="text-sm sm:text-base font-bold text-foreground truncate">
                  {selectedTrade.title}
                </span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full text-primary bg-primary/10 border border-primary/20 capitalize shrink-0">
                  {selectedTrade.category || "Study"}
                </span>
                <span className="text-xs text-muted-foreground hidden sm:inline font-mono shrink-0">
                  {selectedTrade.date || formatDate(selectedTrade.openedAt)}
                </span>
              </>
            ) : (
              <>
                <span className="text-sm sm:text-base font-bold text-foreground font-mono shrink-0">
                  {selectedTrade.symbol}
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
                    selectedTrade.side === "LONG"
                      ? "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
                      : "text-rose-500 bg-rose-500/10 border-rose-500/20"
                  }`}
                >
                  {selectedTrade.side}
                </span>
                <span className="text-xs text-muted-foreground hidden sm:inline shrink-0">
                  {formatDate(selectedTrade.openedAt)}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeUrl && (
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-all shadow-sm cursor-pointer shrink-0"
                title="Open original screenshot in full resolution"
              >
                <span className="hidden sm:inline">Open Original Screenshot</span>
                <span className="sm:hidden">Original</span>
                <ExternalLink size={13} />
              </a>
            )}

            <div className="flex items-center gap-1 bg-secondary/60 p-1 rounded-xl border border-border">
              <button
                type="button"
                onClick={handlePrev}
                className="p-1 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors cursor-pointer"
                title="Previous (Left Arrow)"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-mono text-muted-foreground px-1">
                {(selectedIndex ?? 0) + 1} / {filteredTrades.length}
              </span>
              <button
                type="button"
                onClick={handleNext}
                className="p-1 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors cursor-pointer"
                title="Next (Right Arrow)"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {!inlineDesktop && (
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl transition-colors cursor-pointer"
                title="Close viewer (Escape)"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Body: Side-by-Side Split Viewport on Desktop, Stacked Inside Sheet on Mobile */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Pane: Image Viewer */}
          <div className="lg:col-span-7 flex flex-col min-h-[220px] sm:min-h-[280px] lg:min-h-0 bg-zinc-950 relative overflow-hidden">
            <div className="relative flex-1 min-h-0 w-full flex items-center justify-center p-3 sm:p-4 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeUrl}
                alt={selectedTrade.title || selectedTrade.symbol || "Screenshot"}
                style={{
                  transform: `scale(${zoomLevel})`,
                  transition: "transform 0.15s ease-out",
                }}
                className="max-w-full max-h-full object-contain select-none"
              />

              {shots.length > 1 && (
                <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900/90 border border-zinc-700 text-xs font-mono text-white">
                  <Layers size={12} className="text-emerald-400" />
                  <span>Chart {safeIdx + 1} of {shots.length}</span>
                </div>
              )}

              <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-zinc-900/90 border border-zinc-800 rounded-lg p-1 text-xs text-zinc-300">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.75, z - 0.25))}
                  className="p-1 hover:text-white rounded cursor-pointer"
                  title="Zoom out"
                >
                  <ZoomOut size={14} />
                </button>
                <span className="px-1.5 font-mono text-[11px]">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.25))}
                  className="p-1 hover:text-white rounded cursor-pointer"
                  title="Zoom in"
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  onClick={() => setZoomLevel(1)}
                  className="p-1 hover:text-white rounded ml-1 cursor-pointer"
                  title="Reset zoom"
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </div>

            {shots.length > 1 && (
              <div className="flex items-center gap-2 px-3 py-2 border-t border-zinc-800/80 bg-zinc-950/95 overflow-x-auto">
                {shots.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveShotIndex(idx);
                      setZoomLevel(1);
                    }}
                    className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shrink-0 ${
                      safeIdx === idx
                        ? "bg-white text-zinc-950 border-white shadow-xs"
                        : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white"
                    }`}
                  >
                    <img
                      src={url}
                      alt={`Chart ${idx + 1}`}
                      className="w-7 h-5 rounded object-cover border border-zinc-700"
                    />
                    <span>Chart {idx + 1}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Pane: Notes & Details */}
          <div className="lg:col-span-5 min-h-0 overflow-y-auto custom-scrollbar p-4 sm:p-5 border-t lg:border-t-0 lg:border-l border-border bg-card/40 space-y-4">
            {selectedTrade.itemType === "study" ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                      {selectedTrade.category || "Study"}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">
                      {selectedTrade.date || selectedTrade.openedAt?.split("T")[0]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditStudyModal(selectedTrade)}
                      className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-foreground hover:bg-secondary rounded-lg transition-colors border border-border cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStudyScreenshot(selectedTrade.id)}
                      className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors border border-rose-500/20 cursor-pointer"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {Array.isArray(selectedTrade.tags) && selectedTrade.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTrade.tags.map((tg: string) => (
                      <span
                        key={tg}
                        className="px-2 py-0.5 rounded-md bg-primary/10 border border-primary/25 text-primary text-[11px] font-semibold"
                      >
                        #{tg}
                      </span>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Study Notes & Observations
                  </span>
                  <div className="p-4 rounded-xl border border-border bg-card text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap min-h-[140px]">
                    {selectedTrade.notes || "No notes recorded for this study screenshot."}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Linked Trade Header Card with direct Open in Trade Log link */}
                <div className="p-3.5 rounded-xl border border-border bg-card flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground truncate">
                        {selectedTrade.symbol}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          selectedTrade.side === "LONG"
                            ? "bg-emerald-500/15 text-emerald-500"
                            : "bg-rose-500/15 text-rose-500"
                        }`}
                      >
                        {selectedTrade.side}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                      {formatDate(selectedTrade.openedAt)} · {(typeof selectedTrade.setup === "object" && selectedTrade.setup !== null ? selectedTrade.setup.name : selectedTrade.setup) || "Discretionary"}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/journal?trade=${selectedTrade.id}&account=${selectedTrade.accountCategory || selectedTrade.accountId || activeAccountId}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-semibold hover:bg-primary/90 transition-colors shrink-0"
                  >
                    <span>Open in Trade Log</span>
                    <ArrowUpRight size={12} />
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-secondary/45 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Net Outcome</span>
                    <span
                      className={`text-sm font-bold font-mono whitespace-nowrap ${
                        Number(selectedTrade.realizedPnl ?? 0) >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      <span className="inline-block whitespace-nowrap">{formatMoney(Number(selectedTrade.realizedPnl ?? 0), selectedTrade.currency)}</span>
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/45 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Realized R:R</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.riskReward
                        ? Number(selectedTrade.riskReward) >= 0
                          ? `1 : ${Number(selectedTrade.riskReward).toFixed(2)}`
                          : `${Number(selectedTrade.riskReward).toFixed(2)}R`
                        : "-"}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/45 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Entry Price</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.currency === "INR" ? "₹" : "$"}
                      {Number(selectedTrade.entryPrice).toLocaleString(selectedTrade.currency === "INR" ? "en-IN" : "en-US")}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/45 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Exit Price</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.currency === "INR" ? "₹" : "$"}
                      {Number(selectedTrade.exitPrice).toLocaleString(selectedTrade.currency === "INR" ? "en-IN" : "en-US")}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/45 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Position Size</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.size}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/45 border border-border">
                    <span className="text-[11px] text-muted-foreground block">Hold Duration</span>
                    <span className="text-sm font-bold font-mono text-foreground">
                      {selectedTrade.holdMinutes ? `${selectedTrade.holdMinutes}m` : "-"}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-xl border border-border bg-card space-y-2">
                    <div className="flex items-center justify-between border-b border-border/50 pb-2">
                      <span className="font-semibold text-foreground">Strategy & Thesis</span>
                      <span className="font-mono text-muted-foreground">
                        {(typeof selectedTrade.setup === "object" && selectedTrade.setup !== null ? selectedTrade.setup.name : selectedTrade.setup) || "Discretionary"}
                      </span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {selectedTrade.entryReason || "No entry notes recorded for this execution."}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-border bg-card space-y-2">
                    <div className="flex items-center justify-between border-b border-border/50 pb-2">
                      <span className="font-semibold text-foreground">Execution & Discipline</span>
                      {selectedTrade.followedPlan ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 size={13} /> Followed Plan
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                          <AlertCircle size={13} /> Off-Plan Action
                        </span>
                      )}
                    </div>
                    <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {selectedTrade.exitReason || "Trade closed according to parameters."}
                    </p>
                    {selectedTrade.lessonLearned && (
                      <p className="text-foreground pt-2 border-t border-border/40 font-medium whitespace-pre-wrap">
                        Takeaway: {selectedTrade.lessonLearned}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-2.5 border-t border-border bg-card flex items-center justify-between shrink-0">
          <span className="text-xs text-muted-foreground truncate">
            {selectedTrade.itemType === "study" ? (
              <span>Study ID: <code className="font-mono">{selectedTrade.id}</code></span>
            ) : (
              <span>Trade ID: <code className="font-mono">{selectedTrade.id}</code></span>
            )}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            {selectedTrade.itemType === "study" ? (
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="px-3.5 py-1.5 rounded-lg bg-secondary text-foreground font-semibold text-xs hover:bg-secondary/80 transition-colors cursor-pointer"
              >
                {inlineDesktop ? "Back to Gallery" : "Close Viewer"}
              </button>
            ) : (
              <Link
                href={`/dashboard/journal?trade=${selectedTrade.id}&account=${selectedTrade.accountId || activeAccountId}`}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-colors"
              >
                <span>View in Trade Logs</span>
                <ArrowUpRight size={13} />
              </Link>
            )}
          </div>
        </div>
      </>
    );
  };

  if (!isMobileView && selectedTrade) {
    return (
      <div className="w-full pb-6 animate-in fade-in duration-150">
        <div className="w-full bg-card border border-border rounded-2xl shadow-sm overflow-hidden flex flex-col h-[calc(100vh-9.5rem)] min-h-[540px] max-h-[820px]">
          {renderViewerInner(true)}
        </div>

        <SiteConfirmModal
          open={Boolean(pendingDeleteStudyId)}
          title="Delete Study Screenshot?"
          description="This study screenshot will be permanently removed from your gallery."
          confirmLabel="Delete Screenshot"
          tone="danger"
          onConfirm={confirmDeleteStudyScreenshot}
          onCancel={() => setPendingDeleteStudyId(null)}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-2.5 pb-16 animate-in fade-in duration-200">
      {/* Consistent, Clean Bold Header with inline Upload action */}
      <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground truncate">Screenshots</h1>
          {(userTier === "pro" || userTier === "premium") && (
            <span className="text-[11px] font-bold tracking-wider font-mono uppercase text-violet-600 dark:text-violet-400 select-none shrink-0">
              ADV
            </span>
          )}
          <span className="hidden sm:flex px-2 py-0.5 rounded-lg text-xs font-semibold bg-secondary text-foreground border border-border items-center gap-1.5 shrink-0" suppressHydrationWarning>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span suppressHydrationWarning>{getAccountName(activeAccountId)}</span>
          </span>
        </div>

        {/* Upload Screenshot Dropdown: Personal Study vs Trade Screenshot */}
        <div className="shrink-0">
          <LogTradeModal
            onTradeSaved={(savedTrade) => {
              if (savedTrade?.screenshotUrl) {
                setTrades((prev) => {
                  const idx = prev.findIndex((t) => t.id === savedTrade.id);
                  if (idx !== -1) {
                    const next = [...prev];
                    next[idx] = { ...next[idx], ...savedTrade };
                    return next;
                  }
                  return [savedTrade, ...prev];
                });
              }
            }}
            customTrigger={
              <button
                ref={tradeUploadBtnRef}
                type="button"
                className="hidden"
                aria-hidden="true"
              />
            }
          />
          {userTier === "basic" && isMonthlyScreenshotLimitReached ? (
            <Link
              href="/dashboard/settings?tab=subscription"
              title="Essential plan 10/10 monthly screenshot limit reached — Get Pro to unlock more"
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 font-bold text-xs transition-all shadow-xs shrink-0"
            >
              <Lock size={13} strokeWidth={2.5} />
              <span className="sm:hidden">Get Pro</span>
              <span className="hidden sm:inline">Get Pro (10/10 Used)</span>
            </Link>
          ) : (
            <MobileDropdown
              trigger={
                <span className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl bg-foreground text-background hover:bg-foreground/90 font-semibold text-xs transition-all shadow-xs cursor-pointer active:scale-95 shrink-0">
                  <Upload size={13} strokeWidth={2.5} />
                  <span className="sm:hidden">Upload</span>
                  <span className="hidden sm:inline">Upload Screenshot</span>
                  <ChevronDown size={12} className="opacity-75" />
                </span>
              }
              headerTitle="Upload Screenshot"
              headerSubtitle="Choose where to add your chart"
              items={[
                {
                  id: "study",
                  label: isMonthlyScreenshotLimitReached
                    ? "Study (Limit Reached — Upgrade)"
                    : "Study",
                  icon: isMonthlyScreenshotLimitReached ? (
                    <Lock size={14} className="text-amber-500" />
                  ) : (
                    <BookOpen size={14} className="text-primary" />
                  ),
                  onSelect: () => {
                    if (isMonthlyScreenshotLimitReached) {
                      toast.error("Monthly study screenshot limit reached. Upgrade to unlock more.", {
                        action: {
                          label: "Upgrade",
                          onClick: () => {
                            window.location.href = "/dashboard/settings?tab=subscription";
                          },
                        },
                      });
                      return;
                    }
                    openAddStudyModal();
                  },
                },
                {
                  id: "trade",
                  label: isMonthlyScreenshotLimitReached
                    ? "Trade Screenshot (Limit Reached — Upgrade)"
                    : "Trade Screenshot",
                  icon: isMonthlyScreenshotLimitReached ? (
                    <Lock size={14} className="text-amber-500" />
                  ) : (
                    <Camera size={14} className="text-emerald-500" />
                  ),
                  onSelect: () => {
                    if (userTier === "basic" && isMonthlyScreenshotLimitReached) {
                      toast.error("Essential plan allows up to 10 screenshots per month (trades & study). Upgrade to Pro to unlock more.", {
                        action: {
                          label: "Upgrade",
                          onClick: () => {
                            window.location.href = "/dashboard/settings?tab=subscription";
                          },
                        },
                      });
                      return;
                    }
                    tradeUploadBtnRef.current?.click();
                  },
                },
              ]}
            />
          )}
        </div>
      </div>

      {/* Category Switcher Tabs: All vs Trades vs Study (no clipping on mobile) */}
      <div className="grid grid-cols-3 sm:inline-flex items-center bg-secondary/80 p-1 rounded-xl border border-border gap-1 relative">
        {[
          { id: "ALL", mobileLabel: `All (${tabCounts.all})`, label: `All Screenshots (${tabCounts.all})` },
          { id: "TRADES", mobileLabel: `Trades (${tabCounts.trades})`, label: `Trades Screenshots (${tabCounts.trades})` },
          { id: "STUDY", mobileLabel: `Study (${tabCounts.study})`, label: `Study (${tabCounts.study})` },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id as any);
                setSelectedIndex(null);
              }}
              className={`relative py-1.5 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap text-center transition-colors cursor-pointer ${
                isActive
                  ? "text-foreground font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="screenshots-category-pill"
                  className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10 sm:hidden">{tab.mobileLabel}</span>
              <span className="relative z-10 hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Unified Compact Filter & Search Bar */}
      <div className="space-y-2 bg-card p-2.5 sm:p-3 rounded-xl border border-border shadow-xs">
        {/* Top Controls Row: Search + Icon-only Filters + Currency */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={13} />
              <input
                type="text"
                placeholder="Search by symbol, setup, or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-secondary/50 border border-border rounded-xl pl-8 pr-7 py-1.5 text-xs sm:text-sm outline-none focus:border-foreground transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <span className="sm:hidden text-[11px] font-bold px-2 py-1.5 rounded-xl bg-secondary border border-border text-foreground font-mono shrink-0">
              {filteredTrades.length}
            </span>
          </div>

          {/* Icon-only Date & Outcome Filters + Currency Switcher */}
          <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              {/* Icon-only Date Range Filter */}
              <MobileDropdown
                iconOnly
                hasActiveFilter={quickDateRange !== "all" || !!selectedDate}
                label="Filter by Date"
                icon={<Calendar size={14} className="text-primary shrink-0" />}
                headerTitle="Filter Date Range"
                headerSubtitle="Filter screenshots by date"
                items={[
                  { id: "all", label: "All Dates", isSelected: quickDateRange === "all" && !selectedDate, onSelect: () => { setQuickDateRange("all"); setSelectedDate(""); } },
                  { id: "today", label: "Today", isSelected: quickDateRange === "today", onSelect: () => { setQuickDateRange("today"); setSelectedDate(""); } },
                  { id: "yesterday", label: "Yesterday", isSelected: quickDateRange === "yesterday", onSelect: () => { setQuickDateRange("yesterday"); setSelectedDate(""); } },
                  { id: "week", label: "Past 7 Days", isSelected: quickDateRange === "week", onSelect: () => { setQuickDateRange("week"); setSelectedDate(""); } },
                  { id: "month", label: "Past 30 Days", isSelected: quickDateRange === "month", onSelect: () => { setQuickDateRange("month"); setSelectedDate(""); } },
                ]}
              />

              {/* Mobile Icon-only Outcome Filter */}
              <div className="sm:hidden">
                <MobileDropdown
                  iconOnly
                  hasActiveFilter={activeOutcome !== "ALL"}
                  label="Filter Outcome"
                  icon={<Filter size={14} className="text-primary shrink-0" />}
                  headerTitle="Filter Screenshots"
                  headerSubtitle="Filter by trade outcome or side"
                  items={[
                    { id: "ALL", label: `All (${counts.all})`, isSelected: activeOutcome === "ALL", onSelect: () => setActiveOutcome("ALL") },
                    { id: "WIN", label: `Positive (${counts.win})`, icon: <TrendingUp size={14} className="text-emerald-500" />, isSelected: activeOutcome === "WIN", onSelect: () => setActiveOutcome("WIN") },
                    { id: "LOSS", label: `Negative (${counts.loss})`, icon: <TrendingDown size={14} className="text-rose-500" />, isSelected: activeOutcome === "LOSS", onSelect: () => setActiveOutcome("LOSS") },
                  ]}
                />
              </div>
            </div>

            {/* Currency Switcher */}
            <div className="flex items-center gap-0.5 sm:gap-1 bg-secondary/80 p-0.5 sm:p-1 rounded-xl border border-border text-[11px] sm:text-xs relative">
              {(
                [
                  { id: "NATIVE", label: "Native", mobileLabel: "Native" },
                  { id: "INR", label: "INR (₹)", mobileLabel: "₹ INR" },
                  { id: "USD", label: "USD ($)", mobileLabel: "$ USD" },
                ] as const
              ).map((curr) => {
                const isActive = displayCurrency === curr.id;
                return (
                  <button
                    key={curr.id}
                    type="button"
                    onClick={() => setDisplayCurrency(curr.id)}
                    className={`relative px-2 sm:px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                      isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="screenshot-currency-pill"
                        className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/50"
                        transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      />
                    )}
                    <span className="relative z-10 sm:hidden">{curr.mobileLabel}</span>
                    <span className="relative z-10 hidden sm:inline">{curr.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:block text-xs font-bold px-2.5 py-1.5 rounded-xl bg-secondary border border-border text-foreground font-mono">
              {filteredTrades.length} {filteredTrades.length === 1 ? "trade" : "trades"}
            </div>
          </div>
        </div>

        {/* Bottom Controls Row: Desktop Outcome Filter */}
        <div className="hidden sm:flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 pt-2 border-t border-border/60">
          {/* Outcome Filter (sm+) */}
          <div className="hidden sm:flex items-center gap-1 bg-secondary/80 p-1 rounded-xl border border-border text-xs relative flex-wrap">
            {(
              [
                { id: "ALL", label: `All (${counts.all})` },
                { id: "WIN", label: `Positive (${counts.win})`, icon: TrendingUp },
                { id: "LOSS", label: `Negative (${counts.loss})`, icon: TrendingDown },
              ] as const
            ).map((tab) => {
              const isActive = activeOutcome === tab.id;
              const Icon = "icon" in tab ? tab.icon : null;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveOutcome(tab.id as any)}
                  className={`inline-flex items-center gap-1.5 relative px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    isActive ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="screenshot-outcome-pill"
                      className="absolute inset-0 bg-card rounded-lg shadow-xs border border-border/50"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    />
                  )}
                  {Icon && (
                    <Icon
                      size={12}
                      className={`relative z-10 ${
                        tab.id === "WIN"
                          ? "text-emerald-500"
                          : tab.id === "LOSS"
                          ? "text-rose-500"
                          : ""
                      }`}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        {/* Compact My Folders Strip (Single-row pills: All, Trades, Custom Folders, + New Folder) */}
        <div className="pt-2 border-t border-border/60 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <span className="text-[11px] font-semibold text-muted-foreground shrink-0 mr-0.5">
            Folders ({folders.length + 1}/{folderLimit + 1}):
          </span>
          <button
            type="button"
            onClick={() => setSelectedFolderId("ALL")}
            className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
              selectedFolderId === "ALL"
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Layers size={12} className="text-primary" />
            <span>All</span>
            <span className="font-mono text-[10px] opacity-75">{tabCounts.all}</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedFolderId(selectedFolderId === "TRADES" ? "ALL" : "TRADES")}
            className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
              selectedFolderId === "TRADES"
                ? "border-emerald-500/50 bg-emerald-500/10 text-foreground"
                : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Folder size={12} className="text-emerald-500" />
            <span>Trades</span>
            <span className="font-mono text-[10px] opacity-75">{tabCounts.trades}</span>
          </button>

          {folders.map((folder) => {
            const colorObj = FOLDER_COLORS.find((c) => c.id === folder.color) || FOLDER_COLORS[0];
            const count = studyScreenshots.filter((s) => s.folderId === folder.id).length;
            const isSelected = selectedFolderId === folder.id;
            return (
              <div
                key={folder.id}
                onClick={() => setSelectedFolderId(isSelected ? "ALL" : folder.id)}
                className={`group shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? `${colorObj.border} ${colorObj.bg} text-foreground`
                    : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Folder size={12} className={colorObj.icon} />
                <span className="max-w-[110px] truncate">{folder.name}</span>
                <span className="font-mono text-[10px] opacity-75">{count}</span>
                <button
                  type="button"
                  onClick={async (e) => {
                    e.stopPropagation();
                    const nextFolders = folders.filter((f) => f.id !== folder.id);
                    const nextStudies = studyScreenshots.map((s) =>
                      s.folderId === folder.id ? { ...s, folderId: undefined } : s
                    );
                    setFolders(nextFolders);
                    setStudyScreenshots(nextStudies);
                    saveLocalStudyScreenshots(nextStudies, activeAccountId);
                    if (selectedFolderId === folder.id) setSelectedFolderId("ALL");
                    await syncStudyFoldersToDb(activeAccountId, nextFolders);
                    await syncStudyScreenshotsToDb(activeAccountId, nextStudies);
                    toast.info(`Deleted folder "${folder.name}"`);
                  }}
                  title="Delete folder"
                  className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-opacity cursor-pointer"
                >
                  <X size={10} />
                </button>
              </div>
            );
          })}

          {folders.length < folderLimit ? (
            <button
              type="button"
              onClick={() => {
                const activeTier = typeof window !== "undefined" ? localStorage.getItem("tradinglekha_tier") : "basic";
                if (isAccountReadOnlyForTier(activeAccountId, activeTier)) {
                  toast.error("This account is Read-Only on your current plan. Upgrade to create folders.");
                  return;
                }
                setFolderNameInput("");
                setFolderColorInput("amber");
                setIsFolderModalOpen(true);
              }}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-emerald-500/40 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
            >
              <Plus size={12} />
              <span>New Folder</span>
            </button>
          ) : (
            <Link
              href="/pricing"
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-500/30 bg-amber-500/10 text-[11px] font-semibold text-amber-500 hover:bg-amber-500/15"
            >
              <Lock size={11} />
              <span>More Folders</span>
            </Link>
          )}

          {lockedFoldersCount > 0 && (
            <Link
              href="/pricing"
              className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[10px] font-bold"
            >
              <Lock size={10} />
              <span>{lockedFoldersCount} locked</span>
            </Link>
          )}
        </div>

        {/* Compact Upgrade Strip: Essential sees Pro upgrade; Pro sees Premium upgrade ONLY when all 10 folders (incl. Trades) are used */}
        {userTier === "basic" && (
          <Link
            href="/pricing"
            className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-1.5 hover:bg-emerald-500/[0.1] transition-colors text-[11px]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Crown size={14} className="text-emerald-500 shrink-0" />
              <span className="font-semibold text-foreground truncate">
                Upgrade to Pro for Advanced Study Tools
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <Folder size={12} className="text-emerald-500" />
                <span>More Folders</span>
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <Tag size={12} className="text-emerald-500" />
                <span>Tags</span>
              </span>
            </div>
          </Link>
        )}

        {userTier === "pro" && folders.length >= folderLimit && (
          <Link
            href="/pricing"
            className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.08] px-3 py-1.5 hover:bg-amber-500/[0.12] transition-colors text-[11px]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Crown size={14} className="text-amber-500 shrink-0" />
              <span className="font-semibold text-foreground truncate">
                All 10 folders used — Upgrade to Premium for up to 40 folders
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-bold shrink-0">
              Upgrade to Premium
            </span>
          </Link>
        )}

        {/* Tag Filter Bar (shown when any screenshot has tags) */}
        {availableTags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-border/60">
            <span className="text-[11px] font-semibold text-muted-foreground mr-1">Tags:</span>
            <button
              type="button"
              onClick={() => setSelectedTagFilter("ALL")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                selectedTagFilter === "ALL"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-secondary/70 text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              All Tags
            </button>
            {availableTags.map((tag, idx) => {
              const isSelected = selectedTagFilter.toLowerCase() === tag.toLowerCase();
              const dotColor = FOLDER_COLORS[idx % FOLDER_COLORS.length].dot;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTagFilter(isSelected ? "ALL" : tag)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-secondary/70 text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-primary-foreground" : dotColor}`} />
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Locked Historical Screenshots Banner */}
      {lockedScreenshotsCount > 0 && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <Lock size={16} className="text-amber-500 shrink-0" />
            <span className="text-foreground font-medium">
              Showing screenshots from the last {retentionDays} days.{" "}
              <strong className="text-amber-500">{lockedScreenshotsCount} older study {lockedScreenshotsCount === 1 ? "screenshot is" : "screenshots are"} locked</strong> on your current plan.
            </span>
          </div>
          <Link
            href="/pricing"
            className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shrink-0 self-start sm:self-center transition-colors"
          >
            Unlock Older Screenshots
          </Link>
        </div>
      )}

      {/* Grid of Clean Screenshot Cards or Skeleton */}
      {(loading && trades.length === 0) || isRefreshing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3.5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-card border border-border/70 rounded-xl overflow-hidden flex flex-col shadow-xs animate-pulse"
            >
              <div className="p-3.5 pb-2.5 flex items-center justify-between border-b border-border/40">
                <div className="flex items-center gap-2">
                  <div className="w-16 h-4 bg-muted rounded-md" />
                  <div className="w-10 h-3.5 bg-muted/70 rounded" />
                </div>
                <div className="w-14 h-4 bg-muted rounded-md" />
              </div>
              <div className="aspect-video w-full bg-muted/60 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-muted/80" />
              </div>
              <div className="p-3.5 pt-2.5 flex items-center justify-between border-t border-border/40">
                <div className="w-24 h-3.5 bg-muted rounded" />
                <div className="w-16 h-3 bg-muted/70 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredTrades.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center space-y-4 max-w-md mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-secondary border border-border flex items-center justify-center mx-auto text-muted-foreground">
            <Camera size={22} />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">
              {searchQuery || activeOutcome !== "ALL" || displayCurrency !== "NATIVE" || selectedDate || quickDateRange !== "all"
                ? "No matching screenshots"
                : activeTab === "STUDY"
                ? "No Study Screenshots"
                : "No Chart Screenshots Attached"}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {searchQuery || activeOutcome !== "ALL" || displayCurrency !== "NATIVE" || selectedDate || quickDateRange !== "all"
                ? "No trade screenshots match your current filter criteria."
                : activeTab === "STUDY"
                ? "Upload chart analysis, pattern studies, or research to build your personal study gallery."
                : "Attach screenshots when logging trades to view them here in your visual gallery."}
            </p>
          </div>
          {searchQuery || activeOutcome !== "ALL" || displayCurrency !== "NATIVE" || selectedDate || quickDateRange !== "all" ? (
            <button
              onClick={() => {
                setActiveOutcome("ALL");
                setDisplayCurrency("NATIVE");
                setSearchQuery("");
                setSelectedDate("");
                setQuickDateRange("all");
              }}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          ) : activeTab === "STUDY" ? (
            <button
              type="button"
              onClick={() => {
                if (isMonthlyScreenshotLimitReached) {
                  toast.error("Monthly study screenshot limit reached. Upgrade to unlock more.", {
                    action: {
                      label: "Upgrade",
                      onClick: () => {
                        window.location.href = "/dashboard/settings?tab=subscription";
                      },
                    },
                  });
                  return;
                }
                openAddStudyModal();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-colors cursor-pointer shadow-xs"
            >
              <Plus size={14} />
              <span>Add Study</span>
            </button>
          ) : (
            userTier === "basic" && isMonthlyScreenshotLimitReached ? (
              <Link
                href="/dashboard/settings?tab=subscription"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 font-semibold text-xs transition-colors"
              >
                <Lock size={14} />
                <span>Get Pro (10/10 Monthly Limit Reached)</span>
              </Link>
            ) : (
              <LogTradeModal
                onTradeSaved={(savedTrade) => {
                  if (savedTrade?.screenshotUrl) {
                    setTrades((prev) => [savedTrade, ...prev]);
                  }
                }}
                customTrigger={
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus size={14} />
                    <span>Attach Screenshot to Trade</span>
                  </button>
                }
              />
            )
          )}
        </div>
      ) : (
        <LazyViewportSection minHeight="260px">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3.5">
          {filteredTrades.map((t, index) => (
            <ScreenshotCard
              key={t.id || index}
              t={t}
              index={index}
              pnlFormatted={formatMoney(Number(t.realizedPnl ?? 0), t.currency)}
              dateFormatted={formatDate(t.openedAt)}
              onSelect={handleSelectTrade}
              onEditStudy={openEditStudyModal}
            />
          ))}
        </div>
        </LazyViewportSection>
      )}

      {/* Mobile Bottom Sheet Screenshot Viewer (slides smoothly from bottom, drag-to-play) */}
      {mounted && isMobileView && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {selectedTrade && (
            <div
              className="fixed inset-0 z-[9999] flex flex-col justify-end"
              data-lenis-prevent="true"
            >
              {/* Scrim */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
                onClick={() => setSelectedIndex(null)}
              />

              <motion.div
                ref={mobileViewerSheetRef}
                initial={{ y: "100%", opacity: 0.96 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: "100%", opacity: 0.96 }}
                transition={{
                  type: "spring",
                  stiffness: 480,
                  damping: 36,
                  mass: 0.65,
                }}
                drag="y"
                dragControls={viewerDragControls}
                dragListener={false}
                dragConstraints={{ top: 0 }}
                dragElastic={{ top: 0.03, bottom: 0.08 }}
                dragMomentum={false}
                onDragEnd={handleMobileViewerDragEnd}
                onClick={(e) => e.stopPropagation()}
                style={{ willChange: "transform" }}
                className="relative z-10 w-full h-[92dvh] bg-card border-t border-border rounded-t-2xl shadow-2xl overflow-hidden flex flex-col pb-[env(safe-area-inset-bottom,0px)]"
              >
                {/* Interactive Drag Handle */}
                <div
                  onPointerDown={(e) => viewerDragControls.start(e)}
                  className="w-full flex items-center justify-center pt-2.5 pb-1 shrink-0 cursor-grab active:cursor-grabbing touch-none select-none bg-card"
                >
                  <div className="w-12 h-1 bg-muted-foreground/30 rounded-full" />
                </div>

                {renderViewerInner(false)}
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

    {/* Study Screenshot Upload / Add Modal */}
    {mounted && createPortal(
      <AnimatePresence>
        {isStudyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <BookOpen size={16} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-foreground">{editingStudyId ? "Edit Study" : "Add Study"}</h3>
                    <p className="text-[11px] text-muted-foreground">Upload chart analysis, pattern studies, or research</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsStudyModalOpen(false);
                    setEditingStudyId(null);
                  }}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveStudyScreenshot} className="p-5 space-y-4 overflow-y-auto">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Study Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BankNifty 15m Liquidity Sweep Analysis"
                    value={studyTitle}
                    onChange={(e) => setStudyTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">Category</label>
                    <select
                      value={studyCategory}
                      onChange={(e: any) => setStudyCategory(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="study">Chart Study</option>
                      <option value="setup">Setup Pattern</option>
                      <option value="backtest">Backtest Sample</option>
                      <option value="general">General Research</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">Date</label>
                    <input
                      type="date"
                      value={studyDate}
                      onChange={(e) => setStudyDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                {folders.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground">Study Folder (Optional)</label>
                    <select
                      value={studyFolderId}
                      onChange={(e) => setStudyFolderId(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="">No specific folder</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Chart Image *</label>
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Paste image URL (https://...) or upload below"
                      value={studyImageUrl}
                      onChange={(e) => setStudyImageUrl(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary font-mono text-[11px]"
                    />
                    <div className="flex items-center gap-2">
                      <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-border hover:bg-secondary/40 cursor-pointer text-xs text-muted-foreground transition-colors">
                        <Upload size={14} />
                        <span>Select file from computer</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleFileUpload}
                        />
                      </label>
                    </div>
                  </div>
                  {studyImageUrl && (
                    <div className="mt-2 relative rounded-lg border border-border overflow-hidden max-h-36 bg-black flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={studyImageUrl} alt="Preview" className="max-h-36 object-contain" />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Tags</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="Add tag (e.g. Breakout, Liquidity) and press Enter"
                      value={studyTagInput}
                      onChange={(e) => setStudyTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          const clean = studyTagInput.replace(/,/g, "").trim();
                          if (clean && !studyTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
                            setStudyTags((prev) => [...prev, clean]);
                          }
                          setStudyTagInput("");
                        }
                      }}
                      className="flex-1 px-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = studyTagInput.replace(/,/g, "").trim();
                        if (clean && !studyTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
                          setStudyTags((prev) => [...prev, clean]);
                        }
                        setStudyTagInput("");
                      }}
                      className="px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-foreground cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {["Breakout", "Liquidity", "Price Action", "Orderflow", "Reversal"].map((preset) => {
                      const active = studyTags.some((t) => t.toLowerCase() === preset.toLowerCase());
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setStudyTags((prev) =>
                              active
                                ? prev.filter((t) => t.toLowerCase() !== preset.toLowerCase())
                                : [...prev, preset]
                            )
                          }
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                            active
                              ? "bg-primary/15 border-primary/40 text-primary"
                              : "bg-secondary/60 border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          #{preset}
                        </button>
                      );
                    })}
                  </div>
                  {studyTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {studyTags.map((tg) => (
                        <span
                          key={tg}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 border border-primary/30 text-primary text-[11px] font-semibold"
                        >
                          #{tg}
                          <button
                            type="button"
                            onClick={() => setStudyTags((prev) => prev.filter((t) => t !== tg))}
                            className="hover:text-foreground cursor-pointer"
                            aria-label={`Remove ${tg}`}
                          >
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Observations & Learning Notes</label>
                  <textarea
                    rows={3}
                    placeholder="Key observations, orderflow traits, market structure takeaways..."
                    value={studyNotes}
                    onChange={(e) => setStudyNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => {
                      setIsStudyModalOpen(false);
                      setEditingStudyId(null);
                    }}
                    className="px-3.5 py-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingStudy}
                    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer disabled:opacity-50"
                  >
                    {isSavingStudy ? "Saving..." : editingStudyId ? "Save Changes" : "Save Study"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}

    {/* Create Study Folder Modal */}
    {mounted && createPortal(
      <AnimatePresence>
        {isFolderModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Folder size={16} className="text-primary" />
                  <h3 className="font-semibold text-sm text-foreground">New Study Folder</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFolderModalOpen(false)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const cleanName = folderNameInput.trim();
                  if (!cleanName) {
                    toast.error("Please enter a folder name");
                    return;
                  }
                  if (folders.length >= folderLimit) {
                    toast.error(`Your current plan allows up to ${folderLimit} custom folders. Upgrade to add more.`);
                    return;
                  }
                  const newFolder: ScreenshotFolder = {
                    id: `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    name: cleanName,
                    color: folderColorInput,
                    createdAt: Date.now(),
                  };
                  const nextFolders = [...folders, newFolder];
                  setFolders(nextFolders);
                  setIsFolderModalOpen(false);
                  const res = await syncStudyFoldersToDb(activeAccountId, nextFolders);
                  if (res.ok) {
                    toast.success(`Folder "${cleanName}" created`);
                  } else {
                    setFolders(folders);
                    toast.error(res.error || "Failed to save folder");
                  }
                }}
                className="p-5 space-y-4"
              >
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Folder Name *</label>
                  <input
                    type="text"
                    required
                    maxLength={32}
                    placeholder="e.g. Trading Setups, Backtesting"
                    value={folderNameInput}
                    onChange={(e) => setFolderNameInput(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Folder Color</label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {FOLDER_COLORS.map((c) => {
                      const active = folderColorInput === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setFolderColorInput(c.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-all ${
                            active
                              ? `${c.border} ${c.bg} text-foreground`
                              : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />
                          <span>{c.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setIsFolderModalOpen(false)}
                    className="px-3.5 py-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                  >
                    Create Folder
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}

    <SiteConfirmModal
      open={Boolean(pendingDeleteStudyId)}
      title="Delete Study Screenshot?"
      description="This personal study screenshot will be permanently removed from your gallery."
      confirmLabel="Delete Screenshot"
      tone="danger"
      onConfirm={confirmDeleteStudyScreenshot}
      onCancel={() => setPendingDeleteStudyId(null)}
    />
    </div>
  );
}
