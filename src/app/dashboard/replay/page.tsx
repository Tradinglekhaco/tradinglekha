import { ReplayClientGate } from "./replay-client";

export const metadata = {
  title: "Trade Replay | TradingLekha",
  description: "Bar-by-bar Trade Replay powered by TradingView chart engine.",
};

export default function TradeReplayPage() {
  return <ReplayClientGate />;
}
