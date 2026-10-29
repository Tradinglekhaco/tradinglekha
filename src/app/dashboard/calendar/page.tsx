import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CalendarClient } from "./calendar-client";
import { redirect } from "next/navigation";

export default async function CalendarPage() {
  const user = await getUser();
  if (!user) redirect("/auth/login");

  const [trades, userAccounts] = await Promise.all([
    prisma.trade.findMany({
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
        source: true,
        brokerName: true,
        brokerTradeId: true,
        account: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { openedAt: "asc" },
    }),
    prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, currency: true },
    }),
  ]);

  const mappedTrades = trades.map((t) => {
    let cat = "profile_1";
    const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;

    if (meta.accountCategory) {
      const mc = String(meta.accountCategory).toLowerCase();
      if (mc === "profile_2" || mc === "secondary" || mc === "binary") cat = "profile_2";
      else if (mc === "profile_3" || mc === "additional" || mc === "other") cat = "profile_3";
      else cat = "profile_1";
    } else if (meta.accountId) {
      const ma = String(meta.accountId).toLowerCase();
      if (ma === "profile_2" || ma === "secondary" || ma === "binary") cat = "profile_2";
      else if (ma === "profile_3" || ma === "additional" || ma === "other") cat = "profile_3";
      else cat = "profile_1";
    } else if (userAccounts[1] && t.accountId === userAccounts[1].id) {
      cat = "profile_2";
    } else if (userAccounts[2] && t.accountId === userAccounts[2].id) {
      cat = "profile_3";
    } else if (userAccounts[0] && t.accountId === userAccounts[0].id) {
      cat = "profile_1";
    } else if (t.assetClass === "Binary" || (t.account && t.account.name.toLowerCase().includes("binary"))) {
      cat = "profile_2";
    } else if (t.account && (t.account.name.toLowerCase().includes("gold") || t.account.name.toLowerCase().includes("additional") || t.account.name.toLowerCase().includes("commodity"))) {
      cat = "profile_3";
    }

    const defaultName = cat === "profile_2" 
      ? (userAccounts[1]?.name || "Secondary Account") 
      : cat === "profile_3" 
      ? (userAccounts[2]?.name || "Additional Account") 
      : (userAccounts[0]?.name || "Primary Account");

    const accountName = meta.accountName || t.account?.name || defaultName;

    return {
      ...t,
      accountCategory: cat,
      accountName,
    };
  });

  return (
    <div className="space-y-6">
      <CalendarClient 
        trades={JSON.parse(JSON.stringify(mappedTrades))} 
        initialAccounts={JSON.parse(JSON.stringify(userAccounts))}
      />
    </div>
  );
}
