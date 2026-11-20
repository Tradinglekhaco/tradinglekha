import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature } from "@/lib/razorpay";

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (webhookSecret && signature) {
      const isValid = verifyWebhookSignature(rawBody, signature, webhookSecret);
      if (!isValid) {
        return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
      }
    }

    const event = JSON.parse(rawBody);
    const eventType = event.event;
    const payload = event.payload;

    if (eventType === "payment.captured") {
      const payment = payload?.payment?.entity;
      const orderId = payment?.order_id;
      const paymentId = payment?.id;

      if (orderId) {
        await prisma.paymentTransaction.updateMany({
          where: { orderId },
          data: {
            paymentId,
            status: "captured",
            refundEligibleUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        }).catch(() => {});
      }
    } else if (eventType === "payment.failed") {
      const payment = payload?.payment?.entity;
      const orderId = payment?.order_id;
      if (orderId) {
        await prisma.paymentTransaction.updateMany({
          where: { orderId },
          data: { status: "failed" },
        }).catch(() => {});
      }
    } else if (eventType === "refund.processed") {
      const refund = payload?.refund?.entity;
      const paymentId = refund?.payment_id;
      const refundId = refund?.id;

      if (paymentId) {
        await prisma.paymentTransaction.updateMany({
          where: { paymentId },
          data: { status: "refunded" },
        }).catch(() => {});

        await prisma.refundRequest.updateMany({
          where: { razorpayRefundId: refundId },
          data: {
            status: "processed",
            processedAt: new Date(),
          },
        }).catch(() => {});
      }
    }

    return NextResponse.json({ status: "ok" });
  } catch (error: any) {
    console.error("Razorpay webhook handler error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
