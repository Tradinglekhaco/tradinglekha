"use client";

import { useDashboardUser } from "@/components/dashboard-user-context";
import { CoachFutureClient } from "./coach-client";

export default function CoachPage() {
  const { user } = useDashboardUser();

  return (
    <CoachFutureClient
      userEmail={user?.email || ""}
      userName={user?.fullName || "Trader"}
      isPro={Boolean(user?.isPro)}
    />
  );
}
