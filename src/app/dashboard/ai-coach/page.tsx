import { ProFeatureLock } from "@/components/pro-feature-lock";
import { getUser } from "@/lib/auth";
import { CoachClient } from "./coach-client";

export default async function AICoachPage() {
  const user = await getUser();
  return (
    <ProFeatureLock isPro={user?.isPro || false} title="AI Trading Coach" description="Unlock the AI Coach to automatically analyze your behavioral leaks and get personalized performance feedback.">
      <CoachClient />
    </ProFeatureLock>
  );
}
