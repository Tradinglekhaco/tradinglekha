import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ReplayComingSoonLock } from "@/components/replay/replay-coming-soon-lock";

export const metadata = {
  title: "Trade Replay | TradingLekha",
  description: "Bar-by-bar Trade Replay powered by TradingView chart engine.",
};

export default async function TradeReplayPage() {
  const user = await getUser();
  if (!user) redirect("/auth/login");

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Trade Replay
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Step through past trades bar-by-bar using the TradingView chart engine.
          </p>
        </div>
      </div>

      <ReplayComingSoonLock userEmail={user?.email || ""} />
    </div>
  );
}
