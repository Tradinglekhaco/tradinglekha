import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const COOLDOWN_DAYS = 90;
const COOLDOWN_MS = COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

export function parseRenameStatus(accountStatus?: string | null, createdAt?: Date | null) {
  if (!accountStatus || !accountStatus.startsWith("RN_")) {
    return {
      canRename: true,
      daysRemaining: 0,
      lastRenamedAt: null,
      nextAllowedDate: null,
    };
  }

  const timestamp = parseInt(accountStatus.replace("RN_", ""), 10);
  if (isNaN(timestamp)) {
    return {
      canRename: true,
      daysRemaining: 0,
      lastRenamedAt: null,
      nextAllowedDate: null,
    };
  }

  const elapsed = Date.now() - timestamp;
  if (elapsed >= COOLDOWN_MS) {
    return {
      canRename: true,
      daysRemaining: 0,
      lastRenamedAt: new Date(timestamp).toISOString(),
      nextAllowedDate: null,
    };
  }

  const daysRemaining = Math.max(1, Math.ceil((COOLDOWN_MS - elapsed) / (1000 * 60 * 60 * 24)));
  return {
    canRename: false,
    daysRemaining,
    lastRenamedAt: new Date(timestamp).toISOString(),
    nextAllowedDate: new Date(timestamp + COOLDOWN_MS).toISOString(),
  };
}

