import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { signToken } from "@/lib/auth";
import { getOpsActor } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const mode = body.mode === "existing" ? "existing" : "create";
    const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const tier = body.tier === "premium" || body.tier === "pro" ? body.tier : "basic";
    const roleLabel =
      typeof body.roleLabel === "string" && body.roleLabel.trim()
        ? body.roleLabel.trim().slice(0, 32)
        : "Promoter";

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!rawEmail || !emailRegex.test(rawEmail)) {
      return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
    }
    if (!password || password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({
      where: { email: rawEmail },
      select: {
        id: true,
        email: true,
        fullName: true,
        username: true,
        avatarUrl: true,
        passwordHash: true,
        createdAt: true,
      },
    });

    let targetUser: {
      id: string;
      email: string;
      fullName: string | null;
      username: string | null;
      avatarUrl: string | null;
      createdAt: Date;
    };
    let resolvedTier: "basic" | "pro" | "premium" = tier;

    if (mode === "existing") {
      if (!existing) {
        return NextResponse.json(
          { error: "No account found with this email." },
          { status: 404 }
        );
      }

      if (!existing.passwordHash) {
        // Account was created via Google OAuth or OTP without a password yet;
        // allow Admin to set its initial password so a Promoter ID Card can be issued.
        const initialHash = await bcrypt.hash(password, 10);
        await prisma.user.update({
          where: { id: existing.id },
          data: { passwordHash: initialHash },
        });
      } else {
        const passwordMatch = await bcrypt.compare(password, existing.passwordHash);
        if (!passwordMatch) {
          return NextResponse.json(
            { error: "Email and password do not match. Cannot issue ID card." },
            { status: 401 }
          );
        }
      }

      targetUser = existing;

      // Read their current active subscription tier
      const activeSub = await prisma.userSubscription.findFirst({
        where: { userId: existing.id, status: "active" },
        orderBy: { createdAt: "desc" },
      });
      if (activeSub) {
        const rawPlan = (activeSub.planType || "").toLowerCase();
        resolvedTier =
          rawPlan === "premium" || rawPlan === "yearly"
            ? "premium"
            : rawPlan === "pro" || rawPlan === "monthly"
            ? "pro"
            : "basic";
      } else {
        resolvedTier = "basic";
      }
    } else {
      if (existing) {
        return NextResponse.json(
          {
            error:
              "An account with this email already exists. Switch to 'Existing Account' to verify its password and generate an ID card.",
          },
          { status: 409 }
        );
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const created = await prisma.user.create({
        data: {
          email: rawEmail,
          passwordHash: hashedPassword,
          fullName: fullName || rawEmail.split("@")[0],
        },
      });
      const seed = (fullName || created.id.substring(0, 8)).replace(/\s+/g, "");
      const avatarUrl = `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(
        seed
      )}&backgroundColor=transparent`;

      targetUser = await prisma.user.update({
        where: { id: created.id },
        data: { avatarUrl },
        select: {
          id: true,
          email: true,
          fullName: true,
          username: true,
          avatarUrl: true,
          createdAt: true,
        },
      });

      if (tier === "pro" || tier === "premium") {
        const now = new Date();
        const end = new Date(now);
        end.setFullYear(end.getFullYear() + 1);

        await prisma.userSubscription.create({
          data: {
            userId: targetUser.id,
            planType: tier,
            status: "active",
            createdAt: now,
            currentPeriodEnd: end,
            stripeCustomerId: `promoter_${Date.now()}`,
          },
        });
      }
    }

    const qrToken = await signToken(
      { userId: targetUser.id, type: "qr_login" },
      true
    );

    return NextResponse.json(
      {
        success: true,
        existed: mode === "existing",
        user: {
          id: targetUser.id,
          email: targetUser.email,
          fullName: targetUser.fullName,
          username: targetUser.username,
          avatarUrl: targetUser.avatarUrl,
          createdAt: targetUser.createdAt,
          tier: resolvedTier,
          roleLabel,
        },
        qrToken,
        qrLoginPath: `/api/auth/qr?token=${encodeURIComponent(qrToken)}`,
      },
      { status: mode === "existing" ? 200 : 201 }
    );
  } catch (error) {
    console.error("Admin Promoter Account Error:", error);
    return NextResponse.json(
      { error: "Failed to process promoter account & ID card" },
      { status: 500 }
    );
  }
}
