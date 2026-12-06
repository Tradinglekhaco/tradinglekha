"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useDashboardUser } from "@/components/dashboard-user-context";
import { SettingsClientPage } from "./client-page";

function SettingsPageInner() {
  const { user, isUserLoading } = useDashboardUser();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") ?? undefined;

  if (isUserLoading && !user) {
    return <div className="p-8 text-center text-muted-foreground">Loading Settings...</div>;
  }

  return <SettingsClientPage user={user} initialTab={initialTab} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading Settings...</div>}>
      <SettingsPageInner />
    </Suspense>
  );
}
