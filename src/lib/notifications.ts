"use client";

import { useState, useEffect, useCallback } from "react";

export type NotificationType =
  | "trade_added"
  | "trade_deleted"
  | "trade_shifted"
  | "trade_updated"
  | "playbook_added"
  | "playbook_deleted"
  | "rule_added"
  | "rule_deleted"
  | "blog"
  | "announcement"
  | "milestone";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  link?: string;
  meta?: Record<string, any>;
}

const STORAGE_KEY = "tradinglekha_notifications";
const NOTIFICATIONS_UPDATED_EVENT = "tradinglekha:notifications_updated";
const MAX_NOTIFICATIONS = 9;

function isClient(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

export function getNotifications(): AppNotification[] {
  if (!isClient()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [
        {
          id: "notif_blog_welcome",
          type: "blog",
          title: "New Blog: Mastering Stop Loss & Risk Control",
          message: "Learn how mechanical stop loss execution directly prevents account blowups. Tap to read.",
          timestamp: Date.now() - 3600000 * 4,
          read: false,
          link: "https://tradinglekha.com/blog/stop-loss-discipline",
        },
      ];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_NOTIFICATIONS) : [];
  } catch (err) {
    console.error("Failed to parse notifications from localStorage:", err);
    return [];
  }
}

function saveNotifications(notifications: AppNotification[]): void {
  if (!isClient()) return;
  try {
    const trimmed = notifications.slice(0, MAX_NOTIFICATIONS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(
      new CustomEvent(NOTIFICATIONS_UPDATED_EVENT, { detail: trimmed })
    );
  } catch (err) {
    console.error("Failed to save notifications to localStorage:", err);
  }
}

export function addNotification(
  item: Omit<AppNotification, "id" | "timestamp" | "read">
): AppNotification | null {
  // Only allow major notifications: blogs, announcements, milestones, or batch imports
  // Suppress spammy minor notifications like single trade deletion, single note creation, single manual trade entry
  if (item.type === "trade_deleted") return null;
  if (item.type === "trade_added" && (!item.meta?.batchCount || item.meta.batchCount < 5)) return null;

  const current = getNotifications();
  const newNotification: AppNotification = {
    id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    type: item.type,
    title: item.title,
    message: item.message,
    timestamp: Date.now(),
    read: false,
    link: item.link,
    meta: item.meta,
  };

  // Keep only the 9 most recent notifications; drop older ones when new ones arrive
  const updated = [newNotification, ...current].slice(0, MAX_NOTIFICATIONS);
  saveNotifications(updated);
  return newNotification;
}

export function markAllAsRead(): void {
  const current = getNotifications();
  const updated = current.map((n) => ({ ...n, read: true }));
  saveNotifications(updated);
}

export function clearAllNotifications(): void {
  saveNotifications([]);
}

export function markAsRead(id: string): void {
  const current = getNotifications();
  const updated = current.map((n) => (n.id === id ? { ...n, read: true } : n));
  saveNotifications(updated);
}

export function deleteNotification(id: string): void {
  const current = getNotifications();
  const updated = current.filter((n) => n.id !== id);
  saveNotifications(updated);
}

export function getUnreadCount(): number {
  const notifications = getNotifications();
  return notifications.filter((n) => !n.read).length;
}

export function formatRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diffMs = Math.max(0, now - timestamp);
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 45) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
    setNotifications(getNotifications());

    const handleUpdate = () => {
      setNotifications(getNotifications());
    };

    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdate);
    window.addEventListener("storage", handleUpdate);

    return () => {
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const unreadCount = isMounted
    ? notifications.filter((n) => !n.read).length
    : 0;

  return {
    notifications: isMounted ? notifications : [],
    unreadCount,
    isMounted,
    markAllAsRead,
    clearAll: clearAllNotifications,
    markAsRead,
    deleteNotification,
  };
}
