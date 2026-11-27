"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  CheckCircle2,
  Loader2,
  ImagePlus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { playSound } from "@/lib/sound";

export type FeedbackType = "SUGGESTION" | "REPORT";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: FeedbackType;
}

const MAX_SCREENSHOTS = 4;
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

export function FeedbackModal({
  isOpen,
  onClose,
  initialType = "SUGGESTION",
}: FeedbackModalProps) {
  const [type, setType] = useState<FeedbackType>(initialType);
  const [description, setDescription] = useState("");
  const [secondaryText, setSecondaryText] = useState("");
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setType(initialType);
      setSubmitted(false);
    }
  }, [isOpen, initialType]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const processFiles = (files: FileList | null) => {
    if (!files) return;
    const remaining = MAX_SCREENSHOTS - screenshots.length;
    if (remaining <= 0) {
      toast.error(`You can attach up to ${MAX_SCREENSHOTS} screenshots.`);
      return;
    }

    Array.from(files)
      .slice(0, remaining)
      .forEach((file) => {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name} is not an image file.`);
          return;
        }
        if (file.size > MAX_FILE_BYTES) {
          toast.error(`${file.name} exceeds 5 MB.`);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setScreenshots((prev) =>
              prev.length < MAX_SCREENSHOTS ? [...prev, reader.result as string] : prev
            );
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      toast.error(
        type === "REPORT"
          ? "Please describe what happened."
          : "Please describe your feature idea."
      );
      return;
    }

    // Derive concise title from first sentence/line
    const firstLine = trimmedDesc.split(/\n|\./)[0].trim();
    const autoTitle =
      firstLine.length > 90 ? `${firstLine.slice(0, 87)}...` : firstLine || "User Feedback";

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          category: type === "REPORT" ? "Bug Report" : "Feature Idea",
          title: autoTitle,
          description: trimmedDesc,
          secondaryText: secondaryText.trim() || null,
          screenshotUrls: type === "REPORT" ? screenshots : [],
          pageUrl: typeof window !== "undefined" ? window.location.pathname : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Submission failed");
      }

      playSound("success_save");
      setSubmitted(true);
      toast.success(
        type === "REPORT"
          ? "Report sent. Our team will investigate shortly."
          : "Idea sent! Thank you for helping shape Tradinglekha."
      );
      setTimeout(() => {
        setDescription("");
        setSecondaryText("");
        setScreenshots([]);
        onClose();
      }, 1050);
    } catch (err: any) {
      playSound("error");
      toast.error(err?.message || "Could not submit feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const isReport = type === "REPORT";

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[9999] flex items-end md:items-center justify-center p-0 md:p-4"
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              playSound("click");
              onClose();
            }}
            className="fixed inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-[2px] cursor-pointer"
          />

          {/* Mobile Bottom Sheet / Desktop Centered Modal */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ type: "spring", damping: 30, stiffness: 360, mass: 0.9 }}
            className="relative z-10 w-full md:max-w-[460px] max-h-[92dvh] flex flex-col bg-background dark:bg-[#111318] text-foreground border-t md:border border-border/80 rounded-t-[28px] md:rounded-3xl shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom,12px)]"
          >
            {/* Mobile Drag Handle */}
            <div className="md:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between px-5 pt-3 pb-3">
              <div className="pr-4">
                <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {isReport
                    ? "TELL US WHAT WENT WRONG: SCREENSHOTS HELP A LOT"
                    : "GOT AN IDEA? WE'D LOVE TO HEAR IT"}
                </p>
                <h3 className="text-xl font-bold tracking-tight text-foreground mt-1">
                  {isReport ? "Report a Problem" : "Suggest a Feature"}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  onClose();
                }}
                aria-label="Close modal"
                className="w-9 h-9 rounded-xl bg-secondary/90 dark:bg-white/[0.08] hover:bg-secondary dark:hover:bg-white/[0.14] border border-border/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {submitted ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="px-6 py-12 flex flex-col items-center text-center space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
                  <CheckCircle2 size={24} />
                </div>
                <p className="text-base font-semibold text-foreground">
                  {isReport ? "Report submitted" : "Idea received"}
                </p>
                <p className="text-xs text-muted-foreground max-w-xs">
                  Thank you — your {isReport ? "report" : "suggestion"} is now in the admin queue.
                </p>
              </motion.div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="flex-1 overflow-y-auto px-5 pb-5 space-y-4 custom-scrollbar"
              >
                {/* Primary Field */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    {isReport ? "WHAT HAPPENED?" : "WHAT FEATURE WOULD YOU LIKE?"}
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      isReport
                        ? "Describe the problem: what you were doing, what you expected, what actually happened..."
                        : "Describe your idea: the more detail, the better..."
                    }
                    rows={4}
                    maxLength={4000}
                    required
                    className="w-full px-3.5 py-3 rounded-2xl bg-secondary/45 dark:bg-white/[0.03] border border-border/80 text-sm text-foreground placeholder:text-muted-foreground/65 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all resize-none"
                  />
                </div>

                {/* Secondary Field (Suggest) OR Screenshots (Report) */}
                {!isReport ? (
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      WHAT PROBLEM WOULD IT SOLVE?{" "}
                      <span className="lowercase font-normal text-muted-foreground/70">
                        (optional)
                      </span>
                    </label>
                    <textarea
                      value={secondaryText}
                      onChange={(e) => setSecondaryText(e.target.value)}
                      placeholder="e.g. I always have to manually calculate X and it slows me down..."
                      rows={3}
                      maxLength={2000}
                      className="w-full px-3.5 py-3 rounded-2xl bg-secondary/45 dark:bg-white/[0.03] border border-border/80 text-sm text-foreground placeholder:text-muted-foreground/65 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all resize-none"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                      SCREENSHOTS{" "}
                      <span className="lowercase font-normal text-muted-foreground/70">
                        (optional · up to {MAX_SCREENSHOTS})
                      </span>
                    </label>

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        processFiles(e.dataTransfer.files);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`rounded-2xl border border-dashed p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                        isDragging
                          ? "border-primary bg-primary/5"
                          : "border-border/80 bg-secondary/30 dark:bg-white/[0.02] hover:bg-secondary/50 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/gif,image/webp"
                        multiple
                        className="hidden"
                        onChange={(e) => processFiles(e.target.files)}
                      />
                      <ImagePlus size={20} className="text-muted-foreground mb-2" />
                      <p className="text-xs text-muted-foreground">
                        Drag &amp; drop or{" "}
                        <span className="font-semibold text-foreground">click to attach</span>
                      </p>
                      <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                        PNG, JPG, GIF · max 5 MB each
                      </p>
                    </div>

                    {screenshots.length > 0 && (
                      <div className="grid grid-cols-4 gap-2 pt-1">
                        {screenshots.map((src, idx) => (
                          <div
                            key={idx}
                            className="relative aspect-square rounded-xl overflow-hidden border border-border bg-secondary group"
                          >
                            <img
                              src={src}
                              alt={`Screenshot ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setScreenshots((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                              aria-label="Remove screenshot"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound("click");
                      onClose();
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !description.trim()}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-foreground text-background text-xs font-semibold hover:opacity-90 active:scale-[0.97] transition-all disabled:opacity-40 cursor-pointer shadow-sm"
                  >
                    {submitting && <Loader2 size={14} className="animate-spin" />}
                    {submitting
                      ? "Sending..."
                      : isReport
                      ? "Send Report"
                      : "Send Idea"}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
