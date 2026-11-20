import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get active subscription
    const subscription = await prisma.userSubscription.findFirst({
      where: {
        userId: user.id,
        status: "active",
      },
      orderBy: { createdAt: "desc" },
    });

    // Get latest payment transaction
    const latestPayment = await prisma.paymentTransaction.findFirst({
      where: {
        userId: user.id,
      },
      orderBy: { createdAt: "desc" },
      include: {
        refundRequests: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    const now = new Date();
    let isEligibleForRefund = false;
    let daysRemainingInRefundWindow = 0;
    let hoursRemainingInRefundWindow = 0;
    let refundEligibleUntil: string | null = null;

    if (latestPayment && (latestPayment.status === "captured" || latestPayment.status === "refund_requested")) {
      const eligibleUntil = latestPayment.refundEligibleUntil
        ? new Date(latestPayment.refundEligibleUntil)
        : new Date(new Date(latestPayment.createdAt).getTime() + 7 * 24 * 60 * 60 * 1000);

      refundEligibleUntil = eligibleUntil.toISOString();

      if (now < eligibleUntil) {
        isEligibleForRefund = true;
        const diffMs = eligibleUntil.getTime() - now.getTime();
        daysRemainingInRefundWindow = Math.floor(diffMs / (24 * 60 * 60 * 1000));
        hoursRemainingInRefundWindow = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
      }
    }

    const latestRefundRequest = latestPayment?.refundRequests?.[0] || null;

    return NextResponse.json({
      success: true,
      hasActiveSubscription: Boolean(subscription),
      subscription: subscription
        ? {
            id: subscription.id,
            planType: subscription.planType,
            status: subscription.status,
            currentPeriodEnd: subscription.currentPeriodEnd,
            cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
            cancelledAt: subscription.cancelledAt,
            createdAt: subscription.createdAt,
          }
        : null,
      latestPayment: latestPayment
        ? {
            id: latestPayment.id,
            orderId: latestPayment.orderId,
            paymentId: latestPayment.paymentId,
            amount: Number(latestPayment.amount),
            currency: latestPayment.currency,
            plan: latestPayment.plan,
            status: latestPayment.status,
            createdAt: latestPayment.createdAt,
            refundEligibleUntil,
          }
        : null,
      refundEligibility: {
        isEligible: isEligibleForRefund,
        daysRemaining: daysRemainingInRefundWindow,
        hoursRemaining: hoursRemainingInRefundWindow,
        eligibleUntil: refundEligibleUntil,
        hasPendingRequest: latestRefundRequest?.status === "under_review",
      },
      latestRefundRequest: latestRefundRequest
        ? {
            id: latestRefundRequest.id,
            status: latestRefundRequest.status,
            reason: latestRefundRequest.reason,
            amount: Number(latestRefundRequest.amount),
            reviewWindowExpiresAt: latestRefundRequest.reviewWindowExpiresAt,
            submittedAt: latestRefundRequest.createdAt,
            processedAt: latestRefundRequest.processedAt,
          }
        : null,
    });
  } catch (error: any) {
    console.error("Refund status error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
