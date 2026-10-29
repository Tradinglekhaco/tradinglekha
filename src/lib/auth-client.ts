/**
 * Client-side Authentication and Logout Utilities
 */

export async function performLogout(redirectTo: string = "/"): Promise<void> {
  try {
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
        "tradle_user",
      ];
      cookiesToClear.forEach((name) => {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
      });
    }

    // 3. Clear client-side storage
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("tradinglekha_user");
        localStorage.removeItem("tradinglekha_token");
        localStorage.removeItem("tradinglekha_tier");
        localStorage.removeItem("tradinglekha_active_account");
        sessionStorage.clear();
      } catch (err) {
        console.warn("Storage clearance error:", err);
      }

      // 4. Force clean page reload to landing page
      window.location.href = redirectTo;
    }
  }
}
