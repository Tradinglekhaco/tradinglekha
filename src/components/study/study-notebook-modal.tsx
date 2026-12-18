"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  Folder,
  FileText,
  ChevronDown,
  Check,
} from "lucide-react";

export type NotebookSentiment = "positive" | "negative" | "general";

export interface NotebookFolderItem {
  id: string;
  name: string;
}

export interface NotebookPageItem {
  id: string;
  title: string;
  content: string;
  contentHtml?: string;
  sentiment: NotebookSentiment;
  date: string;
  createdAt?: number;
  tags?: string[];
  folderId?: string;
}

interface StudyNotebookModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingNoteId: string | null;
  formTitle: string;
  setFormTitle: (v: string) => void;
  formContent: string;
  setFormContent: (v: string) => void;
  formContentHtml: string;
  setFormContentHtml: (v: string) => void;
  formSentiment: NotebookSentiment;
  setFormSentiment: (v: NotebookSentiment) => void;
  formDate: string;
  setFormDate: (v: string) => void;
  formTagInput: string;
  setFormTagInput: (v: string) => void;
  formFolderId: string;
  setFormFolderId: (v: string) => void;
  modalFolderMode: "existing" | "new";
  setModalFolderMode: (v: "existing" | "new") => void;
  modalNewFolderName: string;
  setModalNewFolderName: (v: string) => void;
  folders: NotebookFolderItem[];
  folderNotes: NotebookPageItem[];
  onSelectPage: (note: NotebookPageItem) => void;
  onNewPage: () => void;
  onSave: (e: React.FormEvent) => void;
  isSubmitting: boolean;
  isReadOnly?: boolean;
  readOnlyReason?: string;
  canCreateNew?: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function plainTextToHtml(text: string): string {
  if (!text) return "";
  return text
    .split(/\n/)
    .map((line) => (line.trim() === "" ? "<p><br/></p>" : `<p>${escapeHtml(line)}</p>`))
    .join("");
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function StudyNotebookModal({
  isOpen,
  onClose,
  editingNoteId,
  formTitle,
  setFormTitle,
  formContent,
  setFormContent,
  formContentHtml,
  setFormContentHtml,
  formSentiment,
  setFormSentiment,
  formDate,
  setFormDate,
  formTagInput,
  setFormTagInput,
  formFolderId,
  setFormFolderId,
  modalFolderMode,
  setModalFolderMode,
  modalNewFolderName,
  setModalNewFolderName,
  folders,
  folderNotes,
  onSelectPage,
  onNewPage,
  onSave,
  isSubmitting,
  isReadOnly = false,
  readOnlyReason,
  canCreateNew = true,
}: StudyNotebookModalProps) {
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobilePages, setShowMobilePages] = useState(false);
  const [showMetaBar, setShowMetaBar] = useState(false);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastLoadedKeyRef = useRef<string>("");

  useEffect(() => {
    setMounted(true);
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, []);

  // Lock body scroll only on mobile bottom-sheet
  useEffect(() => {
    if (!isOpen || !isMobile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, isMobile, onClose]);

  // Sync incoming note HTML into contentEditable when switching notes or opening modal
  useEffect(() => {
    if (!isOpen) {
      lastLoadedKeyRef.current = "";
      return;
    }
    const key = `${editingNoteId || "new"}`;
    if (editorRef.current && lastLoadedKeyRef.current !== key) {
      const initialHtml = formContentHtml || plainTextToHtml(formContent);
      editorRef.current.innerHTML = initialHtml;
      lastLoadedKeyRef.current = key;
    }
  }, [isOpen, editingNoteId, formContentHtml, formContent]);

  const handleEditorInput = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const text = (editorRef.current.innerText || "").replace(/\u00A0/g, " ").trim();
    setFormContentHtml(html);
    setFormContent(text);
  };

  const execFormat = (command: string, value?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    try {
      document.execCommand(command, false, value);
      handleEditorInput();
    } catch {}
  };

  if (!mounted || typeof document === "undefined") return null;

  const currentFolderName =
    folders.find((f) => f.id === formFolderId)?.name || "General";

  const notebookFormContent = (
    <form
      id="study-notebook-form"
      onSubmit={(e) => {
        if (isReadOnly) {
          e.preventDefault();
          return;
        }
        onSave(e);
      }}
      className="flex-1 min-h-0 flex flex-col md:flex-row gap-3 p-3 sm:p-4 overflow-hidden"
    >
              {/* LEFT SIDEBAR: PAGES (Desktop always visible; Mobile collapsible) */}
              <aside className="hidden md:flex w-64 shrink-0 flex-col rounded-2xl bg-card border border-border/80 p-3.5 shadow-xs overflow-hidden">
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-base font-bold text-foreground tracking-tight">
                    Pages
                  </span>
                  {canCreateNew && !isReadOnly && (
                    <button
                      type="button"
                      onClick={onNewPage}
                      title="New note page"
                      className="w-7 h-7 rounded-full bg-foreground text-background flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
                    >
                      <Plus size={15} strokeWidth={2.5} />
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-0.5">
                  {!editingNoteId && (
                    <div className="w-full text-left rounded-xl px-3.5 py-2.5 bg-foreground text-background shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">
                          {formTitle.trim() || "Untitled"}
                        </span>
                        <span className="text-[10px] opacity-75 shrink-0">
                          {formatShortDate(formDate)}
                        </span>
                      </div>
                      <p className="text-[11px] opacity-70 truncate mt-0.5">
                        {formContent.trim() || "New study note..."}
                      </p>
                    </div>
                  )}

                  {folderNotes.map((n) => {
                    const isActive = editingNoteId === n.id;
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onSelectPage(n)}
                        className={`w-full text-left rounded-xl px-3.5 py-2.5 transition-all cursor-pointer border ${
                          isActive
                            ? "bg-foreground text-background border-foreground shadow-sm"
                            : "bg-secondary/40 hover:bg-secondary/80 text-foreground border-border/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">
                            {n.title || "Untitled"}
                          </span>
                          <span
                            className={`text-[10px] shrink-0 ${
                              isActive ? "opacity-75" : "text-muted-foreground"
                            }`}
                          >
                            {formatShortDate(n.date)}
                          </span>
                        </div>
                        <p
                          className={`text-[11px] truncate mt-0.5 ${
                            isActive ? "opacity-75" : "text-muted-foreground"
                          }`}
                        >
                          {n.content || "Empty note"}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* RIGHT WORKSPACE: TOOLBAR + METADATA + LINED PAPER CANVAS */}
              <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2.5 overflow-hidden">
                {/* Top Formatting & Action Bar */}
                <div className="rounded-2xl bg-card border border-border/80 px-3 py-2 shadow-xs flex flex-col gap-2 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    {/* Mobile Pages Switcher + Mode Pill */}
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setShowMobilePages((p) => !p)}
                        className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-foreground text-background text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 focus:outline-none"
                      >
                        <FileText size={12} className="shrink-0" />
                        <span>Pages ({folderNotes.length})</span>
                        <ChevronDown
                          size={11}
                          className={`shrink-0 transition-transform ${showMobilePages ? "rotate-180" : ""}`}
                        />
                      </button>

                      <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-foreground text-background text-xs font-bold shrink-0">
                        <span className="font-serif">T</span>
                        <span>Write</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => setShowMetaBar((p) => !p)}
                        className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl bg-secondary/70 hover:bg-secondary border border-border text-[11px] font-semibold text-foreground cursor-pointer transition-colors whitespace-nowrap min-w-0 focus:outline-none"
                      >
                        <Folder size={12} className="text-primary shrink-0" />
                        <span className="truncate max-w-[68px] sm:max-w-[140px]">
                          {modalFolderMode === "new" && modalNewFolderName.trim()
                            ? modalNewFolderName.trim()
                            : currentFolderName}
                        </span>
                        <ChevronDown
                          size={11}
                          className={`shrink-0 transition-transform ${showMetaBar ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>

                    {/* Save & Close */}
                    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                      {canCreateNew && !isReadOnly && (
                        <button
                          type="button"
                          onClick={onNewPage}
                          className="md:hidden w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-secondary border border-border flex items-center justify-center text-foreground cursor-pointer shrink-0"
                          title="New note"
                        >
                          <Plus size={13} />
                        </button>
                      )}
                      {isReadOnly ? (
                        <span
                          title={readOnlyReason || "Read-only"}
                          className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0"
                        >
                          Read-Only
                        </span>
                      ) : (
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-foreground text-background text-[11px] sm:text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                        >
                          <Check size={12} strokeWidth={2.5} />
                          <span>{isSubmitting ? "Saving..." : editingNoteId ? "Save" : "Create"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close notebook"
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-secondary/70 hover:bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer transition-colors shrink-0"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Mobile Collapsible Pages List */}
                  {showMobilePages && (
                    <div className="md:hidden pt-1 border-t border-border/60 max-h-40 overflow-y-auto space-y-1.5">
                      {folderNotes.map((n) => {
                        const isActive = editingNoteId === n.id;
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              onSelectPage(n);
                              setShowMobilePages(false);
                            }}
                            className={`w-full text-left rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                              isActive
                                ? "bg-foreground text-background font-bold"
                                : "bg-secondary/50 text-foreground"
                            }`}
                          >
                            <span className="truncate">{n.title || "Untitled"}</span>
                            <span className="text-[10px] opacity-70 shrink-0">
                              {formatShortDate(n.date)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Rich Text Formatting Toolbar */}
                  {!isReadOnly && (
                  <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-border/60 overflow-x-auto no-scrollbar">
                    <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("formatBlock", "H1")}
                        className="px-1.5 sm:px-2 py-1 rounded-lg hover:bg-secondary text-[11px] sm:text-xs font-bold text-foreground cursor-pointer"
                        title="Heading 1"
                      >
                        H1
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("formatBlock", "H2")}
                        className="px-1.5 sm:px-2 py-1 rounded-lg hover:bg-secondary text-[11px] sm:text-xs font-bold text-foreground cursor-pointer"
                        title="Heading 2"
                      >
                        H2
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("formatBlock", "P")}
                        className="px-1.5 sm:px-2 py-1 rounded-lg hover:bg-secondary text-[11px] sm:text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                        title="Body text"
                      >
                        Aa
                      </button>
                      <span className="w-px h-4 bg-border mx-0.5 sm:mx-1" />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("bold")}
                        className="p-1 sm:p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                        title="Bold"
                      >
                        <Bold size={13} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("italic")}
                        className="p-1 sm:p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                        title="Italic"
                      >
                        <Italic size={13} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("underline")}
                        className="p-1 sm:p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                        title="Underline"
                      >
                        <Underline size={13} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("strikeThrough")}
                        className="p-1 sm:p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                        title="Strikethrough"
                      >
                        <Strikethrough size={13} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                      <span className="w-px h-4 bg-border mx-0.5 sm:mx-1" />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("insertUnorderedList")}
                        className="p-1 sm:p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                        title="Bullet list"
                      >
                        <List size={13} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("insertOrderedList")}
                        className="p-1 sm:p-1.5 rounded-lg hover:bg-secondary text-foreground cursor-pointer"
                        title="Numbered list"
                      >
                        <ListOrdered size={13} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("undo")}
                        className="p-1 sm:p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                        title="Undo"
                      >
                        <Undo2 size={13} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => execFormat("redo")}
                        className="p-1 sm:p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground cursor-pointer"
                        title="Redo"
                      >
                        <Redo2 size={13} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                    </div>
                  </div>
                  )}

                  {/* Collapsible Folder, Sentiment, Date & Tags Bar */}
                  {showMetaBar && (
                    <div className="pt-2 border-t border-border/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold uppercase text-muted-foreground">
                            Folder
                          </label>
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                setModalFolderMode(modalFolderMode === "existing" ? "new" : "existing")
                              }
                              className="text-[10px] font-semibold text-primary hover:underline cursor-pointer"
                            >
                              {modalFolderMode === "existing" ? "+ New folder" : "Use existing"}
                            </button>
                          )}
                        </div>
                        {modalFolderMode === "existing" ? (
                          <select
                            value={formFolderId}
                            disabled={isReadOnly}
                            onChange={(e) => setFormFolderId(e.target.value)}
                            className="w-full bg-secondary/60 border border-border rounded-lg px-2.5 py-1.5 text-xs outline-none disabled:opacity-60"
                          >
                            {folders.map((f) => (
                              <option key={f.id} value={f.id} className="bg-card text-foreground">
                                {f.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            placeholder="New folder name..."
                            maxLength={60}
                            disabled={isReadOnly}
                            value={modalNewFolderName}
                            onChange={(e) => setModalNewFolderName(e.target.value)}
                            className="w-full bg-secondary/60 border border-border rounded-lg px-2.5 py-1.5 text-xs outline-none disabled:opacity-60"
                          />
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                          Sentiment
                        </label>
                        <select
                          value={formSentiment}
                          disabled={isReadOnly}
                          onChange={(e) => setFormSentiment(e.target.value as NotebookSentiment)}
                          className="w-full bg-secondary/60 border border-border rounded-lg px-2.5 py-1.5 text-xs outline-none disabled:opacity-60"
                        >
                          <option value="general" className="bg-card text-foreground">General Insight</option>
                          <option value="positive" className="bg-card text-foreground">Positive Habit</option>
                          <option value="negative" className="bg-card text-foreground">Mistake to Avoid</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                          Date
                        </label>
                        <input
                          type="date"
                          value={formDate}
                          disabled={isReadOnly}
                          onChange={(e) => setFormDate(e.target.value)}
                          className="w-full bg-secondary/60 border border-border rounded-lg px-2.5 py-1.5 text-xs outline-none disabled:opacity-60"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                          Tags
                        </label>
                        <input
                          type="text"
                          placeholder="Discipline, Nifty..."
                          maxLength={120}
                          disabled={isReadOnly}
                          value={formTagInput}
                          onChange={(e) => setFormTagInput(e.target.value)}
                          className="w-full bg-secondary/60 border border-border rounded-lg px-2.5 py-1.5 text-xs outline-none disabled:opacity-60"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Lined Paper Writing Canvas */}
                <div className="flex-1 min-h-0 rounded-2xl border border-border/80 bg-[#FAF9F5] dark:bg-zinc-900/95 shadow-xs overflow-y-auto custom-scrollbar px-5 sm:px-10 py-6 sm:py-8 flex flex-col">
                  <div className="flex items-center justify-between gap-3 mb-3 shrink-0">
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="Untitled"
                      maxLength={120}
                      readOnly={isReadOnly}
                      className="w-full bg-transparent text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground placeholder:text-muted-foreground/45 outline-none"
                    />
                    {(() => {
                      const wc = formContent.trim() ? formContent.trim().split(/\s+/).filter(Boolean).length : 0;
                      return (
                        <span
                          className={`text-[11px] font-mono font-semibold whitespace-nowrap shrink-0 px-2 py-0.5 rounded-md border ${
                            wc > 5000
                              ? "bg-rose-500/10 text-rose-500 border-rose-500/30"
                              : wc >= 4500
                              ? "bg-amber-500/10 text-amber-500 border-amber-500/30"
                              : "bg-secondary/60 text-muted-foreground border-border"
                          }`}
                        >
                          {wc.toLocaleString()} / 5,000 words
                        </span>
                      );
                    })()}
                  </div>

                  <div className="relative flex-1 min-h-[380px]">
                    {!formContent && (
                      <div className="pointer-events-none absolute top-0 left-0 text-sm sm:text-base text-muted-foreground/45 leading-[32px]">
                        Start writing...
                      </div>
                    )}
                    <div
                      ref={editorRef}
                      contentEditable={!isReadOnly}
                      suppressContentEditableWarning
                      onInput={isReadOnly ? undefined : handleEditorInput}
                      className="h-full min-h-[380px] w-full outline-none text-sm sm:text-base text-foreground leading-[32px] [&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:leading-[32px] [&_h2]:text-xl [&_h2]:font-bold [&_h2]:leading-[32px] [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to bottom, transparent, transparent 31px, rgba(120, 120, 120, 0.14) 31px, rgba(120, 120, 120, 0.14) 32px)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </form>
  );

  // Desktop: inline embedded notebook workspace (no pop-up modal)
  if (!isMobile) {
    if (!isOpen) return null;
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full rounded-3xl border border-border bg-secondary/95 dark:bg-zinc-950 shadow-sm h-[calc(100vh-8rem)] min-h-[480px] flex flex-col overflow-hidden"
      >
        {notebookFormContent}
      </motion.div>
    );
  }

  // Mobile: slide-up bottom sheet
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingNoteId ? "Edit Study Note" : "Create Study Note"}
          className="fixed inset-0 z-[100] flex items-end justify-center"
          data-lenis-prevent="true"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 w-full h-[92dvh] rounded-t-3xl border-t border-border bg-secondary/95 dark:bg-zinc-950 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
            </div>
            {notebookFormContent}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
