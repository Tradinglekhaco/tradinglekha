import { NextRequest, NextResponse } from "next/server";
import { getOpsActor } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { getRazorpayKeys } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

interface RazorpayPaymentItem {
  id: string;
  order_id?: string | null;
  amount: number; // paise
  currency: string;
  status: string;
  method?: string;
  email?: string;
  contact?: string;
  fee?: number;
  tax?: number;
  vpa?: string | null;
  bank?: string | null;
  wallet?: string | null;
  card_id?: string | null;
  description?: string | null;
  error_description?: string | null;
  created_at: number; // unix seconds
}

export async function GET() {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [activeSubscriptions, transactions, pendingRefunds] = await Promise.all([
      prisma.userSubscription
        .findMany({
          where: { status: "active" },
          select: { userId: true, planType: true, currentPeriodEnd: true, createdAt: true },
        })
        .catch((err) => {
          console.warn("Admin subscriptions userSubscription query warning:", err);
          return [];
        }),
      prisma.paymentTransaction
        .findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
          include: {
            user: {
              select: { id: true, fullName: true, email: true, username: true },
            },
            refundRequests: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { id: true, status: true, reason: true, createdAt: true },
            },
          },
        })
        .catch((err) => {
          console.warn("Admin subscriptions paymentTransaction query warning:", err);
          return [];
        }),
      prisma.refundRequest
        .count({
          where: { status: { in: ["under_review", "pending"] } },
        })
        .catch((err) => {
          console.warn("Admin subscriptions refundRequest count warning:", err);
          return 0;
        }),
    ]);

    // Active paid subscriber counts (unique users)
    const userTierMap = new Map<string, "pro" | "premium">();
    for (const sub of activeSubscriptions) {
      const raw = (sub.planType || "").toLowerCase().trim();
      const mapped =
        raw === "premium" || raw === "yearly"
          ? "premium"
          : raw === "pro" || raw === "monthly"
          ? "pro"
          : null;
      if (mapped) {
        if (mapped === "premium" || !userTierMap.has(sub.userId)) {
          userTierMap.set(sub.userId, mapped);
        }
      }
    }

    let proCount = 0;
    let premiumCount = 0;
    userTierMap.forEach((tier) => {
      if (tier === "premium") premiumCount++;
      else proCount++;
    });

    // Live monthly calculations from actual captured PaymentTransaction rows
    let monthlyRevenueInr = 0;
    let totalRevenueInr = 0;
    const monthlyPayingUserIds = new Set<string>();

    for (const tx of transactions) {
      if (tx.status !== "captured") continue;
      const amt = Number(tx.amount || 0);
      const inrAmt = (tx.currency || "INR").toUpperCase() === "USD" ? amt * 86 : amt;
      totalRevenueInr += inrAmt;
      if (tx.createdAt >= startOfMonth) {
        monthlyRevenueInr += inrAmt;
        monthlyPayingUserIds.add(tx.userId);
      }
    }

    // Fetch live Razorpay payments when credentials are configured
    const { keyId, keySecret, isConfigured } = getRazorpayKeys();
    const razorpayConfigured = Boolean(isConfigured && !keyId.includes("placeholder"));
    const razorpayPaymentsMap = new Map<string, RazorpayPaymentItem>();
    let razorpayPayments: RazorpayPaymentItem[] = [];
    let razorpayError: string | null = null;

    if (razorpayConfigured) {
      try {
        const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const rzpRes = await fetch("https://api.razorpay.com/v1/payments?count=100", {
          headers: { Authorization: `Basic ${basicAuth}` },
          cache: "no-store",
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (rzpRes.ok) {
          const rzpJson = await rzpRes.json();
          const items: RazorpayPaymentItem[] = Array.isArray(rzpJson?.items) ? rzpJson.items : [];
          razorpayPayments = items;
          for (const p of items) {
            if (p.id) razorpayPaymentsMap.set(p.id, p);
            if (p.order_id) razorpayPaymentsMap.set(p.order_id, p);
          }
        } else {
          razorpayError = `Razorpay API returned ${rzpRes.status}`;
        }
      } catch (err: any) {
        razorpayError = err?.message || "Could not reach Razorpay API";
      }
    }

    // Match Razorpay customer emails to registered users when PaymentTransaction is absent
    const rzpEmails = Array.from(
      new Set(
        razorpayPayments
          .map((p) => (p.email || "").trim().toLowerCase())
          .filter(Boolean)
      )
    );
    const matchedUsersByEmail = new Map<string, { id: string; fullName: string | null; email: string }>();
    if (rzpEmails.length > 0) {
      const matchedUsers = await prisma.user
        .findMany({
          where: { email: { in: rzpEmails } },
          select: { id: true, fullName: true, email: true },
        })
        .catch(() => []);
      for (const u of matchedUsers) {
        if (u.email) matchedUsersByEmail.set(u.email.toLowerCase(), u);
      }
    }

    // Include captured Razorpay payments not already in PaymentTransaction in revenue metrics
    const seenPaymentIds = new Set(transactions.map((tx) => tx.paymentId).filter(Boolean) as string[]);
    const seenOrderIds = new Set(transactions.map((tx) => tx.orderId).filter(Boolean));
    for (const p of razorpayPayments) {
      if (p.status !== "captured") continue;
      if (seenPaymentIds.has(p.id) || (p.order_id && seenOrderIds.has(p.order_id))) continue;
      const amt = Number((p.amount || 0) / 100);
      const inrAmt = (p.currency || "INR").toUpperCase() === "USD" ? amt * 86 : amt;
      totalRevenueInr += inrAmt;
      const paidAt = new Date((p.created_at || 0) * 1000);
      if (paidAt >= startOfMonth) {
        monthlyRevenueInr += inrAmt;
        const emailKey = (p.email || "").trim().toLowerCase();
        const userIdKey = matchedUsersByEmail.get(emailKey)?.id || emailKey || p.id;
        monthlyPayingUserIds.add(userIdKey);
      }
    }

    const formattedTransactions = transactions.map((tx) => {
      const rzp =
        (tx.paymentId && razorpayPaymentsMap.get(tx.paymentId)) ||
        razorpayPaymentsMap.get(tx.orderId) ||
        null;

      return {
        id: tx.id,
        orderId: tx.orderId,
        paymentId: tx.paymentId || rzp?.id || null,
        userId: tx.userId,
        userName: tx.user?.fullName || "Trader",
        userEmail: tx.user?.email || rzp?.email || "—",
        plan: tx.plan,
        billingCycle: tx.billingCycle,
        amount: Number(tx.amount || 0),
        currency: tx.currency || "INR",
        status: tx.status,
        method: rzp?.method || null,
        fee: typeof rzp?.fee === "number" ? rzp.fee / 100 : null,
        tax: typeof rzp?.tax === "number" ? rzp.tax / 100 : null,
        contact: rzp?.contact || null,
        vpa: rzp?.vpa || null,
        refundRequest: tx.refundRequests?.[0] || null,
        createdAt: tx.createdAt.toISOString(),
      };
    });

    const formattedRazorpayFeed = razorpayPayments.map((p) => {
      const matchedTx = transactions.find(
        (tx) => tx.paymentId === p.id || tx.orderId === p.order_id
      );
      const emailKey = (p.email || "").trim().toLowerCase();
      const matchedUser = matchedUsersByEmail.get(emailKey);
      return {
        id: p.id,
        orderId: p.order_id || "—",
        userName: matchedTx?.user?.fullName || matchedUser?.fullName || "Razorpay Customer",
        userEmail: matchedTx?.user?.email || matchedUser?.email || p.email || "—",
        plan: matchedTx?.plan || p.description || "Subscription",
        billingCycle: matchedTx?.billingCycle || "—",
        amount: Number((p.amount || 0) / 100),
        currency: p.currency || "INR",
        status: p.status,
        method: p.method || "—",
        fee: typeof p.fee === "number" ? p.fee / 100 : 0,
        tax: typeof p.tax === "number" ? p.tax / 100 : 0,
        contact: p.contact || "—",
        vpa: p.vpa || p.bank || p.wallet || "—",
        errorDescription: p.error_description || null,
        createdAt: new Date(p.created_at * 1000).toISOString(),
      };
    });

    return NextResponse.json({
      summary: {
        activeSubscribers: proCount + premiumCount,
        proCount,
        premiumCount,
        monthlyRevenueInr: Math.round(monthlyRevenueInr),
        monthlyPayingUsers: monthlyPayingUserIds.size,
        totalRevenueInr: Math.round(totalRevenueInr),
        pendingRefunds,
      },
      razorpayConfigured,
      razorpayError,
      transactions: formattedTransactions,
      razorpayPayments: formattedRazorpayFeed,
    });
  } catch (error: any) {
    console.error("Admin subscriptions GET error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to load subscription telemetry" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await getOpsActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const { refundRequestId, action } = body as {
      refundRequestId?: string;
      action?: "approved" | "rejected";
    };

    if (!refundRequestId || (action !== "approved" && action !== "rejected")) {
      return NextResponse.json({ error: "Invalid refund request action" }, { status: 400 });
    }

    const updated = await prisma.refundRequest.update({
      where: { id: refundRequestId },
      data: {
        status: action,
        processedAt: new Date(),
      },
    });

    if (action === "approved") {
      await prisma.paymentTransaction.update({
        where: { id: updated.paymentTransactionId },
        data: { status: "refunded" },
      });
    }

    return NextResponse.json({ success: true, refundRequest: updated });
  } catch (error: any) {
    console.error("Admin subscriptions PATCH error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update refund request" },
      { status: 500 }
    );
  }
}
