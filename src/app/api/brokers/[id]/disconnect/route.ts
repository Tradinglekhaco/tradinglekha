import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const connection = await prisma.brokerConnection.findFirst({
      where: { id, userId: user.id },
    });

    if (connection) {
      // If MT4/MT5, clean up MetaApi cloud terminal
      const metaApiId = (connection.metadata as any)?.metaApiAccountId;
      const metaToken = process.env.METAAPI_API_TOKEN;
      if (metaApiId && metaToken) {
        try {
          await fetch(`https://mt-provisioning-api-v1.agiliumtrade.agiliumtrade.ai/users/current/accounts/${metaApiId}`, {
            method: "DELETE",
            headers: { "auth-token": metaToken },
          });
        } catch (e) {
          console.warn("MetaApi account cleanup warning:", e);
        }
      }

      await prisma.brokerConnection.delete({
        where: { id: connection.id },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Broker connection successfully removed",
    });
  } catch (error: any) {
    console.error("Broker Disconnect API Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to disconnect broker" },
      { status: 500 }
    );
  }
}
