"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { motion, AnimatePresence, PanInfo, useDragControls } from "framer-motion";
import {
  X,
  ChevronRight,
  ChevronLeft,
  Palette,
  Mail,
  Lightbulb,
  Bug,
  Settings,
  LogOut,
  Sun,
  Moon,
  Monitor,
  Check,
  User as UserIcon,
  MessageSquare,
} from "lucide-react";
import { Avatar } from "@/components/base/avatar/avatar";
import { PlanAvatarRing, PlanBadge } from "@/components/plan-identifier";
import { performLogout } from "@/lib/auth-client";
import { playSound } from "@/lib/sound";
import { scrimVariants } from "@/lib/motion";
import { extractUserCountry } from "@/lib/countries";
import { FeedbackType } from "@/components/feedback-modal";
import { formatRelativeTime } from "@/lib/notifications";
import { toast } from "sonner";

interface MobileAccountSheetProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  currentAvatar?: string | null;
  unreadCount: number;
  notifications: any[];
  onMarkAllRead: () => void;
  onOpenFeedback: (type: FeedbackType) => void;
}

type SheetView = "main" | "appearance" | "mailbox";

export function MobileAccountSheet({
  isOpen,
  onClose,
  user,
  currentAvatar,
  unreadCount,
  notifications,
  onMarkAllRead,
  onOpenFeedback,
}: MobileAccountSheetProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const dragControls = useDragControls();
  const [view, setView] = useState<SheetView>("main");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setView("main");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        playSound("click");
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  const sheetRef = useRef<HTMLDivElement>(null);

  const handleDragEnd = (_: any, info: PanInfo) => {
    const sheetH =
      sheetRef.current?.offsetHeight ||
      (typeof window !== "undefined" ? window.innerHeight * 0.55 : 420);
    if (info.offset.y > sheetH * 0.88 || (info.velocity.y > 1100 && info.offset.y > sheetH * 0.42)) {
      playSound("click");
      onClose();
    }
  };

  const navigateTo = (href: string) => {
    playSound("click");
    document.body.style.overflow = "";
    onClose();
    router.push(href);
  };

  const displayName = user?.fullName || user?.username || "Trader";
  const handle = user?.username ? `@${user.username}` : user?.email?.split("@")[0] || "trader";
  const userCountry = extractUserCountry(user);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Your account"
          className="fixed inset-0 z-[9999] flex flex-col justify-end md:hidden"
        >
          {/* Scrim */}
          <motion.div
            variants={scrimVariants}
            initial="closed"
            animate="open"
            exit="closed"
            onClick={() => {
              playSound("click");
              onClose();
            }}
            className="fixed inset-0 bg-black/55 dark:bg-black/75 backdrop-blur-[2px] cursor-pointer"
          />

          {/* Bottom Sheet */}
          <motion.div
            ref={sheetRef}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 480, damping: 36, mass: 0.65 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.03, bottom: 0.08 }}
            dragMomentum={false}
            onDragEnd={handleDragEnd}
            className="relative z-10 w-full max-h-[58dvh] min-h-[46dvh] flex flex-col bg-background dark:bg-[#111318] text-foreground border-t border-border/80 rounded-t-[26px] shadow-[0_-16px_50px_rgba(0,0,0,0.18)] dark:shadow-[0_-16px_50px_rgba(0,0,0,0.65)] overflow-hidden pb-[env(safe-area-inset-bottom,10px)]"
          >
            {/* Drag Handle */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="w-full pt-2.5 pb-1.5 flex justify-center cursor-grab active:cursor-grabbing touch-none"
            >
              <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
            </div>

            {/* Sheet Header */}
            <div className="px-5 pb-3 pt-1 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {view !== "main" && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound("click");
                      setView("main");
                    }}
                    className="w-7 h-7 -ml-1 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                    aria-label="Back"
                  >
                    <ChevronLeft size={18} />
                  </button>
                )}
                <h2 className="text-[17px] font-semibold tracking-tight text-foreground">
                  {view === "main"
                    ? "Your account"
                    : view === "appearance"
                    ? "Appearance"
                    : "Mailbox"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  onClose();
                }}
                aria-label="Close account sheet"
                className="w-8 h-8 rounded-full bg-secondary/90 dark:bg-white/[0.08] hover:bg-secondary dark:hover:bg-white/[0.14] flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-95 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 pb-5 custom-scrollbar">
              <AnimatePresence mode="wait">
                {view === "main" && (
                  <motion.div
                    key="main-view"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="space-y-4"
                  >
                    {/* Profile Card Row */}
                    <button
                      type="button"
                      onClick={() => navigateTo("/dashboard/settings")}
                      className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-secondary/70 dark:hover:bg-white/[0.04] active:scale-[0.985] transition-all text-left cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <PlanAvatarRing plan={user?.tier}>
                          <Avatar
                            src={
                              currentAvatar ||
                              user?.avatarUrl ||
                              "https://api.dicebear.com/7.x/notionists/svg?seed=Felix&backgroundColor=transparent"
                            }
                            alt={displayName}
                            size="md"
                          />
                        </PlanAvatarRing>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-[16px] font-semibold text-foreground truncate leading-snug">
                              {displayName}
                            </p>
                            {userCountry && (
                              <span title={userCountry.name} className="text-base leading-none shrink-0">
                                {userCountry.flag}
                              </span>
                            )}
                            <PlanBadge plan={user?.tier} size="sm" />
                          </div>
                          <p className="text-[13px] text-muted-foreground truncate">
                            {handle} · Profile
                          </p>
                        </div>
                      </div>
                      <ChevronRight
                        size={18}
                        className="text-muted-foreground/70 group-hover:translate-x-0.5 transition-transform shrink-0"
                      />
                    </button>

                    {/* Category 1: Persona, Appearance & Inbox */}
                    <div className="space-y-1">
                      <SheetRow
                        icon={<UserIcon size={18} strokeWidth={1.8} />}
                        title="Persona"
                        subtitle={
                          user?.username
                            ? `/@${user.username} · Public trader card`
                            : "Choose a username to unlock Persona"
                        }
                        onClick={() => {
                          if (user?.username) {
                            navigateTo(`/@${user.username}`);
                          } else {
                            toast.info("Choose a unique username and save to unlock your Persona page.");
                            navigateTo("/dashboard/settings?edit=username");
                          }
                        }}
                      />
                      <SheetRow
                        icon={<Palette size={18} strokeWidth={1.8} />}
                        title="Appearance"
                        subtitle="Themes, colours, font and your background"
                        onClick={() => {
                          playSound("click");
                          setView("appearance");
                        }}
                      />
                      <SheetRow
                        icon={<Mail size={18} strokeWidth={1.8} />}
                        title="Mailbox"
                        onClick={() => {
                          playSound("click");
                          setView("mailbox");
                        }}
                        rightContent={
                          unreadCount > 0 ? (
                            <span className="min-w-[24px] h-6 px-2 rounded-full bg-foreground text-background text-xs font-bold flex items-center justify-center">
                              {unreadCount > 9 ? "9+" : unreadCount}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">0</span>
                          )
                        }
                      />
                    </div>

                    {/* Category 2: Community & Feedback */}
                    <div className="space-y-1">
                      <SheetRow
                        icon={<MessageSquare size={18} strokeWidth={1.8} />}
                        title="Help & Support"
                        subtitle="FAQs & support desk"
                        onClick={() => navigateTo("/dashboard/support")}
                      />
                      <SheetRow
                        icon={<Lightbulb size={18} strokeWidth={1.8} />}
                        title="Suggest"
                        subtitle="Share a feature idea or improvement"
                        onClick={() => {
                          playSound("click");
                          onClose();
                          onOpenFeedback("SUGGESTION");
                        }}
                      />
                      <SheetRow
                        icon={<Bug size={18} strokeWidth={1.8} />}
                        title="Report"
                        subtitle="Report a bug or data issue"
                        onClick={() => {
                          playSound("click");
                          onClose();
                          onOpenFeedback("REPORT");
                        }}
                      />
                    </div>

                    <div className="border-t border-border/70 mx-2 my-1" />

                    {/* Category 3: Account Settings & Session */}
                    <div className="space-y-1">
                      <SheetRow
                        icon={<Settings size={18} strokeWidth={1.8} />}
                        title="Settings"
                        onClick={() => navigateTo("/dashboard/settings")}
                      />
                      <SheetRow
                        icon={<LogOut size={18} strokeWidth={1.8} />}
                        title="Log out"
                        destructive
                        onClick={() => {
                          playSound("click");
                          onClose();
                          performLogout("/");
                        }}
                      />
                    </div>
                  </motion.div>
                )}

                {view === "appearance" && (
                  <motion.div
                    key="appearance-view"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 14 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="space-y-5 pt-1"
                  >
                    <div className="space-y-2">
                      <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Theme Mode
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: "light", label: "Light", icon: <Sun size={16} /> },
                          { id: "dark", label: "Dark", icon: <Moon size={16} /> },
                          { id: "system", label: "System", icon: <Monitor size={16} /> },
                        ].map((opt) => {
                          const selected = theme === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                playSound("toggle");
                                setTheme(opt.id);
                              }}
                              className={`flex flex-col items-center justify-center gap-2 py-3.5 px-2 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                                selected
                                  ? "bg-foreground text-background border-foreground shadow-sm"
                                  : "bg-secondary/60 dark:bg-white/[0.04] text-foreground border-border/70 hover:bg-secondary"
                              }`}
                            >
                              {opt.icon}
                              <span className="text-xs font-semibold flex items-center gap-1">
                                {opt.label}
                                {selected && <Check size={12} />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Profile & Persona
                      </p>
                      <SheetRow
                        icon={<UserIcon size={18} strokeWidth={1.8} />}
                        title="Edit Profile & Avatar"
                        subtitle="Update display name, avatar & public persona"
                        onClick={() => navigateTo("/dashboard/settings")}
                        rightContent={
                          <ChevronRight size={16} className="text-muted-foreground" />
                        }
                      />
                    </div>
                  </motion.div>
                )}

                {view === "mailbox" && (
                  <motion.div
                    key="mailbox-view"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 14 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="space-y-3 pt-1"
                  >
                    {notifications.length > 0 && unreadCount > 0 && (
                      <div className="flex justify-end px-1">
                        <button
                          type="button"
                          onClick={() => {
                            playSound("click");
                            onMarkAllRead();
                          }}
                          className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      </div>
                    )}

                    {notifications.length === 0 ? (
                      <div className="py-10 text-center text-xs text-muted-foreground">
                        Your mailbox is empty
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {notifications.slice(0, 12).map((n) => (
                          <div
                            key={n.id}
                            className={`p-3 rounded-2xl border transition-colors ${
                              n.read
                                ? "bg-secondary/35 dark:bg-white/[0.02] border-border/60"
                                : "bg-primary/[0.06] border-primary/25"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-foreground">
                                {n.title}
                              </p>
                              <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                                {formatRelativeTime(n.timestamp)}
                              </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                              {n.message}
                            </p>
                            {n.link && (
                              <Link
                                href={n.link}
                                onClick={onClose}
                                className="inline-block text-[11px] font-semibold text-primary mt-1.5 hover:underline"
                              >
                                View details →
                              </Link>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function SheetRow({
  icon,
  title,
  subtitle,
  onClick,
  rightContent,
  destructive = false,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onClick: () => void;
  rightContent?: React.ReactNode;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between gap-3.5 px-2.5 py-2.5 rounded-2xl transition-all active:scale-[0.985] text-left cursor-pointer group ${
        destructive
          ? "hover:bg-rose-500/10 text-rose-600 dark:text-rose-400"
          : "hover:bg-secondary/75 dark:hover:bg-white/[0.05] text-foreground"
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-150 group-hover:scale-[1.03] ${
            destructive
              ? "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400"
              : "bg-card dark:bg-[#191c24] border-border/80 dark:border-white/[0.08] text-foreground shadow-[0_1px_3px_rgba(0,0,0,0.05)]"
          }`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[15px] font-medium leading-tight truncate">{title}</p>
          {subtitle && (
            <p className="text-[12px] text-muted-foreground mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {rightContent && <div className="shrink-0">{rightContent}</div>}
    </button>
  );
}
