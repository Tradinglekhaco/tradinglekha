/**
 * Client-side Authentication and Logout Utilities
 */
import { resetAllClientCaches } from "@/lib/client-cache";
import { supabase } from "@/lib/supabase";

export async function performLogout(redirectTo: string = "/"): Promise<void> {
  try {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    // 1. Call server logout endpoint to clear httpOnly cookies
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }).catch((err) => {
      console.warn("Server logout request failed:", err);
    });
  } catch (e) {
    console.error("Logout error:", e);
  } finally {
    // 2. Clear client-accessible cookies
    if (typeof document !== "undefined") {
      const cookiesToClear = [
        "tradle_session",
        "auth-token",
        "mock_tier",
        "mock_pro",
        "tradle_user",
      ];
      cookiesToClear.forEach((name) => {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
      });
    }

    // 3. Purge ALL client-side memory, sessionStorage, and localStorage caches
    if (typeof window !== "undefined") {
      try {
        resetAllClientCaches();
      } catch (err) {
        console.warn("Storage clearance error:", err);
      }

      // 4. Force clean page reload to landing page
      window.location.href = redirectTo;
    }
  }
}
