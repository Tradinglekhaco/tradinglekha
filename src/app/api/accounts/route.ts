import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getUser } from "@/lib/auth";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const accounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ success: true, accounts });
  } catch (error: any) {
    console.error("Get Accounts Error:", error);
    return NextResponse.json({ error: "Failed to fetch accounts" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, accountType, currency, balance } = await req.json();

    // Check existing accounts
    const existingAccounts = await prisma.account.count({
      where: { userId: user.id },
    });

    // Enforce limits based on user plan:
    // Basic (Free): 1, Pro: 2, Premium: 3
    const isPremium = (user as any).tier === "premium";
    const isPro = (user as any).isPro || (user as any).tier === "pro";
    const accountLimit = isPremium ? 3 : isPro ? 2 : 1;

    if (existingAccounts >= accountLimit) {
      return NextResponse.json(
        {
          error: `Profile quota reached. Your current plan allows up to ${accountLimit} profile(s). Upgrade to add more.`,
        },
        { status: 403 }
      );
    }

    const newAccount = await prisma.account.create({
      data: {
        userId: user.id,
        name: name || "New Trading Profile",
        accountType: accountType || "Indian F&O & Equities",
        currency: currency || user.defaultCurrency || "INR",
        balance: balance ? Number(balance) : 0,
      },
    });

    return NextResponse.json({ success: true, account: newAccount });
  } catch (error: any) {
    console.error("Create Account Error:", error);
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { id, name, accountType, currency, balance, profiles } = body;

    // Batch update from custom profile system
    if (Array.isArray(profiles)) {
      const isPremium = (user as any).tier === "premium";
      const isPro = (user as any).isPro || (user as any).tier === "pro";
      const accountLimit = isPremium ? 3 : isPro ? 2 : 1;

      const allowedProfiles = profiles.slice(0, accountLimit);

      for (const prof of allowedProfiles) {
        if (prof.id && prof.id.startsWith("acc-")) {
          await prisma.account.updateMany({
            where: { id: prof.id, userId: user.id },
            data: {
              name: prof.name,
              accountType: prof.marketType || prof.accountType,
              currency: prof.currency,
              balance: prof.startingCapital ? Number(prof.startingCapital) : 0,
            },
          });
        }
      }
      return NextResponse.json({ success: true, count: allowedProfiles.length });
    }

    // Single account update
    if (!id) {
      return NextResponse.json({ error: "Account ID is required" }, { status: 400 });
    }

    const updated = await prisma.account.updateMany({
      where: { id, userId: user.id },
      data: {
        ...(name && { name }),
        ...(accountType && { accountType }),
        ...(currency && { currency }),
        ...(balance !== undefined && { balance: Number(balance) }),
      },
    });

    return NextResponse.json({ success: true, updated });
  } catch (error: any) {
    console.error("Update Account Error:", error);
    return NextResponse.json({ error: "Failed to update account" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, slot, name } = await req.json();
    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Account name is required" }, { status: 400 });
    }

    const trimmedName = name.trim();
    const isPremium = (user as any).tier === "premium";
    const isPro = (user as any).isPro || (user as any).tier === "pro";
    const maxAllowedSlots = isPremium ? 3 : isPro ? 2 : 1;

    // If slot number is provided (1, 2, or 3)
    if (typeof slot === "number") {
      if (slot > maxAllowedSlots) {
        return NextResponse.json(
          { error: `Account slot ${slot} requires an upgrade to ${slot === 2 ? "Pro" : "Premium"}.` },
          { status: 403 }
        );
      }

      const userAccounts = await prisma.account.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
      });

      if (userAccounts[slot - 1]) {
        const updated = await prisma.account.update({
          where: { id: userAccounts[slot - 1].id },
          data: { name: trimmedName },
        });
        return NextResponse.json({ success: true, account: updated });
      } else {
        // Create account for this slot
        const created = await prisma.account.create({
          data: {
            userId: user.id,
            name: trimmedName,
            currency: user.defaultCurrency || "USD",
          },
        });
        return NextResponse.json({ success: true, account: created });
      }
    }

    // If ID is provided
    if (id) {
      const updated = await prisma.account.updateMany({
        where: { id, userId: user.id },
        data: { name: trimmedName },
      });
      return NextResponse.json({ success: true, updated });
    }

    return NextResponse.json({ error: "Missing account ID or slot" }, { status: 400 });
  } catch (error: any) {
    console.error("Patch Account Error:", error);
    return NextResponse.json({ error: error.message || "Failed to rename account" }, { status: 500 });
  }
}
