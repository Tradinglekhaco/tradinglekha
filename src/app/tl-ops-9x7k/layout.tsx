import { getOpsActor } from "@/lib/admin-auth";
import { AdminClientLayout } from "./admin-client-layout";
import { OpsLoginGate } from "./ops-login-gate";

export const dynamic = "force-dynamic";

export default async function OpsPortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const actor = await getOpsActor();
  if (!actor) {
    return <OpsLoginGate />;
  }

  return <AdminClientLayout user={actor}>{children}</AdminClientLayout>;
}
