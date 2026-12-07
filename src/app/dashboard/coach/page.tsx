"use client";

import { useDashboardUser } from "@/components/dashboard-user-context";
import { CoachFutureClient } from "./coach-client";

export default function CoachPage() {
  const { user } = useDashboardUser();
  const hasAccess = Boolean(
    user?.isPro ||
      user?.isPremium ||
      user?.tier === "pro" ||
      user?.tier === "premium"
  );

  return (
    <CoachFutureClient
      userEmail={user?.email || ""}
      userName={user?.fullName || "Trader"}
      isPro={hasAccess}
    />
  );
}
