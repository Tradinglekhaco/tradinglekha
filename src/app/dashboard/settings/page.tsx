import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SettingsClientPage } from "./client-page";
import { Suspense } from "react";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const user = await getUser();
  
  if (!user) {
    redirect("/auth/login");
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading Settings...</div>}>
      <SettingsClientPage user={user} initialTab={resolvedSearchParams?.tab} />
    </Suspense>
  );
}
