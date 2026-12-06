"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { resetAllClientCaches, setCacheUserId } from "@/lib/client-cache";
import { RefreshCw } from "lucide-react";
import TextShimmer from "@/components/forgeui/text-shimmer";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function handleAuthCallback() {
      if (!supabase) {
        router.replace("/dashboard");
        return;
      }

      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (session && session.user) {
          const user = session.user;
          const email = user.email || "";
          const fullName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            email.split("@")[0];
          const avatarUrl = user.user_metadata?.avatar_url || user.user_metadata?.picture;

          resetAllClientCaches();

          const res = await fetch("/api/auth/supabase-sync", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
              accessToken: session.access_token,
              fullName,
              avatarUrl,
              rememberMe: true,
            }),
          });

          const syncData = await res.json();
          if (!res.ok) {
            throw new Error(syncData.error || "Failed to synchronize session");
          }
          if (syncData.userId) {
            setCacheUserId(syncData.userId);
          }
          if (syncData.redirectTo) {
            router.replace(syncData.redirectTo);
            return;
          }
          router.replace("/dashboard");
        } else {
          router.replace("/auth/login");
        }
      } catch (err: any) {
        console.error("Auth callback failed:", err);
        setErrorMsg(err.message || "Failed to finalize authentication");
        setTimeout(() => router.replace("/auth/login"), 2500);
      }
    }

    handleAuthCallback();
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background text-foreground">
      <div className="flex flex-col items-center gap-4 text-center max-w-sm">
        <RefreshCw size={28} className="animate-spin text-primary" />
        <TextShimmer as="h2" duration={1.6} className="text-lg font-bold">
          Securing your session...
        </TextShimmer>
        <p className="text-xs text-muted-foreground">
          {errorMsg ? errorMsg : "Finalizing Google & Supabase authorization. Redirecting you right away."}
        </p>
      </div>
    </div>
  );
}