export async function GET(req: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let accounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        userId: true,
        name: true,
        accountType: true,
        currency: true,
        balance: true,
        accountStatus: true,
        createdAt: true,
      },
    });

    let userTier = String(user.tier || "").toLowerCase();
    // Cross-isolate safety: if cached session still says basic, verify active subscription in DB
    if (userTier === "basic") {
      const freshSub = await prisma.userSubscription.findFirst({
        where: { userId: user.id, status: "active" },
        orderBy: { createdAt: "desc" },
        select: { planType: true, currentPeriodEnd: true },
      });
      if (freshSub && (!freshSub.currentPeriodEnd || new Date(freshSub.currentPeriodEnd) >= new Date())) {
        const rawPlan = (freshSub.planType || "").toLowerCase().trim();
        if (rawPlan === "premium" || rawPlan === "yearly") userTier = "premium";
        else if (rawPlan === "pro" || rawPlan === "monthly") userTier = "pro";
      }
    }
    const isPremium = userTier === "premium";
    const isPro = userTier === "pro" || (userTier !== "basic" && Boolean((user as any).isPro));
    const accountLimit = isPremium ? 3 : isPro ? 2 : 1;

    // 1. Ensure slots exist in the database for the user up to their tier limit
    const defaultSlotNames = ["Primary Account", "Secondary Account", "Additional Account"];
    const defaultCurrencies = ["INR", "USD", "USD"];

    if (accounts.length < accountLimit) {
      const missingIndices = Array.from(
        { length: accountLimit - accounts.length },
        (_, idx) => accounts.length + idx
      );
      const createdSlots = await Promise.all(
        missingIndices.map((i) =>
          prisma.account
            .create({
              data: {
                userId: user.id,
                name: defaultSlotNames[i],
                accountType: i === 0 ? "Primary" : i === 1 ? "Secondary" : "Additional",
                currency: defaultCurrencies[i],
                balance: i === 0 ? 100000 : i === 1 ? 2000 : 5000,
              },
              select: {
                id: true,
                userId: true,
                name: true,
                accountType: true,
                currency: true,
                balance: true,
                accountStatus: true,
                createdAt: true,
              },
            })
            .catch((e) => {
              console.warn("Failed creating default account slot", i + 1, e);
              return null;
            })
        )
      );
      for (const slot of createdSlots) {
        if (slot) accounts.push(slot);
      }
    }

    // 3. Attach 90-day cooldown metadata and mark downgraded accounts (> accountLimit) as read-only
    const mappedAccounts = accounts.map((acc, idx) => {
      const slotNumber = (idx + 1) as 1 | 2 | 3;
      const isReadOnly = slotNumber > accountLimit;
      const cooldown = parseRenameStatus(acc.accountStatus, acc.createdAt);
      return {
        ...acc,
        slotNumber,
        isReadOnly,
        canRename: isReadOnly ? false : cooldown.canRename,
        daysRemaining: cooldown.daysRemaining,
        lastRenamedAt: cooldown.lastRenamedAt,
        nextAllowedDate: cooldown.nextAllowedDate,
      };
    });

    return NextResponse.json({
      success: true,
      accounts: mappedAccounts,
      totalAvailable: mappedAccounts.length,
      tierLimit: accountLimit,
      hasReadOnlyAccounts: mappedAccounts.some((a) => a.isReadOnly),
    });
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

    const cleanName = typeof name === "string" ? name.trim() : "";
    if (cleanName.length > 40) {
      return NextResponse.json({ error: "Account name is limited to 40 characters." }, { status: 400 });
    }

    const existingAccounts = await prisma.account.count({
      where: { userId: user.id },
    });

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
        name: cleanName || "New Trading Profile",
        accountType: accountType || "General",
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

    if (!id) {
      return NextResponse.json({ error: "Account ID is required" }, { status: 400 });
    }

    if (typeof name === "string" && name.trim().length > 40) {
      return NextResponse.json({ error: "Account name is limited to 40 characters." }, { status: 400 });
    }

    const updated = await prisma.account.updateMany({
      where: { id, userId: user.id },
      data: {
        ...(name && { name: name.trim() }),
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
    if (trimmedName.length > 40) {
      return NextResponse.json({ error: "Account name is limited to 40 characters." }, { status: 400 });
    }
    const isPremium = (user as any).tier === "premium";
    const isPro = (user as any).isPro || (user as any).tier === "pro";
    const maxAllowedSlots = isPremium ? 3 : isPro ? 2 : 1;

    // Slot validation
    const slotNum = typeof slot === "number" ? slot : null;
    if (slotNum && slotNum > maxAllowedSlots) {
      return NextResponse.json(
        { error: `Account slot ${slotNum} requires an upgrade to ${slotNum === 2 ? "Pro" : "Premium"}.` },
        { status: 403 }
      );
    }

    // Locate target account
    let targetAccount: any = null;
    const userAccounts = await prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    if (slotNum) {
      targetAccount = userAccounts[slotNum - 1];
    } else if (id) {
      targetAccount = userAccounts.find((a) => a.id === id);
    }

    if (!targetAccount) {
      // If slot account doesn't exist yet, create it
      if (slotNum) {
        const created = await prisma.account.create({
          data: {
            userId: user.id,
            name: trimmedName,
            currency: user.defaultCurrency || "USD",
            accountStatus: `RN_${Date.now()}`,
          },
        });
        const cooldown = parseRenameStatus(created.accountStatus, created.createdAt);
        return NextResponse.json({
          success: true,
          account: {
            ...created,
            canRename: cooldown.canRename,
            daysRemaining: cooldown.daysRemaining,
          },
        });
      }
      return NextResponse.json({ error: "Target account not found" }, { status: 404 });
    }

    // 90-DAY COOLDOWN ENFORCEMENT
    const cooldown = parseRenameStatus(targetAccount.accountStatus, targetAccount.createdAt);

    // If already has the exact same name, return immediately
    if (targetAccount.name.trim() === trimmedName) {
      return NextResponse.json({
        success: true,
        account: {
          ...targetAccount,
          canRename: cooldown.canRename,
          daysRemaining: cooldown.daysRemaining,
        },
      });
    }

    // Enforce 90-day cooldown if not eligible
    if (!cooldown.canRename) {
      const nextDateStr = cooldown.nextAllowedDate
        ? new Date(cooldown.nextAllowedDate).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "in 90 days";

      return NextResponse.json(
        {
          error: `To protect your trade ledger and journal consistency, account names can only be changed once every 90 days. You can change this account name again in ${cooldown.daysRemaining} day(s) on ${nextDateStr}.`,
          canRename: false,
          daysRemaining: cooldown.daysRemaining,
          nextAllowedDate: cooldown.nextAllowedDate,
        },
        { status: 403 }
      );
    }

    // Eligible for rename: update name and stamp RN_<timestamp>
    const updated = await prisma.account.update({
      where: { id: targetAccount.id },
      data: {
        name: trimmedName,
        accountStatus: `RN_${Date.now()}`,
      },
    });

    const newCooldown = parseRenameStatus(updated.accountStatus, updated.createdAt);

    return NextResponse.json({
      success: true,
      account: {
        ...updated,
        canRename: newCooldown.canRename,
        daysRemaining: newCooldown.daysRemaining,
        lastRenamedAt: newCooldown.lastRenamedAt,
        nextAllowedDate: newCooldown.nextAllowedDate,
      },
    });
  } catch (error: any) {
    console.error("Patch Account Error:", error);
    return NextResponse.json({ error: error.message || "Failed to rename account" }, { status: 500 });
  }
}
