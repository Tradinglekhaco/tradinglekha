"use client";

import { performLogout } from "@/lib/auth-client";

export function LogoutButton() {
  return (
    <button
      onClick={() => performLogout("/")}
      className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
    >
      Log out
    </button>
  );
}
