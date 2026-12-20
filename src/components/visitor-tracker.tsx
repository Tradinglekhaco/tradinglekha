"use client";

import { useEffect } from "react";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function getIstDayKey(): string {
  return new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem("tl_visitor_id");
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem("tl_visitor_id", generated);
    return generated;
  } catch {
    return "";
  }
}

export function VisitorTracker() {
  useEffect(() => {
    try {
      const todayKey = getIstDayKey();
      const lastPinged = localStorage.getItem("tl_visit_ping_day");
      if (lastPinged === todayKey) return;

      const visitorId = getOrCreateVisitorId();
      if (!visitorId) return;

      localStorage.setItem("tl_visit_ping_day", todayKey);
      fetch("/api/analytics/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId }),
        keepalive: true,
      }).catch(() => {
        try {
          localStorage.removeItem("tl_visit_ping_day");
        } catch {}
      });
    } catch {}
  }, []);

  return null;
}
