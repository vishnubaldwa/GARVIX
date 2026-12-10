import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getRazorpayCredentials,
  recordRazorpayPaymentIdempotent,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";

    const creds = await getRazorpayCredentials();
    if (!creds.webhookSecret) {
      return NextResponse.json(
        { error: "Razorpay webhook secret is not configured." },
        { status: 503 }
      );
    }

    const valid = verifyRazorpayWebhookSignature({
      rawBody,
      signature,
      webhookSecret: creds.webhookSecret,
    });

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid Razorpay webhook signature." },
        { status: 400 }
      );
    }

    const payload = JSON.parse(rawBody);
    const event = payload?.event as string | undefined;

    if (event !== "payment.captured" && event !== "order.paid") {
      return NextResponse.json({ received: true, ignoredEvent: event || "unknown" });
    }

    const paymentEntity = payload?.payload?.payment?.entity;
    const orderEntity = payload?.payload?.order?.entity;

    if (!paymentEntity?.id || !paymentEntity?.amount) {
      return NextResponse.json({ received: true, skipped: "missing_payment_entity" });
    }

    const notes = {
      ...(orderEntity?.notes || {}),
      ...(paymentEntity?.notes || {}),
    } as Record<string, string | undefined>;

    let invoiceId = notes.invoiceId || "";

    if (!invoiceId && notes.invoiceNumber) {
      const inv = await prisma.invoice.findUnique({
        where: { invoiceNumber: notes.invoiceNumber },
        select: { id: true },
      });
      if (inv) invoiceId = inv.id;
    }

    if (!invoiceId) {
      // Payment is from another Razorpay use-case (not a GARVIX ERP invoice)
      return NextResponse.json({ received: true, skipped: "non_erp_payment" });
    }

    const amountInr = Math.round(Number(paymentEntity.amount)) / 100;
    const cardSummary = paymentEntity.card
      ? [
          paymentEntity.card.network,
          paymentEntity.card.type,
          paymentEntity.card.last4 ? `•••• ${paymentEntity.card.last4}` : null,
        ]
          .filter(Boolean)
          .join(" ")
      : paymentEntity.bank
      ? `Bank: ${paymentEntity.bank}`
      : paymentEntity.vpa
      ? `VPA: ${paymentEntity.vpa}`
      : null;

    const recorded = await recordRazorpayPaymentIdempotent({
      invoiceId,
      razorpayPaymentId: paymentEntity.id,
      razorpayOrderId: paymentEntity.order_id || orderEntity?.id || null,
      amountInr,
      method: paymentEntity.method,
      cardSummary,
      source: "WEBHOOK",
    });

    return NextResponse.json({
      received: true,
      alreadyRecorded: recorded.alreadyRecorded,
      invoiceNumber: recorded.invoice.invoiceNumber,
      paymentStatus: recorded.invoice.paymentStatus,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Razorpay webhook processing failed.";
    console.error("Razorpay webhook error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
