import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CalendarClient } from "./calendar-client";
import { redirect } from "next/navigation";

export default async function CalendarPage() {
  const user = await getUser();
  if (!user) redirect("/auth/login");

  const trades = await prisma.trade.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      openedAt: true,
      closedAt: true,
      pnl: true,
      realizedPnl: true,
      currency: true,
      symbol: true,
      side: true,
      assetClass: true,
      lessonLearned: true,
      tradeMetadata: true,
      psychology: true,
      entryReason: true,
      exitReason: true,
      accountId: true,
    },
    orderBy: { openedAt: "asc" },
  });

  return (
    <div className="space-y-6">
      <CalendarClient trades={JSON.parse(JSON.stringify(trades))} />
    </div>
  );
}
