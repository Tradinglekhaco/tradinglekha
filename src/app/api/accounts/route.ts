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
      include: {
        brokerConnections: true,
      },
    });

    const userTier = String(user.tier || "").toLowerCase();
    const isPremium = userTier === "premium";
    const isPro = userTier === "pro" || Boolean((user as any).isPro);
    const accountLimit = isPremium ? 3 : isPro ? 2 : 1;

    // 1. Ensure slots exist in the database for the user up to their tier limit
    const defaultSlotNames = ["Primary Account", "Secondary Account", "Additional Account"];
    const defaultCurrencies = ["INR", "USD", "USD"];

    if (accounts.length < accountLimit) {
      for (let i = accounts.length; i < accountLimit; i++) {
        try {
          const created = await prisma.account.create({
            data: {
              userId: user.id,
              name: defaultSlotNames[i],
              accountType: i === 0 ? "Primary" : i === 1 ? "Secondary" : "Additional",
              currency: defaultCurrencies[i],
              balance: i === 0 ? 100000 : i === 1 ? 2000 : 5000,
            },
            include: {
              brokerConnections: true,
            },
          });
          accounts.push(created);
        } catch (e) {
          console.warn("Failed creating default account slot", i + 1, e);
        }
      }
    }

    // 2. Auto-heal: If database accounts currently have default/generic names,
    // inspect the user's trades to see if they previously logged trades with custom names
    // (e.g. "Main Account", "Binary Account", "The Additional Only")
    const genericNames = [
      "primary account",
      "secondary account",
      "additional account",
      "new trading profile",
      "trading account",
      "general",
      "account 1",
      "account 2",
      "account 3",
    ];

    const needsHealing = accounts.some((a) => genericNames.includes(a.name.trim().toLowerCase()));

    if (needsHealing) {
      try {
        const trades = await prisma.trade.findMany({
          where: { userId: user.id },
          select: {
            tradeMetadata: true,
            assetClass: true,
            account: { select: { name: true } },
          },
          take: 100,
          orderBy: { openedAt: "desc" },
        });

        const detectedNames: { [key: number]: string } = {};

        for (const t of trades) {
          const meta = (t.tradeMetadata && typeof t.tradeMetadata === "object" ? t.tradeMetadata : {}) as any;
          const metaName = meta.accountName || meta.account_name;
          const cat = String(meta.accountCategory || meta.accountId || "").toLowerCase();

          // Slot 1 (Primary / Main)
          if (!detectedNames[0]) {
            if (cat === "profile_1" || cat === "main" || !cat) {
              if (metaName && !genericNames.includes(metaName.toLowerCase())) {
                detectedNames[0] = metaName.trim();
              }
            }
          }

          // Slot 2 (Secondary / Binary)
          if (!detectedNames[1]) {
            if (cat === "profile_2" || cat === "secondary" || cat === "binary" || t.assetClass === "Binary") {
              if (metaName && !genericNames.includes(metaName.toLowerCase())) {
                detectedNames[1] = metaName.trim();
              } else if (t.assetClass === "Binary" && !detectedNames[1]) {
                detectedNames[1] = "Binary Account";
              }
            }
          }

          // Slot 3 (Additional / Gold / Commodity)
          if (!detectedNames[2]) {
            if (cat === "profile_3" || cat === "additional" || cat === "other") {
              if (metaName && !genericNames.includes(metaName.toLowerCase())) {
                detectedNames[2] = metaName.trim();
              }
            }
          }
        }

        // Apply detected custom names to the database accounts if they had generic names
        for (let i = 0; i < accounts.length && i < 3; i++) {
          const acc = accounts[i];
          const customName = detectedNames[i];
          if (customName && genericNames.includes(acc.name.trim().toLowerCase())) {
            await prisma.account.update({
              where: { id: acc.id },
              data: { name: customName },
            });
            acc.name = customName;
          }
        }
      } catch (err) {
        console.warn("Auto-heal accounts from trades error:", err);
      }
    }

    // 3. Attach 90-day cooldown metadata and restrict to permitted tier limit
    const permittedAccounts = accounts.slice(0, accountLimit);
    const mappedAccounts = permittedAccounts.map((acc, idx) => {
      const cooldown = parseRenameStatus(acc.accountStatus, acc.createdAt);
      return {
        ...acc,
        slotNumber: (idx + 1) as 1 | 2 | 3,
        canRename: cooldown.canRename,
        daysRemaining: cooldown.daysRemaining,
        lastRenamedAt: cooldown.lastRenamedAt,
        nextAllowedDate: cooldown.nextAllowedDate,
      };
    });

    return NextResponse.json({
      success: true,
      accounts: mappedAccounts.slice(0, accountLimit),
      totalAvailable: mappedAccounts.length,
      tierLimit: accountLimit,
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
        name: name || "New Trading Profile",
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
