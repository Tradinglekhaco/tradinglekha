"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getCacheUserId, resetAllClientCaches, setCacheUserId } from "@/lib/client-cache";

interface DashboardUserContextValue {
  user: any | null;
  isUserLoading: boolean;
  refreshUser: () => Promise<any | null>;
  updateUser: (nextUser: any) => void;
}

const DashboardUserContext = createContext<DashboardUserContextValue>({
  user: null,
  isUserLoading: true,
  refreshUser: async () => null,
  updateUser: () => {},
});

const PROFILE_CACHE_TTL_MS = 2 * 60 * 1000;
let inFlightProfilePromise: Promise<any | null> | null = null;
let lastProfileFetchAt = 0;

function readCachedUser(): any | null {
  if (typeof window === "undefined") return null;
  try {
    const activeId = getCacheUserId();
    const raw = localStorage.getItem("tradinglekha_user");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.id && activeId && parsed.id === activeId) {
        return parsed;
      }
      localStorage.removeItem("tradinglekha_user");
    }
  } catch {}
  return null;
}

function writeCachedUser(user: any | null) {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      localStorage.setItem("tradinglekha_user", JSON.stringify(user));
      const tier = String(
        user.tier || (user.isPremium ? "premium" : user.isPro ? "pro" : "basic")
      ).toLowerCase();
      localStorage.setItem("tradinglekha_tier", tier);
      if (user.id) setCacheUserId(user.id);
    }
  } catch {}
}

async function fetchProfileDeduped(force = false): Promise<any | null> {
  const now = Date.now();
  if (!force && inFlightProfilePromise) {
    return inFlightProfilePromise;
  }
  if (!force && now - lastProfileFetchAt < PROFILE_CACHE_TTL_MS) {
    const cached = readCachedUser();
    if (cached && cached.id === getCacheUserId()) return cached;
  }

  inFlightProfilePromise = fetch("/api/user/profile", {
    method: "GET",
    cache: "no-store",
    headers: { "Cache-Control": "no-cache" },
  })
    .then(async (res) => {
      if (res.status === 401) {
        lastProfileFetchAt = 0;
        resetAllClientCaches();
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/dashboard")) {
          window.location.replace("/auth/login");
        }
        return null;
      }
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      const user = data?.user ?? null;
      if (user) {
        lastProfileFetchAt = Date.now();
        writeCachedUser(user);
      }
      return user;
    })
    .catch(() => null)
    .finally(() => {
      inFlightProfilePromise = null;
    });

  return inFlightProfilePromise;
}

export function DashboardUserProvider({
  initialUser,
  children,
}: {
  initialUser?: any;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<any | null>(() => initialUser ?? null);
  const [isUserLoading, setIsUserLoading] = useState<boolean>(() => !initialUser);

  const refreshUser = useCallback(async () => {
    const fresh = await fetchProfileDeduped(true);
    if (fresh) {
      setUser(fresh);
    }
    setIsUserLoading(false);
    return fresh;
  }, []);

  const updateUser = useCallback((nextUser: any) => {
    if (!nextUser) return;
    lastProfileFetchAt = Date.now();
    writeCachedUser(nextUser);
    setUser(nextUser);
    setIsUserLoading(false);
  }, []);

  useEffect(() => {
    if (initialUser) {
      writeCachedUser(initialUser);
      setUser(initialUser);
      setIsUserLoading(false);
      return;
    }

    const cached = readCachedUser();
    if (cached) {
      setUser(cached);
      if (cached.id) setCacheUserId(cached.id);
      setIsUserLoading(false);
    }

    let active = true;
    fetchProfileDeduped(false).then((fresh) => {
      if (!active) return;
      if (fresh) setUser(fresh);
      setIsUserLoading(false);
    });

    const onProfileUpdated = () => {
      fetchProfileDeduped(true).then((fresh) => {
        if (active && fresh) setUser(fresh);
      });
    };
    window.addEventListener("userProfileUpdated", onProfileUpdated);
    return () => {
      active = false;
      window.removeEventListener("userProfileUpdated", onProfileUpdated);
    };
  }, [initialUser]);

  return (
    <DashboardUserContext.Provider value={{ user, isUserLoading, refreshUser, updateUser }}>
      {children}
    </DashboardUserContext.Provider>
  );
}

export function useDashboardUser() {
  return useContext(DashboardUserContext);
}
