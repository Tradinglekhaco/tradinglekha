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

const STORAGE_KEY_PERSONAL_NOTES = "tradinglekha_user_notes";

function getLocalPersonalNotes(): UserPersonalNote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PERSONAL_NOTES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalPersonalNotes(notes: UserPersonalNote[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_PERSONAL_NOTES, JSON.stringify(notes));
    window.dispatchEvent(new CustomEvent("personalNotesUpdated", { detail: notes }));
  } catch (err) {
    console.error("Failed to save personal notes:", err);
  }
}

export default function NotesPage() {
  const [personalNotes, setPersonalNotes] = useState<UserPersonalNote[]>([]);
  const [trades, setTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDate, setSelectedDate] = useState<string>(""); // YYYY-MM-DD
  const [quickDateRange, setQuickDateRange] = useState<"all" | "today" | "yesterday" | "week" | "month">("all");
  const [sentimentFilter, setSentimentFilter] = useState<"all" | "positive" | "negative" | "general">("all");
  const [sourceFilter, setSourceFilter] = useState<NoteSource>("all");

  // Modal / Drawer state for creating / editing personal note
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formSentiment, setFormSentiment] = useState<NoteSentiment>("general");
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [formTagInput, setFormTagInput] = useState("");

  // 1. Initial Data Fetching
  useEffect(() => {
    setPersonalNotes(getLocalPersonalNotes());

    const handleNotesUpdate = () => {
      setPersonalNotes(getLocalPersonalNotes());
    };
    window.addEventListener("personalNotesUpdated", handleNotesUpdate);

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
      window.removeEventListener("personalNotesUpdated", handleNotesUpdate);
    };
  }, []);

  // 2. Aggregate Trade Notes & Personal Notes into a Unified Feed
  const allNotes = useMemo(() => {
    const list: UnifiedNote[] = [];

    // Personal notes
    for (const pn of personalNotes) {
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

    // Trade notes
    for (const t of trades) {
      const opened = t.openedAt || t.entryTime || t.createdAt || "";
      const dateFormatted = opened ? new Date(opened).toISOString().split("T")[0] : "";
      const pnl = Number(t.realizedPnl ?? t.pnl ?? 0);
      const isWin = pnl >= 0;

      // Primary entry reason / general note
      const mainNote = t.notes || t.entryReason;
      if (mainNote && typeof mainNote === "string" && mainNote.trim().length > 0) {
        list.push({
          id: `trade-main-${t.id}`,
          source: "trade",
          title: `${t.symbol || "Trade"} (${t.side || "Trade"}) Note`,
          content: mainNote.trim(),
          sentiment: isWin ? "positive" : "negative",
          date: dateFormatted,
          rawDate: opened,
          tradeId: t.id,
          symbol: t.symbol,
          side: t.side,
          pnl,
          currency: t.currency || "INR",
          accountCategory: t.accountCategory || t.accountId,
          accountName: t.accountName || "Journal",
          tags: [t.setup || "General Setup", t.timeframe || "Intraday"].filter(Boolean),
        });
      }

      // Explicit positive notes ("What went well")
      if (t.positiveNotes && typeof t.positiveNotes === "string" && t.positiveNotes.trim().length > 0) {
        list.push({
          id: `trade-pos-${t.id}`,
          source: "trade",
          title: `${t.symbol || "Trade"} — What Went Well`,
          content: t.positiveNotes.trim(),
          sentiment: "positive",
          date: dateFormatted,
          rawDate: opened,
          tradeId: t.id,
          symbol: t.symbol,
          side: t.side,
          pnl,
          currency: t.currency || "INR",
          accountCategory: t.accountCategory || t.accountId,
          accountName: t.accountName || "Journal",
          tags: ["Winning Habit", t.setup || "Strategy"].filter(Boolean),
        });
      }

      // Explicit negative notes / lessons learned
      const negContent = t.negativeNotes || t.lessonLearned;
      if (negContent && typeof negContent === "string" && negContent.trim().length > 0) {
        list.push({
          id: `trade-neg-${t.id}`,
          source: "trade",
          title: `${t.symbol || "Trade"} — Reflection & Lesson`,
          content: negContent.trim(),
          sentiment: "negative",
          date: dateFormatted,
          rawDate: opened,
          tradeId: t.id,
          symbol: t.symbol,
          side: t.side,
          pnl,
          currency: t.currency || "INR",
          accountCategory: t.accountCategory || t.accountId,
          accountName: t.accountName || "Journal",
          tags: ["Lesson Learned", t.emotion || "Discipline"].filter(Boolean),
        });
      }
    }

    // Sort descending by date
    list.sort((a, b) => {
      const timeA = new Date(a.rawDate || a.date).getTime() || 0;
      const timeB = new Date(b.rawDate || b.date).getTime() || 0;
      return timeB - timeA;
    });

    return list;
  }, [personalNotes, trades]);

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

    // Source Filter
    if (sourceFilter !== "all") {
      result = result.filter((n) => n.source === sourceFilter);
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
  }, [allNotes, quickDateRange, selectedDate, sentimentFilter, sourceFilter, searchQuery]);

  // Counts
  const counts = useMemo(() => {
    return {
      all: allNotes.length,
      positive: allNotes.filter((n) => n.sentiment === "positive").length,
      negative: allNotes.filter((n) => n.sentiment === "negative").length,
      general: allNotes.filter((n) => n.sentiment === "general").length,
      trade: allNotes.filter((n) => n.source === "trade").length,
      personal: allNotes.filter((n) => n.source === "personal").length,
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
    if (!formTitle.trim()) {
      toast.error("Please provide a note title");
      return;
    }
    if (!formContent.trim()) {
      toast.error("Please write your note content");
      return;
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
              sentiment: formSentiment,
              date: formDate,
              tags,
            }
          : pn
      );
      saveLocalPersonalNotes(updated);
      setPersonalNotes(updated);
      toast.success("Note updated successfully");
    } else {
      // Create new
      const newNote: UserPersonalNote = {
        id: `pnote_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        title: formTitle.trim(),
        content: formContent.trim(),
        sentiment: formSentiment,
        date: formDate,
        createdAt: Date.now(),
        tags,
      };
      const updated = [newNote, ...personalNotes];
      saveLocalPersonalNotes(updated);
      setPersonalNotes(updated);

      addNotification({
        type: "trade_added",
        title: "Note Created",
        message: `Personal note "${newNote.title}" was saved.`,
      });

      toast.success("Personal note created successfully!");
    }

    setIsNoteModalOpen(false);
  };

  const handleDeletePersonalNote = (id: string) => {
    if (confirm("Are you sure you want to delete this note?")) {
      const updated = personalNotes.filter((pn) => pn.id !== id);
      saveLocalPersonalNotes(updated);
      setPersonalNotes(updated);
      toast.info("Note deleted");
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16 animate-in fade-in duration-300">
      {/* ========================================================================= */}
      {/* HEADER: TITLE, SUBTITLE & "+ NEW NOTE" BUTTON                             */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/80">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Trading Notes
            </h1>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-secondary border border-border text-foreground">
              {filteredNotes.length} notes
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            All your trade reflections, entry thesis, lessons, and personal notes in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddNote}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground text-background hover:bg-foreground/90 text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Add personal note</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TOOLBAR: SEARCH, CALENDAR DATE PICKER, QUICK DATES, SENTIMENT & SOURCE    */}
      {/* ========================================================================= */}
      <div className="space-y-3 bg-card p-4 sm:p-5 rounded-2xl border border-border shadow-xs">
        {/* Top Controls Row: Search + Calendar Date Picker */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search notes by keyword, symbol, or tag..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-secondary/50 border border-border rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm outline-none focus:border-foreground transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Calendar Exact Date Picker */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-secondary/40 text-xs text-muted-foreground">
              <Calendar size={14} className="text-primary shrink-0" />
              <span className="font-semibold text-foreground">Date:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setQuickDateRange("all");
                }}
                className="bg-transparent text-xs font-mono font-semibold text-foreground outline-none cursor-pointer"
              />
              {selectedDate && (
                <button
                  type="button"
                  onClick={() => setSelectedDate("")}
                  className="p-0.5 rounded text-muted-foreground hover:text-foreground ml-1"
                  title="Clear date filter"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Controls Row: Quick Dates + Sentiment Filter + Source Filter */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 pt-2 border-t border-border/60">
          {/* Quick Date Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-auto pb-1 sm:pb-0">
            {(
              [
                { id: "all", label: "All dates" },
                { id: "today", label: "Today" },
                { id: "yesterday", label: "Yesterday" },
                { id: "week", label: "Past 7 days" },
                { id: "month", label: "Past 30 days" },
              ] as const
            ).map((range) => {
              const isActive = quickDateRange === range.id && !selectedDate;
              return (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => {
                    setQuickDateRange(range.id);
                    setSelectedDate("");
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-foreground text-background shadow-xs font-bold"
                      : "bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {range.label}
                </button>
              );
            })}
          </div>

          {/* Sentiment Filter: Positive (Wins) vs Negative (Lessons) vs All */}
          <div className="flex items-center gap-2 flex-wrap">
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
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  sentimentFilter === "positive"
                    ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 font-bold"
                    : "text-muted-foreground hover:text-emerald-500"
                }`}
              >
                <CheckCircle2 size={12} className="text-emerald-500" />
                <span>Positive ({counts.positive})</span>
              </button>
              <button
                type="button"
                onClick={() => setSentimentFilter("negative")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  sentimentFilter === "negative"
                    ? "bg-rose-500/10 text-rose-500 border border-rose-500/30 font-bold"
                    : "text-muted-foreground hover:text-rose-500"
                }`}
              >
                <AlertTriangle size={12} className="text-rose-500" />
                <span>Negative ({counts.negative})</span>
              </button>
            </div>

            {/* Source Pill Filter: All vs Trade vs Personal */}
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as any)}
              className="bg-secondary/60 border border-border rounded-xl px-2.5 py-1.5 text-xs font-semibold text-foreground outline-none cursor-pointer"
            >
              <option value="all" className="bg-card text-foreground">All sources</option>
              <option value="trade" className="bg-card text-foreground">Trade notes only</option>
              <option value="personal" className="bg-card text-foreground">Personal notes only</option>
            </select>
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
        <div className="py-20 text-center space-y-3 bg-card rounded-2xl border border-border shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-secondary/80 border border-border flex items-center justify-center mx-auto text-muted-foreground">
            <FileText size={22} />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">No notes found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {searchQuery || selectedDate || sentimentFilter !== "all" || sourceFilter !== "all"
                ? "No notes matched your selected filter criteria. Try resetting filters."
                : "When you log trade execution reasons or write personal notes, they will appear here."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAddNote}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-foreground text-background text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            <Plus size={14} />
            <span>Create your first note</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotes.map((note) => {
            const isTrade = note.source === "trade";
            const isPos = note.sentiment === "positive";
            const isNeg = note.sentiment === "negative";

            return (
              <motion.div
                key={note.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`group relative rounded-2xl border p-5 shadow-xs transition-all flex flex-col justify-between ${
                  isPos
                    ? "border-emerald-500/20 bg-card hover:border-emerald-500/40 hover:shadow-md"
                    : isNeg
                    ? "border-rose-500/20 bg-card hover:border-rose-500/40 hover:shadow-md"
                    : "border-border bg-card hover:border-foreground/30 hover:shadow-md"
                }`}
              >
                <div className="space-y-3">
                  {/* Card Header: Source Badge + Title + Date */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isTrade ? (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
                            Trade Note
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-500 border border-purple-500/20">
                            Personal Note
                          </span>
                        )}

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

                    {/* Trade PnL or Personal Note Actions */}
                    {isTrade ? (
                      note.pnl !== undefined && (
                        <span
                          className={`font-mono font-extrabold text-xs whitespace-nowrap px-2 py-0.5 rounded-lg border shrink-0 ${
                            note.pnl >= 0
                              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                              : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                          }`}
                        >
                          {formatNetPnl(note.pnl, note.currency || "INR")}
                        </span>
                      )
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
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
                          onClick={() => handleDeletePersonalNote(note.id)}
                          className="p-1 rounded text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Delete note"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Note Body Content */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border/50 text-xs sm:text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed font-sans">
                    {note.content}
                  </div>

                  {/* Tags */}
                  {note.tags && note.tags.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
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

                {/* Footer Link if trade note */}
                {isTrade && note.tradeId && (
                  <div className="pt-3 mt-3 border-t border-border/60 flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {note.symbol} • {note.accountName || "Account"}
                    </span>
                    <Link
                      href={`/dashboard/journal?trade=${note.tradeId}&account=${note.accountCategory || "profile_1"}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <span>View trade in journal</span>
                      <ArrowUpRight size={12} />
                    </Link>
                  </div>
                )}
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
                {editingNoteId ? "Edit Personal Note" : "Create Personal Note"}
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
                  className="px-4 py-2 rounded-xl bg-foreground text-background font-bold hover:bg-foreground/90 shadow-xs"
                >
                  {editingNoteId ? "Save Changes" : "Create Note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
