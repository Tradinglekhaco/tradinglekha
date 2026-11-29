import { Suspense } from "react";
import { getUser } from "@/lib/auth";
import { PlaybookClientPage } from "./client-page";

export default async function PlaybookPage() {
  const user = await getUser();
  const userTier =
    user?.tier ||
    ((user as any)?.isPremium ? "premium" : user?.isPro ? "pro" : "basic");

  return (
    <Suspense fallback={null}>
      <PlaybookClientPage userTier={userTier} />
    </Suspense>
  );
}
