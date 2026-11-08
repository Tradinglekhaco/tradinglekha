import { getUser } from "@/lib/auth";
import { ProFeatureLock } from "@/components/pro-feature-lock";
import { DisciplineBoardClient } from "@/components/discipline-board/discipline-board-client";

export const metadata = {
  title: "Discipline Command Center | TradingLekha",
  description: "Audit execution discipline, risk limits, and journal quality across 6 institutional pillars. Process over raw profit.",
};

export default async function DisciplineBoardPage() {
  const user = await getUser();
  if (!user) return null;

  const isPro = !!user.isPro;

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
