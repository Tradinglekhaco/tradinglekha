"use client";

import { useDashboardUser } from "@/components/dashboard-user-context";
import { ProFeatureLock } from "@/components/pro-feature-lock";
import { DisciplineBoardClient } from "@/components/discipline-board/discipline-board-client";

export function DisciplineBoardGate() {
  const { user, isUserLoading } = useDashboardUser();
  if (isUserLoading && !user) return null;

  const isPro = Boolean(user?.isPro);

  return (
    <ProFeatureLock
      isPro={isPro}
      title="Discipline Command Center"
      featureName="Process-Weighted Discipline Engine"
      description="Master execution discipline, risk management, and journal completeness across 6 institutional pillars. Build repeatable, professional trading habits."
    >
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-12 w-full bg-background text-foreground">
        <DisciplineBoardClient />
      </div>
    </ProFeatureLock>
  );
}
