"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function PublicNavAuth() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    // Check if session cookie exists or cached in localStorage
    const hasSessionCookie = document.cookie.includes("tradle_session=");
    const cachedUser = localStorage.getItem("tradinglekha_user_profiles");
    if (hasSessionCookie || cachedUser) {
      setIsLoggedIn(true);
    }

    // Optional background verify
    fetch("/api/user/profile", { method: "GET" })
      .then((res) => {
        if (res.ok) setIsLoggedIn(true);
        else if (res.status === 401) setIsLoggedIn(false);
      })
      .catch(() => {});
  }, []);

  if (isLoggedIn) {
    return (
      <Link
        href="/dashboard"
        className="text-sm font-bold text-white bg-emerald-500 px-5 py-2.5 rounded-full hover:bg-emerald-600 hover:scale-105 transition-all shadow-md whitespace-nowrap shrink-0"
      >
        Go to Dashboard &rarr;
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3 shrink-0">
      <Link
        href="/auth/login"
        className="text-sm font-bold text-zinc-500 dark:text-zinc-400 hover:text-foreground transition-colors hidden sm:inline-block whitespace-nowrap shrink-0"
      >
        Log in
      </Link>
      <Link
        href="/auth/signup"
        className="text-sm font-bold text-white bg-zinc-900 dark:text-zinc-900 dark:bg-white px-5 py-2.5 rounded-full hover:scale-105 transition-transform shadow-md whitespace-nowrap shrink-0"
      >
        Get Started
      </Link>
    </div>
  );
}
