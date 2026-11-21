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
  Sparkles,
  Tag,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { dedupedFetch, getTradesFromMemory } from "@/lib/client-cache";
import { formatNetPnl } from "@/lib/utils";
import { addNotification } from "@/lib/notifications";
import { filterTradesByAccount, getAccountName, getUserProfiles } from "@/lib/trade-accounts";

export type NoteSentiment = "positive" | "negative" | "general";
export type NoteSource = "all" | "trade" | "personal";

export interface UserPersonalNote {
  id: string;
  title: string;
  content: string;
  sentiment: NoteSentiment;
  date: string; // YYYY-MM-DD
  createdAt: number;
  tags?: string[];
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
}

function getNoteFingerprint(n: { title?: string; content?: string; date?: string; sentiment?: string }): string {
  const t = (n.title || "").trim().toLowerCase();
  const c = (n.content || "").trim().toLowerCase();
  const d = (n.date || "").trim();
  const s = (n.sentiment || "").trim();
  return `${t}:::${c}:::${d}:::${s}`;
}

function getLocalPersonalNotes(accountId: string = "profile_1"): UserPersonalNote[] {
  if (typeof window === "undefined") return [];
  try {
    const scopedKey = `tradinglekha_user_notes_${accountId}`;
    const raw = localStorage.getItem(scopedKey);
    let items: any[] = [];
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) items = parsed;
    }
    // Fallback for profile_1 to legacy key only if scoped key is empty
    if (items.length === 0 && accountId === "profile_1") {
      const legacyRaw = localStorage.getItem("tradinglekha_user_notes");
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        if (Array.isArray(parsed)) items = parsed;
      }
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
    const scopedKey = `tradinglekha_user_notes_${accountId}`;
    localStorage.setItem(scopedKey, JSON.stringify(deduped));
    if (accountId === "profile_1") {
      localStorage.setItem("tradinglekha_user_notes", JSON.stringify(deduped));
    }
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
  const [formSentiment, setFormSentiment] = useState<NoteSentiment>("general");
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [formTagInput, setFormTagInput] = useState("");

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

  // Sync personal notes strictly for the active account
  useEffect(() => {
    setPersonalNotes(getLocalPersonalNotes(activeAccountId));

    const handleNotesUpdate = (e: any) => {
      if (!e.detail?.accountId || e.detail.accountId === activeAccountId) {
        setPersonalNotes(getLocalPersonalNotes(activeAccountId));
      }
    };
    window.addEventListener("personalNotesUpdated", handleNotesUpdate);
    return () => {
      window.removeEventListener("personalNotesUpdated", handleNotesUpdate);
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
  }, [allNotes, quickDateRange, selectedDate, sentimentFilter, searchQuery]);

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
  const handleOpenAddNote = () => {
    setEditingNoteId(null);
    setFormTitle("");
    setFormContent("");
    setFormSentiment("general");
    setFormDate(new Date().toISOString().split("T")[0]);
    setFormTagInput("");
    setIsNoteModalOpen(true);
  };

  const handleOpenEditNote = (note: UserPersonalNote) => {
    setEditingNoteId(note.id);
    setFormTitle(note.title);
    setFormContent(note.content);
    setFormSentiment(note.sentiment);
    setFormDate(note.date || new Date().toISOString().split("T")[0]);
    setFormTagInput((note.tags || []).join(", "));
    setIsNoteModalOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingNote) return;

    if (!formTitle.trim()) {
      toast.error("Please provide a note title");
      return;
    }
    if (!formContent.trim()) {
      toast.error("Please write your note content");
      return;
    }

    setIsSubmittingNote(true);

    try {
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
                sentiment: formSentiment,
                date: formDate,
                tags,
              }
            : pn
        );
        saveLocalPersonalNotes(updated, activeAccountId);
        setPersonalNotes(updated);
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
          sentiment: formSentiment,
          date: formDate,
          createdAt: Date.now(),
          tags,
        };
        const updated = [newNote, ...personalNotes.filter((p) => p.id !== newNote.id)];
        saveLocalPersonalNotes(updated, activeAccountId);
        setPersonalNotes(updated);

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
    if (confirm("Are you sure you want to delete this study note?")) {
      const updated = personalNotes.filter((pn) => pn.id !== id);
      saveLocalPersonalNotes(updated, activeAccountId);
      setPersonalNotes(updated);
      toast.info("Study note deleted");
    }
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto pb-16 animate-in fade-in duration-300">
      {/* ========================================================================= */}
      {/* HEADER: TITLE, SUBTITLE & "+ NEW STUDY NOTE" BUTTON                       */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Study
            </h1>
            <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-secondary text-foreground border border-border flex items-center gap-1.5" suppressHydrationWarning>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{getAccountName(activeAccountId)}</span>
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-secondary border border-border text-foreground font-mono">
              {filteredNotes.length} {filteredNotes.length === 1 ? "note" : "notes"}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Personal strategy research, trade setups, and market study notebook.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddNote}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs active:scale-95 w-full sm:w-auto shrink-0"
        >
          <Plus size={15} strokeWidth={2.5} />
          <span>New study note</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* COMPACT TOOLBAR: SEARCH, DATE DROPDOWN & SENTIMENT FILTERS                */}
      {/* ========================================================================= */}
      <div className="space-y-2.5 bg-card p-3 sm:p-4 rounded-xl border border-border shadow-xs">
        {/* Top Controls Row: Search + Compact Calendar Date Dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search study notes by keyword or tag..."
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

          {/* Compact Calendar Date Dropdown */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsDateFilterOpen(!isDateFilterOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-secondary/50 hover:bg-secondary/80 text-xs font-semibold text-foreground transition-colors cursor-pointer"
              title="Filter by Date"
            >
              <Calendar size={13} className="text-primary shrink-0" />
              <span className="max-w-[110px] truncate">
                {selectedDate
                  ? selectedDate
                  : quickDateRange === "all"
                  ? "All dates"
                  : quickDateRange === "today"
                  ? "Today"
                  : quickDateRange === "yesterday"
                  ? "Yesterday"
                  : quickDateRange === "week"
                  ? "Past 7 days"
                  : "Past 30 days"}
              </span>
              <ChevronDown size={11} className="text-muted-foreground ml-0.5" />
            </button>

            {isDateFilterOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsDateFilterOpen(false)} />
                <div className="absolute right-0 mt-1.5 w-60 bg-card border border-border rounded-xl shadow-xl z-50 p-2.5 space-y-2 text-xs animate-in fade-in zoom-in-95 duration-150">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block px-1 pb-1 border-b border-border">
                    Filter by Date
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { id: "all", label: "All dates" },
                      { id: "today", label: "Today" },
                      { id: "yesterday", label: "Yesterday" },
                      { id: "week", label: "Past 7 days" },
                      { id: "month", label: "Past 30 days" },
                    ].map((range) => (
                      <button
                        key={range.id}
                        type="button"
                        onClick={() => {
                          setQuickDateRange(range.id as any);
                          setSelectedDate("");
                          setIsDateFilterOpen(false);
                        }}
                        className={`px-2 py-1.5 rounded-lg text-left font-medium transition-colors cursor-pointer ${
                          quickDateRange === range.id && !selectedDate
                            ? "bg-primary text-primary-foreground font-semibold"
                            : "hover:bg-secondary text-foreground"
                        }`}
                      >
                        {range.label}
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-border space-y-1">
                    <span className="text-[10px] font-semibold text-muted-foreground block px-1">
                      Exact Calendar Date
                    </span>
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-secondary/50 rounded-lg border border-border">
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => {
                          setSelectedDate(e.target.value);
                          setQuickDateRange("all");
                          setIsDateFilterOpen(false);
                        }}
                        className="bg-transparent text-xs font-mono outline-none w-full text-foreground cursor-pointer"
                      />
                    </div>
                    {selectedDate && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDate("");
                          setQuickDateRange("all");
                          setIsDateFilterOpen(false);
                        }}
                        className="w-full text-center text-[11px] text-rose-500 hover:underline pt-1 cursor-pointer"
                      >
                        Clear Date Filter
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Sentiment Filter Toggle: All vs Positive vs Negative vs General */}
        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-border/50">
          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-secondary/80 border border-border">
            <button
              type="button"
              onClick={() => setSentimentFilter("all")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                sentimentFilter === "all"
                  ? "bg-card text-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => setSentimentFilter("positive")}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                sentimentFilter === "positive"
                  ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 font-bold"
                  : "text-muted-foreground hover:text-emerald-500"
              }`}
            >
              <CheckCircle2 size={11} className="text-emerald-500" />
              <span>Positive ({counts.positive})</span>
            </button>
            <button
              type="button"
              onClick={() => setSentimentFilter("negative")}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                sentimentFilter === "negative"
                  ? "bg-rose-500/10 text-rose-500 border border-rose-500/30 font-bold"
                  : "text-muted-foreground hover:text-rose-500"
              }`}
            >
              <AlertTriangle size={11} className="text-rose-500" />
              <span>Negative ({counts.negative})</span>
            </button>
            <button
              type="button"
              onClick={() => setSentimentFilter("general")}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                sentimentFilter === "general"
                  ? "bg-card text-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>General ({counts.general})</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NOTES GRID / FEED                                                         */}
      {/* ========================================================================= */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-card border border-border animate-pulse p-5" />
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
      ) : (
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
                      </div>

                      <h3 className="font-bold text-sm text-foreground leading-snug line-clamp-1">
                        {note.title}
                      </h3>
                    </div>

                    {/* Action Buttons: Edit & Delete */}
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

      {/* ========================================================================= */}
      {/* CREATE / EDIT PERSONAL NOTE MODAL                                         */}
      {/* ========================================================================= */}
      {isNoteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            onClick={() => setIsNoteModalOpen(false)}
            className="fixed inset-0 bg-background/80 backdrop-blur-xs transition-opacity"
          />

          {/* Modal Content */}
          <div className="relative w-full max-w-lg bg-card rounded-2xl border border-border p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h2 className="text-base font-bold text-foreground">
                {editingNoteId ? "Edit Study Note" : "Create Study Note"}
              </h2>
              <button
                type="button"
                onClick={() => setIsNoteModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="space-y-4 text-xs">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="font-bold text-foreground block">Note Title</label>
                <input
                  type="text"
                  placeholder="e.g. Nifty Open Gap Strategy Reflection..."
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-foreground transition-colors"
                  required
                />
              </div>

              {/* Sentiment & Date Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-foreground block">Reflection Type</label>
                  <select
                    value={formSentiment}
                    onChange={(e) => setFormSentiment(e.target.value as any)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-foreground cursor-pointer"
                  >
                    <option value="general" className="bg-card text-foreground">General Insight</option>
                    <option value="positive" className="bg-card text-foreground">Positive / Winning Habit</option>
                    <option value="negative" className="bg-card text-foreground">Negative / Mistake to Avoid</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-foreground block">Date</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-foreground cursor-pointer"
                    required
                  />
                </div>
              </div>

              {/* Content Body */}
              <div className="space-y-1.5">
                <label className="font-bold text-foreground block">Note Details</label>
                <textarea
                  rows={5}
                  placeholder="Record your observations, emotional state, rules, or strategy checklist..."
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  className="w-full bg-secondary/50 border border-border rounded-xl p-3 text-xs outline-none focus:border-foreground transition-colors resize-none leading-relaxed"
                  required
                />
              </div>

              {/* Tags */}
              <div className="space-y-1.5">
                <label className="font-bold text-foreground block">Tags (comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Psychology, Discipline, BankNifty"
                  value={formTagInput}
                  onChange={(e) => setFormTagInput(e.target.value)}
                  className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-foreground transition-colors"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsNoteModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border bg-card hover:bg-secondary font-semibold text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingNote}
                  className="px-4 py-2 rounded-xl bg-foreground text-background font-bold hover:bg-foreground/90 shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmittingNote ? "Saving..." : editingNoteId ? "Save Changes" : "Create Note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
