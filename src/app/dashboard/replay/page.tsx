import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Crown, Lock, ArrowRight } from "lucide-react";
import { ReplayComingSoonLock } from "@/components/replay/replay-coming-soon-lock";

export const metadata = {
  title: "Trade Replay | TradingLekha",
  description: "Bar-by-bar Trade Replay powered by TradingView chart engine.",
};

export default async function TradeReplayPage() {
  const user = await getUser();
  if (!user) redirect("/auth/login");

  const isPremium = user?.tier === "premium" || user?.isPremium;

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Trade Replay
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 tracking-wider font-mono uppercase">
              PREMIUM
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Step through past trades bar-by-bar using the TradingView chart engine.
          </p>
        </div>
      </div>

      {isPremium ? (
        <ReplayComingSoonLock userEmail={user?.email || ""} />
      ) : (
        <div className="relative w-full min-h-[420px] rounded-2xl border border-border bg-card flex flex-col items-center justify-center p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center mb-4">
            <Crown size={22} />
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary border border-border text-[11px] font-semibold text-muted-foreground mb-3">
            <Lock size={12} />
            <span>Premium Feature</span>
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">
            Trade Replay is Exclusive to Premium
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mb-6">
            Only Premium members can access Bar-by-Bar Trade Replay. Upgrade your plan to unlock interactive chart playback and execution review.
          </p>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-foreground text-background text-sm font-bold hover:opacity-90 transition-all shadow-sm"
          >
            <span>Upgrade to Premium</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </div>
  );
}
