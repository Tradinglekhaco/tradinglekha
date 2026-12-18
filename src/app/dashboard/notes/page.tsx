"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Search,
  Calendar,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Trash2,
  Edit3,
  X,
  ExternalLink,
  Tag,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Folder,
  FolderPlus,
  FolderOpen,
  MoreVertical,
  LayoutList,
  LayoutGrid,
  Lock
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { dedupedFetch, getTradesFromMemory, getCacheUserId } from "@/lib/client-cache";
import { formatNetPnl } from "@/lib/utils";
import { addNotification } from "@/lib/notifications";
import { filterTradesByAccount, getAccountName, getUserProfiles, isAccountReadOnlyForTier } from "@/lib/trade-accounts";
import { MobileDropdown } from "@/components/mobile/mobile-selectors";
import { SiteConfirmModal } from "@/components/ui/site-confirm-modal";
import { ResponsiveFormSheet } from "@/components/ui/responsive-form-sheet";
import { HeadingTooltip } from "@/components/lightswind/tooltip";
import { StudyNotebookModal } from "@/components/study/study-notebook-modal";

export type NoteSentiment = "positive" | "negative" | "general";
export type NoteSource = "all" | "trade" | "personal";

export interface NoteFolder {
  id: string;
  name: string;
}

export interface UserPersonalNote {
  id: string;
  title: string;
  content: string;
  contentHtml?: string;
  sentiment: NoteSentiment;
  date: string; // YYYY-MM-DD
  createdAt: number;
  tags?: string[];
  folderId?: string;
}

export interface UnifiedNote {
  id: string;
  source: "trade" | "personal";
  title: string;
  content: string;
  sentiment: NoteSentiment;
  date: string; // YYYY-MM-DD
  rawDate: string; // ISO
  // Trade-specific metadata
  tradeId?: string;
  symbol?: string;
  side?: string;
  pnl?: number;
  currency?: string;
  accountCategory?: string;
  accountName?: string;
  tags?: string[];
  folderId?: string;
}

const DEFAULT_NOTE_FOLDERS: NoteFolder[] = [
  { id: "new_folder", name: "New Folder" },
];

const INITIAL_STUDY_NOTES: UserPersonalNote[] = [];

function getScopedUserPrefix(): string {
  return getCacheUserId() || "anon";
}

