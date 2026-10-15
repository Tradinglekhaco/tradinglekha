"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      // Basic fetch to an auth logout endpoint if one exists, or just clear cookie
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      document.cookie = "auth-token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      router.push("/auth/login");
      router.refresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <button
      onClick={handleLogout}
      className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
    >
      Log out
    </button>
  );
}
