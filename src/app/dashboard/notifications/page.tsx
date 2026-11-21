"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Bell,
  CheckCheck,
  Trash2,
  TrendingUp,
  ArrowRightLeft,
  BookOpen,
  Target,
  Edit3,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import {
  useNotifications,
  formatRelativeTime,
  AppNotification,
  NotificationType,
} from "@/lib/notifications";

type FilterTab = "all" | "trades" | "playbook" | "discipline";

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markAllAsRead,
    clearAll,
    markAsRead,
    deleteNotification,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const filteredNotifications = notifications.filter((item) => {
    if (activeTab === "all") return true;
    if (activeTab === "trades") {
      return (
        item.type === "trade_added" ||
        item.type === "trade_deleted" ||
        item.type === "trade_shifted" ||
        item.type === "trade_updated"
      );
    }
    if (activeTab === "playbook") {
      return item.type === "playbook_added" || item.type === "playbook_deleted";
    }
    if (activeTab === "discipline") {
      return item.type === "rule_added" || item.type === "rule_deleted";
    }
    return true;
  });

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case "trade_added":
        return <TrendingUp size={16} className="text-emerald-500" />;
      case "trade_deleted":
        return <Trash2 size={16} className="text-rose-500" />;
      case "trade_shifted":
        return <ArrowRightLeft size={16} className="text-blue-500" />;
      case "trade_updated":
        return <Edit3 size={16} className="text-amber-500" />;
      case "playbook_added":
      case "playbook_deleted":
        return <BookOpen size={16} className="text-purple-500" />;
      case "rule_added":
      case "rule_deleted":
        return <Target size={16} className="text-indigo-500" />;
      default:
        return <Bell size={16} className="text-primary" />;
    }
  };

  const getDefaultLink = (item: AppNotification) => {
    if (item.link) return item.link;
    if (item.type.startsWith("trade_")) {
      if (item.meta?.tradeId) {
        return `/dashboard/journal?trade=${item.meta.tradeId}&tradeId=${item.meta.tradeId}`;
      }
      return "/dashboard/journal";
    }
    if (item.type.startsWith("playbook_")) {
      return "/dashboard/playbook";
    }
    if (item.type.startsWith("rule_")) {
      return "/dashboard/discipline-board";
    }
    return "/dashboard";
  };

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 max-w-5xl mx-auto pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Real-time activity log for your trades, playbooks, and discipline rules.
          </p>
        </div>

        {/* Global Action Buttons */}
        {notifications.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => markAllAsRead()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-secondary/80 text-xs font-semibold text-foreground transition-colors cursor-pointer"
            >
              <CheckCheck size={14} className="text-primary" />
              <span>Mark all read</span>
            </button>
            <button
              type="button"
              onClick={() => clearAll()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-rose-500/10 hover:border-rose-500/30 text-xs font-semibold text-rose-500 transition-colors cursor-pointer"
            >
              <Trash2 size={14} />
              <span>Clear all</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Tabs - Magnetic Floating Pill */}
      <div className="flex items-center gap-1.5 p-1 bg-secondary/60 rounded-xl border border-border w-fit shadow-2xs relative">
        {(
          [
            { id: "all", label: "All" },
            { id: "trades", label: "Trades" },
            { id: "playbook", label: "Playbooks" },
            { id: "discipline", label: "Discipline" },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer select-none ${
                isActive
                  ? "text-foreground font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="notification-tab-magnetic-pill"
                  className="absolute inset-0 bg-card rounded-lg border border-border shadow-xs"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Notifications List */}
      <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden">
        {filteredNotifications.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-secondary/80 border border-border flex items-center justify-center mx-auto text-muted-foreground">
              <Bell size={22} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-foreground">No notifications</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {activeTab === "all"
                  ? "When you add, delete, or modify trades and playbooks, notifications will appear here."
                  : `No ${activeTab} notifications to display.`}
              </p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredNotifications.map((n) => {
              const link = getDefaultLink(n);
              return (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.read) markAsRead(n.id);
                  }}
                  className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors ${
                    n.read
                      ? "hover:bg-secondary/30"
                      : "bg-primary/[0.03] hover:bg-primary/[0.06]"
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-secondary/80 border border-border flex items-center justify-center shrink-0 mt-0.5">
                      {getNotificationIcon(n.type)}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-foreground">
                          {n.title}
                        </span>
                        {!n.read && (
                          <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                        )}
                        <span className="text-[11px] text-muted-foreground font-mono">
                          • {formatRelativeTime(n.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {n.message}
                      </p>
                      {link && (
                        <div className="pt-1">
                          <Link
                            href={link}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                          >
                            <span>View details</span>
                            <ExternalLink size={10} />
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotification(n.id);
                    }}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
                    title="Remove notification"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