function getLocalNoteFolders(accountId: string = "profile_1"): NoteFolder[] {
  if (typeof window === "undefined") return DEFAULT_NOTE_FOLDERS;
  try {
    const uid = getScopedUserPrefix();
    const raw = localStorage.getItem(`tradinglekha_note_folders_${uid}_${accountId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_NOTE_FOLDERS;
}

function saveLocalNoteFolders(folders: NoteFolder[], accountId: string = "profile_1") {
  if (typeof window === "undefined") return;
  try {
    const uid = getScopedUserPrefix();
    localStorage.setItem(`tradinglekha_note_folders_${uid}_${accountId}`, JSON.stringify(folders));
  } catch {}
}

function syncNotesToDb(accountId: string, folders?: NoteFolder[], notes?: UserPersonalNote[]) {
  if (typeof window === "undefined") return;
  fetch("/api/notes", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accountId, folders, notes }),
  }).catch((err) => console.warn("Background note sync failed:", err));
}

function getNoteFingerprint(n: { title?: string; content?: string; date?: string; sentiment?: string }): string {
  const t = (n.title || "").trim().toLowerCase();
  const c = (n.content || "").trim().toLowerCase();
  const d = (n.date || "").trim();
  const s = (n.sentiment || "").trim();
  return `${t}:::${c}:::${d}:::${s}`;
}

function formatStudyDate(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const day = parseInt(parts[2], 10);
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const mIdx = parseInt(parts[1], 10) - 1;
      return `${day} ${months[mIdx] || ""}`;
    }
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return `${d.getDate()} ${months[d.getMonth()]}`;
    }
  } catch {}
  return dateStr;
}

function countWords(str: string): number {
  if (!str) return 0;
  return str.trim().split(/\s+/).filter(Boolean).length;
}

function getLocalPersonalNotes(accountId: string = "profile_1"): UserPersonalNote[] {
  if (typeof window === "undefined") return [];
  try {
    const uid = getScopedUserPrefix();
    const scopedKey = `tradinglekha_user_notes_${uid}_${accountId}`;
    const raw = localStorage.getItem(scopedKey);
    let items: any[] = [];
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) items = parsed;
    }
    // Strict deduplication by unique ID and content fingerprint
    const seenIds = new Set<string>();
    const seenFingerprints = new Set<string>();
    const deduped: UserPersonalNote[] = [];
    for (const n of items) {
      if (!n || !n.id || seenIds.has(n.id)) continue;
      const fp = getNoteFingerprint(n);
      if (seenFingerprints.has(fp)) continue;
      seenIds.add(n.id);
      seenFingerprints.add(fp);
      deduped.push(n);
    }
    return deduped;
  } catch {
    return [];
  }
}

function saveLocalPersonalNotes(notes: UserPersonalNote[], accountId: string = "profile_1"): void {
  if (typeof window === "undefined") return;
  try {
    // Strict deduplication before saving to prevent duplicate persistence
    const seenIds = new Set<string>();
    const seenFingerprints = new Set<string>();
    const deduped: UserPersonalNote[] = [];
    for (const n of notes) {
      if (!n || !n.id || seenIds.has(n.id)) continue;
      const fp = getNoteFingerprint(n);
      if (seenFingerprints.has(fp)) continue;
      seenIds.add(n.id);
      seenFingerprints.add(fp);
      deduped.push(n);
    }
    const uid = getScopedUserPrefix();
    const scopedKey = `tradinglekha_user_notes_${uid}_${accountId}`;
    localStorage.setItem(scopedKey, JSON.stringify(deduped));
    window.dispatchEvent(new CustomEvent("personalNotesUpdated", { detail: { accountId, notes: deduped } }));
  } catch (err) {
    console.error("Failed to save personal notes:", err);
  }
}

export default function NotesPage() {
  const [activeAccountId, setActiveAccountId] = useState<string>("profile_1");
  const [personalNotes, setPersonalNotes] = useState<UserPersonalNote[]>([]);
  const [trades, setTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState<string>(""); // YYYY-MM-DD
  const [quickDateRange, setQuickDateRange] = useState<"all" | "today" | "yesterday" | "week" | "month">("all");
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [sentimentFilter, setSentimentFilter] = useState<"all" | "positive" | "negative" | "general">("all");
  const [sourceFilter, setSourceFilter] = useState<NoteSource>("all");

  // Modal / Drawer state for creating / editing personal note
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formContentHtml, setFormContentHtml] = useState("");
  const [formSentiment, setFormSentiment] = useState<NoteSentiment>("general");
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [formTagInput, setFormTagInput] = useState("");
  const [formFolderId, setFormFolderId] = useState("general");

  // Folder Management State
  const [folders, setFolders] = useState<NoteFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>("all");
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<NoteFolder | null>(null);
  const [folderNameInput, setFolderNameInput] = useState("");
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
        if (t === "premium" || t === "pro" || t === "basic") {
          setUserTier(t);
        }
      })
      .catch(() => {});
  }, []);

  // View Layout State: "minimal" (matches user screenshot) vs "grid"
  const [viewLayout, setViewLayout] = useState<"minimal" | "grid">("minimal");

  // In-modal folder toggle: choose existing vs make a new folder
  const [modalFolderMode, setModalFolderMode] = useState<"existing" | "new">("existing");
  const [modalNewFolderName, setModalNewFolderName] = useState("");

  // 1. Initial Data Fetching & Multi-Account Scoping with Tier Limits
  useEffect(() => {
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
    };

    window.addEventListener("accountChanged", onAccountChanged);
    window.addEventListener("accountProfilesUpdated", onAccountChanged);

    // Load trades from RAM cache or API
    const memTrades = getTradesFromMemory();
    if (Array.isArray(memTrades) && memTrades.length > 0) {
      setTrades(memTrades);
      setLoading(false);
    }

    dedupedFetch<any[]>("/api/trades", { tags: ["trades"] })
      .then((data) => {
        if (Array.isArray(data)) {
          setTrades(data);
        }
      })
      .catch((err) => {
        console.error("Failed to load trades for notes:", err);
      })
      .finally(() => {
        setLoading(false);
      });

    return () => {
      window.removeEventListener("accountChanged", onAccountChanged);
      window.removeEventListener("accountProfilesUpdated", onAccountChanged);
    };
  }, []);

  // Sync personal notes & folders strictly for the active account (0ms cache + immediate DB sync)
  useEffect(() => {
    const localNotes = getLocalPersonalNotes(activeAccountId);
    const localFolders = getLocalNoteFolders(activeAccountId);
    setPersonalNotes(localNotes);
    setFolders(localFolders);

    let cancelled = false;
    const fetchNotesFromDb = () => {
      fetch(`/api/notes?accountId=${encodeURIComponent(activeAccountId)}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (cancelled || !data) return;
          const dbFolders: NoteFolder[] =
            Array.isArray(data.folders) && data.folders.length > 0 ? data.folders : DEFAULT_NOTE_FOLDERS;
          const dbNotes: UserPersonalNote[] = Array.isArray(data.notes) ? data.notes : [];

          // If DB has notes or custom folders, use DB as cross-device source of truth
          if (dbNotes.length > 0 || (dbFolders.length > 0 && JSON.stringify(dbFolders) !== JSON.stringify(DEFAULT_NOTE_FOLDERS))) {
            saveLocalNoteFolders(dbFolders, activeAccountId);
            saveLocalPersonalNotes(dbNotes, activeAccountId);
            setFolders(dbFolders);
            setPersonalNotes(dbNotes);
          } else if (localNotes.length > 0) {
            // Migrate any offline local notes up to DB
            syncNotesToDb(activeAccountId, localFolders, localNotes);
          }
        })
        .catch(() => {});
    };

    fetchNotesFromDb();

    const handleNotesUpdate = (e: any) => {
      if (!e.detail?.accountId || e.detail.accountId === activeAccountId) {
        setPersonalNotes(getLocalPersonalNotes(activeAccountId));
      }
    };
    window.addEventListener("personalNotesUpdated", handleNotesUpdate);
    window.addEventListener("remoteNotesChanged", fetchNotesFromDb);
    return () => {
      cancelled = true;
      window.removeEventListener("personalNotesUpdated", handleNotesUpdate);
      window.removeEventListener("remoteNotesChanged", fetchNotesFromDb);
    };
  }, [activeAccountId]);

  // 2. Strict Study Notes Feed (Isolating Study notes from Trade logs)
  const allNotes = useMemo(() => {
    const list: UnifiedNote[] = [];
    const seenIds = new Set<string>();
    const seenFingerprints = new Set<string>();

    for (const pn of personalNotes) {
      if (!pn || !pn.id || seenIds.has(pn.id)) continue;
      const fp = getNoteFingerprint(pn);
      if (seenFingerprints.has(fp)) continue;
      seenIds.add(pn.id);
      seenFingerprints.add(fp);
      list.push({
        id: pn.id,
        source: "personal",
        title: pn.title,
        content: pn.content,
        sentiment: pn.sentiment,
        date: pn.date,
        rawDate: pn.date,
        tags: pn.tags || [],
        folderId: pn.folderId || "general",
      });
    }

    // Sort descending by date
    list.sort((a, b) => {
      const timeA = new Date(a.rawDate || a.date).getTime() || 0;
      const timeB = new Date(b.rawDate || b.date).getTime() || 0;
      return timeB - timeA;
    });

    return list;
  }, [personalNotes]);

  // 3. Filtering Logic
  const filteredNotes = useMemo(() => {
    let result = [...allNotes];

    // Folder Filter
    if (selectedFolderId !== "all") {
      result = result.filter((n) => (n.folderId || "general") === selectedFolderId);
    }

    // Quick Date Range Filter
    if (quickDateRange !== "all") {
      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];

      if (quickDateRange === "today") {
        result = result.filter((n) => n.date === todayStr);
      } else if (quickDateRange === "yesterday") {
        const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
        result = result.filter((n) => n.date === yesterday);
      } else if (quickDateRange === "week") {
        const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
        result = result.filter((n) => n.date >= sevenDaysAgo);
      } else if (quickDateRange === "month") {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];
        result = result.filter((n) => n.date >= thirtyDaysAgo);
      }
    }

    // Exact Calendar Date Filter (overrides quick range if set)
    if (selectedDate) {
      result = result.filter((n) => n.date === selectedDate);
    }

    // Sentiment Filter
    if (sentimentFilter !== "all") {
      result = result.filter((n) => n.sentiment === sentimentFilter);
    }

    // Search Query
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      result = result.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          (n.symbol && n.symbol.toLowerCase().includes(q)) ||
          (n.tags && n.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }

    return result;
  }, [allNotes, selectedFolderId, quickDateRange, selectedDate, sentimentFilter, searchQuery]);

  // Counts
  const counts = useMemo(() => {
    return {
      all: allNotes.length,
      positive: allNotes.filter((n) => n.sentiment === "positive").length,
      negative: allNotes.filter((n) => n.sentiment === "negative").length,
      general: allNotes.filter((n) => n.sentiment === "general").length,
      trade: 0,
      personal: allNotes.length,
    };
  }, [allNotes]);

  // 4. Modal Handlers for Personal Note
  const [showNoteDiscardConfirm, setShowNoteDiscardConfirm] = useState(false);
  const [showFolderDiscardConfirm, setShowFolderDiscardConfirm] = useState(false);
  const [initialNoteSnapshot, setInitialNoteSnapshot] = useState({
    title: "",
    content: "",
    sentiment: "general" as NoteSentiment,
    tagInput: "",
    folderMode: "existing" as "existing" | "new",
    newFolderName: "",
  });

  const isNoteFormDirty = useMemo(() => {
    if (!isNoteModalOpen) return false;
    return (
      formTitle.trim() !== initialNoteSnapshot.title.trim() ||
      formContent.trim() !== initialNoteSnapshot.content.trim() ||
      formSentiment !== initialNoteSnapshot.sentiment ||
      formTagInput.trim() !== initialNoteSnapshot.tagInput.trim() ||
      (modalFolderMode === "new" && modalNewFolderName.trim() !== "")
    );
  }, [
    isNoteModalOpen,
    formTitle,
    formContent,
    formSentiment,
    formTagInput,
    modalFolderMode,
    modalNewFolderName,
    initialNoteSnapshot,
  ]);

  const handleRequestCloseNoteModal = useCallback(() => {
    if (isNoteFormDirty) {
      setShowNoteDiscardConfirm(true);
      return;
    }
    setIsNoteModalOpen(false);
  }, [isNoteFormDirty]);

  const isFolderFormDirty = useMemo(() => {
    if (!isFolderModalOpen) return false;
    const baseName = editingFolder ? editingFolder.name : "";
    return folderNameInput.trim() !== baseName.trim();
  }, [isFolderModalOpen, editingFolder, folderNameInput]);

  const handleRequestCloseFolderModal = useCallback(() => {
    if (isFolderFormDirty) {
      setShowFolderDiscardConfirm(true);
      return;
    }
    setIsFolderModalOpen(false);
  }, [isFolderFormDirty]);

  const isAccountReadOnly = useMemo(() => {
    if (isAccountReadOnlyForTier(activeAccountId, userTier)) return true;
    const profiles = getUserProfiles();
    const match = profiles.find((p) => p.id === activeAccountId);
    return Boolean(match?.isReadOnly);
  }, [activeAccountId, userTier]);

  const maxNotes = userTier === "basic" ? 10 : Infinity;
  const isNoteLimitReached = !isAccountReadOnly && personalNotes.length >= maxNotes;

  const lockedNoteIds = useMemo(() => {
    if (isAccountReadOnly) return new Set(personalNotes.map((n) => n.id));
    if (userTier === "basic" && personalNotes.length > 10) {
      return new Set(personalNotes.slice(10).map((n) => n.id));
    }
    return new Set<string>();
  }, [isAccountReadOnly, userTier, personalNotes]);

  const lockedFolderIds = useMemo(() => {
    if (isAccountReadOnly) return new Set(folders.map((f) => f.id));
    if (userTier === "basic" && folders.length > 2) {
      return new Set(folders.slice(2).map((f) => f.id));
    }
    return new Set<string>();
  }, [isAccountReadOnly, userTier, folders]);

  const isEditingNoteReadOnly = useMemo(() => {
    if (isAccountReadOnly) return true;
    if (!editingNoteId) return false;
    return lockedNoteIds.has(editingNoteId);
  }, [isAccountReadOnly, editingNoteId, lockedNoteIds]);

  const handleOpenAddNote = () => {
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan. Upgrade to Pro to add notes.", {
        action: {
          label: "Get Pro",
          onClick: () => {
            window.location.href = "/dashboard/settings?tab=subscription";
          },
        },
      });
      return;
    }
    if (isNoteLimitReached) {
      toast.error("Essential plan allows up to 10 study notes. Upgrade to Pro to add more.", {
        action: {
          label: "Get Pro",
          onClick: () => {
            window.location.href = "/dashboard/settings?tab=subscription";
          },
        },
      });
      return;
    }
    setEditingNoteId(null);
    setFormTitle("");
    setFormContent("");
    setFormContentHtml("");
    setFormSentiment("general");
    setFormDate(new Date().toISOString().split("T")[0]);
    setFormTagInput("");
    setFormFolderId(selectedFolderId !== "all" ? selectedFolderId : (folders[0]?.id || "general"));
    setModalFolderMode("existing");
    setModalNewFolderName("");
    setInitialNoteSnapshot({
      title: "",
      content: "",
      sentiment: "general",
      tagInput: "",
      folderMode: "existing",
      newFolderName: "",
    });
    setIsNoteModalOpen(true);
    if (typeof document !== "undefined") {
      document.querySelector("main")?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  };

  const handleOpenEditNote = (note: UserPersonalNote | UnifiedNote) => {
    const tagStr = (note.tags || []).join(", ");
    setEditingNoteId(note.id);
    setFormTitle(note.title);
    setFormContent(note.content);
    setFormContentHtml((note as UserPersonalNote).contentHtml || "");
    setFormSentiment(note.sentiment);
    setFormDate(note.date || new Date().toISOString().split("T")[0]);
    setFormTagInput(tagStr);
    setFormFolderId(note.folderId || "general");
    setModalFolderMode("existing");
    setModalNewFolderName("");
    setInitialNoteSnapshot({
      title: note.title,
      content: note.content,
      sentiment: note.sentiment,
      tagInput: tagStr,
      folderMode: "existing",
      newFolderName: "",
    });
    setIsNoteModalOpen(true);
    if (typeof document !== "undefined") {
      document.querySelector("main")?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  };

  const maxFolders = userTier === "premium" ? 40 : userTier === "pro" ? 10 : 2;
  const isFolderLimitReached = folders.length >= maxFolders;

  // Folder Operations
  const handleOpenCreateFolder = () => {
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan. Upgrade to Pro to add folders.", {
        action: {
          label: "Get Pro",
          onClick: () => {
            window.location.href = "/dashboard/settings?tab=subscription";
          },
        },
      });
      return;
    }
    if (isFolderLimitReached) {
      toast.error(
        userTier === "premium"
          ? "Fair-use cap of 40 study note folders reached."
          : userTier === "pro"
          ? "Pro plan allows up to 10 study folders. Upgrade to Premium to unlock more."
          : "Essential plan allows 2 study folders. Get Pro to unlock more.",
        userTier !== "premium"
          ? {
              action: {
                label: "Get Pro",
                onClick: () => {
                  window.location.href = "/dashboard/settings?tab=subscription";
                },
              },
            }
          : undefined
      );
      return;
    }
    setEditingFolder(null);
    setFolderNameInput("");
    setIsFolderModalOpen(true);
  };

  const handleOpenEditFolder = (f: NoteFolder) => {
    if (isAccountReadOnly || lockedFolderIds.has(f.id)) {
      toast.error(
        isAccountReadOnly
          ? "This account is read-only on your current plan. Upgrade to Pro to rename folders."
          : "Folders beyond the Essential limit (2) are read-only. Upgrade to Pro to rename them."
      );
      return;
    }
    setEditingFolder(f);
    setFolderNameInput(f.name);
    setIsFolderModalOpen(true);
  };

  const handleSaveFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan.");
      return;
    }
    const trimmed = folderNameInput.trim();
    if (!trimmed) {
      toast.error("Please enter a folder name");
      return;
    }
    if (trimmed.length > 60) {
      toast.error("Folder names are limited to 60 characters.");
      return;
    }
    if (editingFolder) {
      if (lockedFolderIds.has(editingFolder.id)) {
        toast.error("Folders beyond the Essential limit (2) are read-only.");
        return;
      }
      const updated = folders.map((f) => (f.id === editingFolder.id ? { ...f, name: trimmed } : f));
      saveLocalNoteFolders(updated, activeAccountId);
      setFolders(updated);
      syncNotesToDb(activeAccountId, updated, personalNotes);
      toast.success(`Folder renamed to "${trimmed}"`);
    } else {
      const maxFolders = userTier === "premium" ? 40 : userTier === "pro" ? 10 : 2;
      if (folders.length >= maxFolders) {
        toast.error(
          userTier === "premium"
            ? "Fair-use cap of 40 study note folders reached."
            : userTier === "pro"
            ? "Pro plan allows up to 10 study note folders. Upgrade to Premium for unlimited* folders."
            : "Essential plan allows up to 2 study note folders. Upgrade to Pro (10) or Premium (Unlimited*)."
        );
        return;
      }
      const newFolder: NoteFolder = {
        id: `folder_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: trimmed,
      };
      const updated = [...folders, newFolder];
      saveLocalNoteFolders(updated, activeAccountId);
      setFolders(updated);
      syncNotesToDb(activeAccountId, updated, personalNotes);
      setSelectedFolderId(newFolder.id);
      toast.success(`Folder "${trimmed}" created!`);
    }
    setIsFolderModalOpen(false);
    setEditingFolder(null);
    setFolderNameInput("");
  };

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  }>({ open: false, title: "", description: "", confirmLabel: "Delete", onConfirm: () => {} });

  const handleDeleteFolder = (folderId: string, folderName: string) => {
    if (isAccountReadOnly || lockedFolderIds.has(folderId)) {
      toast.error("This folder is read-only on your current plan.");
      return;
    }
    if (folders.length <= 1) {
      toast.error("At least one folder is required. You can rename it instead.");
      return;
    }
    const fallbackFolder = folders.find((f) => f.id !== folderId) || folders[0];
    setConfirmState({
      open: true,
      title: `Delete "${folderName}"?`,
      description: `Notes inside "${folderName}" will be safely moved to "${fallbackFolder.name}".`,
      confirmLabel: "Delete Folder",
      onConfirm: () => {
        const updatedFolders = folders.filter((f) => f.id !== folderId);
        saveLocalNoteFolders(updatedFolders, activeAccountId);
        setFolders(updatedFolders);

        const updatedNotes = personalNotes.map((n) =>
          (n.folderId || fallbackFolder.id) === folderId ? { ...n, folderId: fallbackFolder.id } : n
        );
        saveLocalPersonalNotes(updatedNotes, activeAccountId);
        setPersonalNotes(updatedNotes);
        syncNotesToDb(activeAccountId, updatedFolders, updatedNotes);

        if (selectedFolderId === folderId) {
          setSelectedFolderId("all");
        }
        toast.info(`Folder "${folderName}" deleted`);
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingNote) return;
    if (isAccountReadOnly) {
      toast.error("This account is read-only on your current plan. Upgrade to Pro to save notes.");
      return;
    }
    if (editingNoteId && lockedNoteIds.has(editingNoteId)) {
      toast.error("Notes beyond the Essential limit (10) are read-only. Upgrade to Pro to edit them.");
      return;
    }
    if (!editingNoteId && isNoteLimitReached) {
      toast.error("Essential plan allows up to 10 study notes. Upgrade to Pro to add more.");
      return;
    }

    if (!formTitle.trim()) {
      toast.error("Please provide a note title");
      return;
    }
    if (formTitle.trim().length > 120) {
      toast.error("Note titles are limited to 120 characters.");
      return;
    }
    if (!formContent.trim()) {
      toast.error("Please write your note content");
      return;
    }
    if (countWords(formContent) > 5000) {
      toast.error("Personal notes are limited to 5,000 words.");
      return;
    }

    setIsSubmittingNote(true);

    try {
      // Determine folder ID (either selected existing or newly typed)
      let targetFolderId = formFolderId;
      let nextFoldersForSync = folders;
      if (modalFolderMode === "new") {
        const trimmedNewName = modalNewFolderName.trim();
        if (!trimmedNewName) {
          toast.error("Please enter a name for the new folder");
          setIsSubmittingNote(false);
          return;
        }
        const existing = folders.find((f) => f.name.toLowerCase() === trimmedNewName.toLowerCase());
        if (existing) {
          targetFolderId = existing.id;
        } else {
          if (trimmedNewName.length > 60) {
            toast.error("Folder names are limited to 60 characters.");
            setIsSubmittingNote(false);
            return;
          }
          if (folders.length >= maxFolders) {
            toast.error(
              userTier === "pro"
                ? "Pro plan allows up to 10 study folders. Upgrade to Premium for more."
                : "Essential plan allows up to 2 study folders. Upgrade to Pro to add more."
            );
            setIsSubmittingNote(false);
            return;
          }
          const newFolderObj: NoteFolder = {
            id: `folder_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            name: trimmedNewName,
          };
          const nextFolders = [...folders, newFolderObj];
          saveLocalNoteFolders(nextFolders, activeAccountId);
          setFolders(nextFolders);
          nextFoldersForSync = nextFolders;
          targetFolderId = newFolderObj.id;
        }
      }

      const tags = formTagInput
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      if (editingNoteId) {
        // Update existing
        const updated = personalNotes.map((pn) =>
          pn.id === editingNoteId
            ? {
                ...pn,
                title: formTitle.trim(),
                content: formContent.trim(),
                contentHtml: formContentHtml || undefined,
                sentiment: formSentiment,
                date: formDate,
                tags,
                folderId: targetFolderId || folders[0]?.id || "new_folder",
              }
            : pn
        );
        saveLocalPersonalNotes(updated, activeAccountId);
        setPersonalNotes(updated);
        syncNotesToDb(activeAccountId, nextFoldersForSync, updated);
        toast.success("Note updated successfully");
      } else {
        // Prevent duplicate creation of the same note
        const targetFp = getNoteFingerprint({
          title: formTitle.trim(),
          content: formContent.trim(),
          date: formDate,
          sentiment: formSentiment,
        });

        const alreadyExists = personalNotes.some((pn) => getNoteFingerprint(pn) === targetFp);
        if (alreadyExists) {
          toast.info("A note with this exact content already exists for this date.");
          setIsNoteModalOpen(false);
          setIsSubmittingNote(false);
          return;
        }

        // Create new
        const newNote: UserPersonalNote = {
          id: `study_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          title: formTitle.trim(),
          content: formContent.trim(),
          contentHtml: formContentHtml || undefined,
          sentiment: formSentiment,
          date: formDate,
          createdAt: Date.now(),
          tags,
          folderId: targetFolderId || folders[0]?.id || "new_folder",
        };
        const updated = [newNote, ...personalNotes.filter((p) => p.id !== newNote.id)];
        saveLocalPersonalNotes(updated, activeAccountId);
        setPersonalNotes(updated);
        syncNotesToDb(activeAccountId, nextFoldersForSync, updated);

        addNotification({
          type: "trade_added",
          title: "Study Note Saved",
          message: `Study note "${newNote.title}" was saved.`,
        });

        toast.success("Study note saved successfully!");
      }

      setIsNoteModalOpen(false);
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleDeletePersonalNote = (id: string) => {
    if (isAccountReadOnly || lockedNoteIds.has(id)) {
      toast.error(
        isAccountReadOnly
          ? "This account is read-only on your current plan. Upgrade to Pro to delete notes."
          : "Notes beyond the Essential limit (10) are read-only on your current plan."
      );
      return;
    }
    setConfirmState({
      open: true,
      title: "Delete Study Note?",
      description: "This study note will be permanently removed from your notebook.",
      confirmLabel: "Delete Note",
      onConfirm: () => {
        const updated = personalNotes.filter((pn) => pn.id !== id);
        saveLocalPersonalNotes(updated, activeAccountId);
        setPersonalNotes(updated);
        syncNotesToDb(activeAccountId, folders, updated);
        toast.info("Study note deleted");
        setConfirmState((prev) => ({ ...prev, open: false }));
      },
    });
  };

  return (
    <div className={`space-y-2.5 sm:space-y-4 max-w-6xl mx-auto animate-in fade-in duration-300 ${isNoteModalOpen ? "pb-16 md:pb-0" : "pb-16"}`}>
      {/* Header + Folder Strip (hidden on desktop when inline notebook is open so it fits in the same viewport) */}
      <div className={isNoteModalOpen ? "md:hidden space-y-2.5 sm:space-y-4" : "space-y-2.5 sm:space-y-4"}>
      {/* ========================================================================= */}
      {/* HEADER: TITLE, SUBTITLE & "+ NEW STUDY NOTE" BUTTON                       */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 pb-2 sm:pb-3 border-b border-border/80">
        <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <HeadingTooltip tip="Organize your trading psychology notes, post-trade reflections, and strategy lessons into folders." side="bottom">
              <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Study
              </h1>
            </HeadingTooltip>
            {(userTier === "pro" || userTier === "premium") && (
              <span className="text-[11px] font-bold tracking-wider font-mono uppercase text-violet-600 dark:text-violet-400 select-none shrink-0">
                ADV
              </span>
            )}
            <span className="px-2 py-0.5 rounded-lg text-[11px] sm:text-xs font-semibold bg-secondary text-foreground border border-border flex items-center gap-1.5" suppressHydrationWarning>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{getAccountName(activeAccountId)}</span>
            </span>
            <span className="text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded-full bg-secondary border border-border text-foreground font-mono">
              {filteredNotes.length} {filteredNotes.length === 1 ? "note" : "notes"}
            </span>
          </div>

          {!isAccountReadOnly && (
            <button
              type="button"
              onClick={handleOpenAddNote}
              aria-label="New study note"
              title={isNoteLimitReached ? "Essential limit reached (10 notes) — Get Pro" : "New study note"}
              className={`sm:hidden inline-flex items-center justify-center w-8 h-8 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95 shrink-0 ${
                isNoteLimitReached
                  ? "bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400"
                  : "bg-foreground text-background hover:bg-foreground/90"
              }`}
            >
              {isNoteLimitReached ? <Lock size={14} /> : <Plus size={16} strokeWidth={2.5} />}
            </button>
          )}
        </div>

        {isAccountReadOnly ? (
          <Link
            href="/dashboard/settings?tab=subscription"
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs sm:text-sm font-bold transition-all shrink-0"
          >
            <Lock size={14} />
            <span>Read-Only Account · Upgrade</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleOpenAddNote}
            className={`hidden sm:inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs active:scale-95 shrink-0 ${
              isNoteLimitReached
                ? "bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400"
                : "bg-foreground text-background hover:bg-foreground/90"
            }`}
          >
            {isNoteLimitReached ? <Lock size={14} /> : <Plus size={15} strokeWidth={2.5} />}
            <span>{isNoteLimitReached ? "Limit Reached (10/10) · Get Pro" : "New study note"}</span>
          </button>
        )}
      </div>

      {isAccountReadOnly && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300">
          <div className="flex items-center gap-2 min-w-0">
            <Lock size={14} className="shrink-0" />
            <span className="font-medium">
              Secondary accounts are read-only on Essential. You can view your existing notes, but adding, editing, or deleting is disabled.
            </span>
          </div>
          <Link
            href="/dashboard/settings?tab=subscription"
            className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold hover:opacity-90 transition-opacity"
          >
            Upgrade
          </Link>
        </div>
      )}

      {!isAccountReadOnly && userTier === "basic" && personalNotes.length > 10 && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300">
          <div className="flex items-center gap-2 min-w-0">
            <Lock size={14} className="shrink-0" />
            <span className="font-medium">
              Essential allows 10 editable notes. Your {personalNotes.length - 10} extra note{personalNotes.length - 10 === 1 ? "" : "s"} from Pro remain visible as read-only.
            </span>
          </div>
          <Link
            href="/dashboard/settings?tab=subscription"
            className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold hover:opacity-90 transition-opacity"
          >
            Upgrade
          </Link>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FOLDERS TOP SHELF                                                         */}
      {/* ========================================================================= */}
      <div className="flex items-center gap-2 sm:gap-6 overflow-x-auto no-scrollbar py-1 sm:py-2 px-0.5 sm:px-1 border-b border-border/70">
        {/* All Folders */}
        <button
          type="button"
          onClick={() => setSelectedFolderId("all")}
          className={`group flex flex-col items-center gap-1 p-1.5 sm:p-2 rounded-xl transition-all cursor-pointer min-w-[56px] sm:min-w-[76px] ${
            selectedFolderId === "all" ? "scale-105" : "opacity-70 hover:opacity-100"
          }`}
        >
          <div
            className={`w-10 h-9 sm:w-14 sm:h-12 rounded-xl flex items-center justify-center transition-all ${
              selectedFolderId === "all"
                ? "bg-foreground text-background shadow-md ring-2 ring-foreground/20"
                : "bg-secondary text-muted-foreground group-hover:bg-secondary/80 border border-border"
            }`}
          >
            <FolderOpen size={17} className="sm:w-[22px] sm:h-[22px]" />
          </div>
          <span className={`text-[10px] sm:text-xs font-semibold text-center ${selectedFolderId === "all" ? "text-foreground font-bold" : "text-muted-foreground group-hover:text-foreground"}`}>
            All notes
          </span>
        </button>

        {/* Folders List (e.g. London, General Study, etc.) */}
        {folders.map((f) => {
          const isSelected = selectedFolderId === f.id;
          return (
            <div key={f.id} className="relative group">
              <button
                type="button"
                onClick={() => setSelectedFolderId(f.id)}
                className={`flex flex-col items-center gap-1 p-1.5 sm:p-2 rounded-xl transition-all cursor-pointer min-w-[56px] sm:min-w-[76px] ${
                  isSelected ? "scale-105" : "opacity-70 hover:opacity-100"
                }`}
              >
                <div
                  className={`w-10 h-9 sm:w-14 sm:h-12 rounded-xl flex items-center justify-center transition-all relative overflow-hidden ${
                    isSelected
                      ? "bg-foreground text-background shadow-md ring-2 ring-foreground/20"
                      : "bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 group-hover:bg-zinc-700 border border-zinc-700/60 shadow-xs"
                  }`}
                >
                  <Folder size={18} className="fill-current sm:w-[24px] sm:h-[24px]" />
                  <div className="absolute top-1 right-2 w-2.5 h-1.5 sm:w-3 sm:h-2 bg-background/80 rounded-t-xs -rotate-6 pointer-events-none" />
                </div>
                <span className={`text-[10px] sm:text-xs font-semibold text-center truncate max-w-[68px] sm:max-w-[95px] ${
                  isSelected ? "text-foreground font-bold" : "text-muted-foreground group-hover:text-foreground"
                }`}>
                  {f.name}
                </span>
              </button>

              {/* Rename/delete folder controls: hidden on read-only accounts/folders */}
              {!isAccountReadOnly && !lockedFolderIds.has(f.id) && (
                <div
                  className={`absolute -top-1.5 -right-1.5 items-center gap-0.5 bg-background border border-border rounded-lg shadow-sm p-0.5 z-10 ${
                    isSelected ? "flex sm:hidden sm:group-hover:flex" : "hidden sm:group-hover:flex"
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditFolder(f);
                    }}
                    className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Rename folder"
                  >
                    <Edit3 size={11} />
                  </button>
                  {f.id !== "general" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFolder(f.id, f.name);
                      }}
                      className="p-1 rounded hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 cursor-pointer"
                      title="Delete folder"
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* New Folder / Locked Button matching reference image */}
        <button
          type="button"
          onClick={handleOpenCreateFolder}
          title={
            isFolderLimitReached
              ? `Locked (${folders.length}/${maxFolders}) — Get Pro to unlock more folders`
              : "Create new study folder"
          }
          className={`group flex flex-col items-center gap-1 p-1.5 sm:p-2 rounded-xl transition-all cursor-pointer min-w-[56px] sm:min-w-[76px] ${
            isFolderLimitReached ? "opacity-90 hover:opacity-100" : "opacity-70 hover:opacity-100"
          }`}
        >
          <div
            className={`w-10 h-9 sm:w-14 sm:h-12 rounded-xl border-2 border-dashed flex items-center justify-center transition-colors ${
              isFolderLimitReached
                ? "border-amber-500/40 bg-amber-500/10 text-amber-500"
                : "border-border text-muted-foreground group-hover:text-foreground group-hover:border-foreground/50 bg-secondary/20"
            }`}
          >
            {isFolderLimitReached ? (
              <Lock size={16} className="sm:w-[20px] sm:h-[20px]" />
            ) : (
              <FolderPlus size={17} className="sm:w-[22px] sm:h-[22px]" />
            )}
          </div>
          <span
            className={`text-[10px] sm:text-xs font-semibold text-center ${
              isFolderLimitReached
                ? "text-amber-600 dark:text-amber-400 font-bold"
                : "text-muted-foreground group-hover:text-foreground"
            }`}
          >
            {isFolderLimitReached ? (userTier === "basic" ? "Get Pro" : "Locked") : "New folder"}
          </span>
        </button>
      </div>

      {/* Mobile Quick Folder Actions Bar (when a folder is selected on phone) */}
      {selectedFolderId !== "all" && (() => {
        const activeFolder = folders.find((f) => f.id === selectedFolderId);
        if (!activeFolder) return null;
        return (
          <div className="sm:hidden flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-secondary/40 border border-border text-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <Folder size={13} className="text-primary shrink-0" />
              <span className="font-bold text-foreground truncate">{activeFolder.name}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleOpenEditFolder(activeFolder)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-border text-[11px] font-semibold text-foreground cursor-pointer"
              >
                <Edit3 size={11} />
                <span>Rename</span>
              </button>
              {activeFolder.id !== "general" && (
                <button
                  type="button"
                  onClick={() => handleDeleteFolder(activeFolder.id, activeFolder.name)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/25 text-[11px] font-semibold text-rose-500 cursor-pointer"
                >
                  <Trash2 size={11} />
                  <span>Delete</span>
                </button>
              )}
            </div>
          </div>
        );
      })()}
      </div>

      {/* ========================================================================= */}
      {/* STUDY NOTEBOOK EDITOR (INLINE ON DESKTOP, BOTTOM SHEET ON MOBILE)         */}
      {/* ========================================================================= */}
      <StudyNotebookModal
        isOpen={isNoteModalOpen}
        onClose={handleRequestCloseNoteModal}
        editingNoteId={editingNoteId}
        formTitle={formTitle}
        setFormTitle={setFormTitle}
        formContent={formContent}
        setFormContent={setFormContent}
        formContentHtml={formContentHtml}
        setFormContentHtml={setFormContentHtml}
        formSentiment={formSentiment}
        setFormSentiment={setFormSentiment}
        formDate={formDate}
        setFormDate={setFormDate}
        formTagInput={formTagInput}
        setFormTagInput={setFormTagInput}
        formFolderId={formFolderId}
        setFormFolderId={setFormFolderId}
        modalFolderMode={modalFolderMode}
        setModalFolderMode={setModalFolderMode}
        modalNewFolderName={modalNewFolderName}
        setModalNewFolderName={setModalNewFolderName}
        folders={folders}
        folderNotes={personalNotes.filter(
          (n) => !formFolderId || (n.folderId || folders[0]?.id || "new_folder") === formFolderId
        )}
        onSelectPage={(n) => handleOpenEditNote(n as UserPersonalNote)}
        onNewPage={handleOpenAddNote}
        onSave={handleSaveNote}
        isSubmitting={isSubmittingNote}
        isReadOnly={isEditingNoteReadOnly}
        readOnlyReason={
          isAccountReadOnly
            ? "Secondary accounts are read-only on Essential"
            : "Notes beyond the Essential limit (10) are read-only"
        }
        canCreateNew={!isAccountReadOnly && !isNoteLimitReached}
      />

      <div className={isNoteModalOpen ? "md:hidden space-y-6" : "space-y-6"}>
      {/* ========================================================================= */}
      {/* COMPACT TOOLBAR: SEARCH, VIEW TOGGLE & ICON-ONLY FILTERS (ANALYTICS STYLE) */}
      {/* ========================================================================= */}
      <div className="space-y-2.5 bg-card p-2.5 sm:p-4 rounded-xl border border-border shadow-xs">
        <div className="flex items-center justify-between gap-2">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search study notes..."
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

          <div className="flex items-center gap-1.5 shrink-0">
            {/* View Layout Toggle: Minimal List vs Grid */}
            <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-secondary/80 border border-border">
              <button
                type="button"
                onClick={() => setViewLayout("minimal")}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewLayout === "minimal"
                    ? "bg-card text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title="Minimal List View"
              >
                <LayoutList size={14} />
              </button>
              <button
                type="button"
                onClick={() => setViewLayout("grid")}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewLayout === "grid"
                    ? "bg-card text-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title="Card Grid View"
              >
                <LayoutGrid size={14} />
              </button>
            </div>

            {/* Icon-only Date Filter Dropdown (matches Analytics) */}
            <MobileDropdown
              iconOnly
              hasActiveFilter={quickDateRange !== "all" || !!selectedDate}
              label="Filter by Date"
              icon={<Calendar size={14} className="text-primary shrink-0" />}
              headerTitle="Filter Date Range"
              headerSubtitle="Filter study notes by date"
              items={[
                { id: "all", label: "All Dates", isSelected: quickDateRange === "all" && !selectedDate, onSelect: () => { setQuickDateRange("all"); setSelectedDate(""); } },
                { id: "today", label: "Today", isSelected: quickDateRange === "today", onSelect: () => { setQuickDateRange("today"); setSelectedDate(""); } },
                { id: "yesterday", label: "Yesterday", isSelected: quickDateRange === "yesterday", onSelect: () => { setQuickDateRange("yesterday"); setSelectedDate(""); } },
                { id: "week", label: "Past 7 Days", isSelected: quickDateRange === "week", onSelect: () => { setQuickDateRange("week"); setSelectedDate(""); } },
                { id: "month", label: "Past 30 Days", isSelected: quickDateRange === "month", onSelect: () => { setQuickDateRange("month"); setSelectedDate(""); } },
              ]}
            />

            {/* Icon-only Sentiment Filter Dropdown (matches Analytics) */}
            <MobileDropdown
              iconOnly
              hasActiveFilter={sentimentFilter !== "all"}
              label="Filter Sentiment"
              icon={<Filter size={14} className="text-primary shrink-0" />}
              headerTitle="Filter Study Notes"
              headerSubtitle="Filter by note sentiment"
              items={[
                { id: "all", label: `All Notes (${counts.all})`, isSelected: sentimentFilter === "all", onSelect: () => setSentimentFilter("all") },
                { id: "positive", label: `Positive (${counts.positive})`, icon: <CheckCircle2 size={14} className="text-emerald-500" />, isSelected: sentimentFilter === "positive", onSelect: () => setSentimentFilter("positive") },
                { id: "negative", label: `Negative (${counts.negative})`, icon: <AlertTriangle size={14} className="text-rose-500" />, isSelected: sentimentFilter === "negative", onSelect: () => setSentimentFilter("negative") },
                { id: "general", label: `General (${counts.general})`, isSelected: sentimentFilter === "general", onSelect: () => setSentimentFilter("general") },
              ]}
            />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NOTES LIST / FEED (Minimal list view matching user image or grid)           */}
      {/* ========================================================================= */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-card border border-border animate-pulse" />
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-card rounded-2xl border border-border shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-secondary/80 border border-border flex items-center justify-center mx-auto text-muted-foreground">
            <BookOpen size={22} />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">No study notes found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {searchQuery || selectedDate || sentimentFilter !== "all"
                ? "No study notes matched your filter criteria. Try resetting filters."
                : "Record your market setups, trading strategy insights, and educational study reflections here."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAddNote}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-foreground text-background text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
          >
            <Plus size={14} />
            <span>Create study note</span>
          </button>
        </div>
      ) : viewLayout === "minimal" ? (
        /* MINIMAL LIST VIEW MATCHING media_1795437781294_5b050635.png */
        <div className="bg-card rounded-2xl border border-border divide-y divide-border/60 overflow-hidden shadow-xs">
          {filteredNotes.map((note) => {
            const folderName =
              note.folderId && note.folderId !== "general"
                ? folders.find((f) => f.id === note.folderId)?.name || note.folderId
                : null;
            const noteTags = note.tags || [];
            return (
              <div
                key={note.id}
                onClick={() => {
                  const original = personalNotes.find((p) => p.id === note.id);
                  if (original) handleOpenEditNote(original);
                }}
                className="group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0 sm:gap-4 px-3 py-2 sm:px-5 sm:py-3.5 hover:bg-secondary/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1 sm:pr-4">
                  {/* Document icon */}
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-secondary/80 dark:bg-zinc-800/80 border border-border text-foreground flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <FileText size={15} strokeWidth={2.2} className="sm:w-[17px] sm:h-[17px]" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    {/* Row 1: Title (truncated with ...) + Tags aligned with title on mobile */}
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <h4 className="text-[13px] sm:text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                          {note.title}
                        </h4>
                        {folderName && (
                          <span className="hidden sm:inline-block text-[10px] font-mono px-1.5 py-0.2 rounded bg-secondary text-muted-foreground border border-border shrink-0">
                            {folderName}
                          </span>
                        )}
                      </div>

                      {/* Mobile Top-Right Tags aligned with title */}
                      {(noteTags.length > 0 || folderName) && (
                        <div className="flex sm:hidden items-center justify-end gap-1 shrink-0 max-w-[44%]">
                          {noteTags.slice(0, 2).map((tag, tIdx) => (
                            <span
                              key={tIdx}
                              className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-secondary/90 text-muted-foreground border border-border truncate max-w-[68px]"
                            >
                              #{tag}
                            </span>
                          ))}
                          {noteTags.length > 2 && (
                            <span className="text-[9px] font-mono text-muted-foreground shrink-0">
                              +{noteTags.length - 2}
                            </span>
                          )}
                          {noteTags.length === 0 && folderName && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-secondary/90 text-muted-foreground border border-border truncate max-w-[84px]">
                              {folderName}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Row 2: Description (truncated with ...) + Date & Words aligned with description on mobile */}
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <p className="text-[11px] sm:text-xs text-muted-foreground truncate font-normal min-w-0 flex-1">
                        {note.content}
                      </p>
                      <div className="flex sm:hidden items-center gap-2 shrink-0 text-[10px] text-muted-foreground/80 font-mono">
                        <span className="whitespace-nowrap">{formatStudyDate(note.date)}</span>
                        <span className="whitespace-nowrap">{countWords(note.content)}w</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Desktop right-aligned Date, Word count & Hover Actions */}
                <div className="hidden sm:flex items-center gap-7 shrink-0 text-xs text-muted-foreground font-mono">
                  <span className="whitespace-nowrap">{formatStudyDate(note.date)}</span>
                  <span className="w-20 text-right whitespace-nowrap">{countWords(note.content)} words</span>

                  {/* Actions on hover (desktop) */}
                  {lockedNoteIds.has(note.id) ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-[10px] font-semibold">
                      <Lock size={10} />
                      <span>Read-Only</span>
                    </span>
                  ) : (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const original = personalNotes.find((p) => p.id === note.id);
                          if (original) handleOpenEditNote(original);
                        }}
                        className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                        title="Edit note"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePersonalNote(note.id);
                        }}
                        className="p-1 rounded text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                        title="Delete note"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* CARD GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotes.map((note) => {
            const isPos = note.sentiment === "positive";
            const isNeg = note.sentiment === "negative";

            return (
              <motion.div
                key={note.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`group relative rounded-xl border p-4 shadow-xs transition-all flex flex-col justify-between ${
                  isPos
                    ? "border-emerald-500/20 bg-card hover:border-emerald-500/40 hover:shadow-md"
                    : isNeg
                    ? "border-rose-500/20 bg-card hover:border-rose-500/40 hover:shadow-md"
                    : "border-border bg-card hover:border-foreground/30 hover:shadow-md"
                }`}
              >
                <div className="space-y-2.5">
                  {/* Card Header: Source Badge + Title + Date */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                          Study Note
                        </span>

                        {isPos && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                            <CheckCircle2 size={10} />
                            <span>Positive</span>
                          </span>
                        )}
                        {isNeg && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20">
                            <AlertTriangle size={10} />
                            <span>Negative / Lesson</span>
                          </span>
                        )}

                        <span className="text-[11px] font-mono text-muted-foreground">
                          {note.date || "Recent"}
                        </span>

                        <span className="text-[10px] font-mono text-muted-foreground bg-secondary/80 border border-border px-1.5 py-0.5 rounded flex items-center gap-1">
                          <Folder size={10} className="text-primary" />
                          <span>{folders.find((f) => f.id === note.folderId)?.name || "General Study"}</span>
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-foreground leading-snug line-clamp-1">
                        {note.title}
                      </h3>
                    </div>

                    {/* Action Buttons: Edit & Delete */}
                    {lockedNoteIds.has(note.id) ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-[10px] font-semibold shrink-0">
                        <Lock size={10} />
                        <span>Read-Only</span>
                      </span>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => {
                            const original = personalNotes.find((p) => p.id === note.id);
                            if (original) handleOpenEditNote(original);
                          }}
                          className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                          title="Edit note"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePersonalNote(note.id)}
                          className="p-1 rounded text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Delete note"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Note Body Content */}
                  <div className="p-3 rounded-lg bg-secondary/30 border border-border/50 text-xs sm:text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed font-sans">
                    {note.content}
                  </div>

                  {/* Tags */}
                  {note.tags && note.tags.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {note.tags.map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="text-[10px] font-mono text-muted-foreground bg-secondary/80 border border-border px-2 py-0.5 rounded-md flex items-center gap-1"
                        >
                          <Tag size={9} />
                          <span>{tag}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
      </div>

      {/* ========================================================================= */}
      {/* CREATE / RENAME FOLDER SHEET / MODAL                                      */}
      {/* ========================================================================= */}
      <ResponsiveFormSheet
        isOpen={isFolderModalOpen}
        onClose={handleRequestCloseFolderModal}
        title={
          <span className="flex items-center gap-1.5">
            <Folder size={16} className="text-primary" />
            <span>{editingFolder ? "Rename Folder" : "New Study Folder"}</span>
          </span>
        }
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[110]"
        closeAriaLabel="Close folder form"
        footer={
          <div className="px-4 sm:px-6 py-3 border-t border-border bg-card flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRequestCloseFolderModal}
              className="px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-xs font-semibold text-foreground transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="study-folder-form"
              className="px-4 py-2 rounded-xl bg-foreground text-background text-xs font-bold hover:bg-foreground/90 shadow-xs transition-all active:scale-[0.98] cursor-pointer"
            >
              {editingFolder ? "Rename" : "Create"}
            </button>
          </div>
        }
      >
        <form id="study-folder-form" onSubmit={handleSaveFolder} className="p-4 sm:p-5 space-y-3.5 text-xs">
          <div className="space-y-1.5">
            <label className="font-bold text-foreground block">Folder Name</label>
            <input
              type="text"
              placeholder="e.g. Risk Management, Setups..."
              maxLength={60}
              value={folderNameInput}
              onChange={(e) => setFolderNameInput(e.target.value)}
              className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2.5 text-xs outline-none focus:border-foreground transition-colors"
              required
            />
          </div>
        </form>
      </ResponsiveFormSheet>

      <SiteConfirmModal
        open={showNoteDiscardConfirm}
        title="Discard Unsaved Note?"
        description="You have unsaved changes in this study note. Do you really want to discard them?"
        confirmLabel="Discard Note"
        cancelLabel="Keep Editing"
        tone="warning"
        onConfirm={() => {
          setShowNoteDiscardConfirm(false);
          setIsNoteModalOpen(false);
        }}
        onCancel={() => setShowNoteDiscardConfirm(false)}
      />

      <SiteConfirmModal
        open={showFolderDiscardConfirm}
        title="Discard Folder Changes?"
        description="You have unsaved folder changes. Do you really want to discard them?"
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
        tone="warning"
        onConfirm={() => {
          setShowFolderDiscardConfirm(false);
          setIsFolderModalOpen(false);
        }}
        onCancel={() => setShowFolderDiscardConfirm(false)}
      />

      <SiteConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        tone="danger"
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
