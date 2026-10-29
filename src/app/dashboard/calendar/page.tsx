import { CalendarClient } from "./calendar-client";

export const metadata = {
  title: "Trading Calendar | TradingLekha",
  description: "Interactive visual calendar of your trading days, PnL, and performance.",
};

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <CalendarClient />
    </div>
  );
}
