import { getUser } from "@/lib/auth";
import { ProFeatureLock } from "@/components/pro-feature-lock";
import { DisciplineBoardClient } from "@/components/discipline-board/discipline-board-client";

export const metadata = {
  title: "Discipline Engine & Board | TradingLekha",
  description: "Rank process discipline, risk limits, and journal quality across 6 weighted pillars. Process over raw profit.",
};

export default async function DisciplineBoardPage() {
  const user = await getUser();
  if (!user) return null;

  const isPro = !!user.isPro;

  return (
    <ProFeatureLock 
      isPro={isPro} 
      title="Discipline Engine & Board" 
      featureName="Process-Weighted Discipline Engine"
      description="Compete on execution discipline, risk management, and journal completeness rather than raw gambling leverage. Unlock the 6-pillar Discipline Engine with Pro."
    >
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out pb-12 w-full">
        <DisciplineBoardClient />
      </div>
    </ProFeatureLock>
  );
}
