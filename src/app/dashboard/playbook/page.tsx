"use client";

import { Suspense } from "react";
import { useDashboardUser } from "@/components/dashboard-user-context";
import { PlaybookClientPage } from "./client-page";

export default function PlaybookPage() {
  const { user } = useDashboardUser();
  const userTier =
    user?.tier ||
    (user?.isPremium ? "premium" : user?.isPro ? "pro" : "basic");

  return (
    <Suspense fallback={null}>
      <PlaybookClientPage userTier={userTier} />
    </Suspense>
  );
}
