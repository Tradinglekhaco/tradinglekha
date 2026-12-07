"use client";

import { useDashboardUser } from "@/components/dashboard-user-context";
import { ProFeatureLock } from "@/components/pro-feature-lock";
import { CoachFutureClient } from "./coach-client";

export default function CoachPage() {
  const { user, isUserLoading } = useDashboardUser();
  if (isUserLoading && !user) return null;

  const hasAccess = Boolean(
    user?.isPro ||
      user?.isPremium ||
      user?.tier === "pro" ||
      user?.tier === "premium"
  );

  return (
    <ProFeatureLock
      isPro={hasAccess}
      title="Coach Platform"
      featureName="Coach Platform"
      description="A dedicated workspace for trading educators and mentors to review student journals, annotate execution mistakes, and teach structured playbooks."
    >
      <CoachFutureClient
        userEmail={user?.email || ""}
        userName={user?.fullName || "Trader"}
        isPro={hasAccess}
      />
    </ProFeatureLock>
  );
}
