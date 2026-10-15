import { getUser } from "@/lib/auth";
import { PrismaClient } from "@prisma/client";
import { CalendarClient } from "./calendar-client";
import { redirect } from "next/navigation";

const prisma = new PrismaClient();

export default async function CalendarPage() {
  const user = await getUser();
  if (!user) redirect("/auth/login");

  const trades = await prisma.trade.findMany({
    where: { userId: user.id },
    orderBy: { openedAt: 'asc' },
  });

  return (
    <div className="space-y-6">
      <CalendarClient trades={JSON.parse(JSON.stringify(trades))} />
    </div>
  );
}
