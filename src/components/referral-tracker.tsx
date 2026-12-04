"use client";

import { useEffect } from "react";

/**
 * Persists ?ref=<partnerId> in localStorage & cookie without counting link clicks.
 * Attribution is only recorded server-side once the user actually logs in or signs up.
 */
export function ReferralTracker() {
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = (params.get("ref") || "").trim();
      if (!ref || ref.length > 64) return;

      const cleanRef = ref.replace(/[^a-zA-Z0-9_-]/g, "");
      if (!cleanRef) return;

      localStorage.setItem("tl_partner_ref", cleanRef);
      document.cookie = `tl_partner_ref=${encodeURIComponent(cleanRef)}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
    } catch {}
  }, []);

  return null;
}
