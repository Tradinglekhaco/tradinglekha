import { getUser } from "@/lib/auth";
import { CoachFutureClient } from "./coach-client";

export default async function CoachPage() {
  const user = await getUser();

  return (
    <CoachFutureClient
      userEmail={user?.email || ""}
      userName={user?.fullName || "Trader"}
      isPro={user?.isPro || false}
    />
  );
}
