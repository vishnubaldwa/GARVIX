import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  fetchRazorpayPayment,
  getRazorpayCredentials,
  recordRazorpayPaymentIdempotent,
  verifyRazorpayCheckoutSignature,
} from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    const razorpayOrderId =
      typeof body?.razorpay_order_id === "string"
        ? body.razorpay_order_id.trim()
        : "";
    const razorpayPaymentId =
      typeof body?.razorpay_payment_id === "string"
        ? body.razorpay_payment_id.trim()
        : "";
    const razorpaySignature =
      typeof body?.razorpay_signature === "string"
        ? body.razorpay_signature.trim()
        : "";

    if (!token || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { error: "Incomplete Razorpay payment verification payload." },
        { status: 400 }
      );
    }

    const creds = await getRazorpayCredentials();
    if (!creds.enabled || !creds.keyId || !creds.keySecret) {
      return NextResponse.json(
        { error: "Razorpay gateway is not configured." },
        { status: 503 }
      );
    }

    // 1. Verify HMAC-SHA256 checkout signature
    const isValidSignature = verifyRazorpayCheckoutSignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
      keySecret: creds.keySecret,
    });

    if (!isValidSignature) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    // 2. Load invoice by portal token
    const invoice = await prisma.invoice.findUnique({
      where: { token },
    });

    if (!invoice) {
      return NextResponse.json(
        { error: "Invoice not found." },
        { status: 404 }
      );
    }

    // 3. Double-verify payment status & amount directly from Razorpay REST API
    const rzPayment = await fetchRazorpayPayment({
      keyId: creds.keyId,
      keySecret: creds.keySecret,
      paymentId: razorpayPaymentId,
    });

    if (rzPayment.order_id && rzPayment.order_id !== razorpayOrderId) {
      return NextResponse.json(
        { error: "Payment order mismatch detected." },
        { status: 400 }
      );
    }

    if (
      rzPayment.notes?.invoiceId &&
      rzPayment.notes.invoiceId !== invoice.id
    ) {
      return NextResponse.json(
        { error: "Payment does not match this invoice." },
        { status: 400 }
      );
    }

    if (rzPayment.status !== "captured" && rzPayment.status !== "authorized") {
      return NextResponse.json(
        {
          error: `Payment status is '${rzPayment.status}'. Only captured payments are recorded.`,
        },
        { status: 400 }
      );
    }

    const amountInr = Math.round(rzPayment.amount) / 100;
    const cardSummary = rzPayment.card
      ? [
          rzPayment.card.network,
          rzPayment.card.type,
          rzPayment.card.last4 ? `•••• ${rzPayment.card.last4}` : null,
        ]
          .filter(Boolean)
          .join(" ")
      : rzPayment.bank
      ? `Bank: ${rzPayment.bank}`
      : rzPayment.vpa
      ? `VPA: ${rzPayment.vpa}`
      : null;

    // 4. Record payment idempotently in GARVIX ERP
    const recorded = await recordRazorpayPaymentIdempotent({
      invoiceId: invoice.id,
      razorpayPaymentId,
      razorpayOrderId,
      amountInr,
      method: rzPayment.method,
      cardSummary,
      source: "PORTAL_CHECKOUT",
    });

    return NextResponse.json({
      success: true,
      alreadyRecorded: recorded.alreadyRecorded,
      paymentId: razorpayPaymentId,
      paymentStatus: recorded.invoice.paymentStatus,
      amountPaid: recorded.invoice.amountPaid,
      balanceDue: recorded.invoice.balanceDue,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to verify Razorpay payment.";
    console.error("Razorpay verify error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
