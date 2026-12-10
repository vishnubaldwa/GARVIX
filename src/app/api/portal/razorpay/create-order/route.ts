import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCompanySettings } from "@/lib/settings";
import { createRazorpayOrder, getRazorpayCredentials } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token.trim() : "";

    if (!token) {
      return NextResponse.json(
        { error: "Invoice portal token is required." },
        { status: 400 }
      );
    }

    const creds = await getRazorpayCredentials();
    if (!creds.enabled || !creds.keyId || !creds.keySecret) {
      return NextResponse.json(
        { error: "Online Card / Razorpay payment is not enabled yet." },
        { status: 503 }
      );
    }

    const invoice = await prisma.invoice.findUnique({
      where: { token },
      include: { customer: true },
    });

    if (!invoice) {
      return NextResponse.json(
        { error: "Invoice not found." },
        { status: 404 }
      );
    }

    if (!invoice.allowCardPayment) {
      return NextResponse.json(
        {
          error:
            "Online card payment is disabled for this invoice. Please pay via UPI or Bank Transfer (NEFT/IMPS).",
        },
        { status: 403 }
      );
    }

    if (invoice.paymentStatus === "PAID") {
      return NextResponse.json(
        { error: "This invoice is already paid in full." },
        { status: 400 }
      );
    }

    const payableAmount =
      invoice.balanceDue > 0 ? invoice.balanceDue : invoice.totalAmount;
    const amountPaise = Math.round(payableAmount * 100);

    if (amountPaise < 100) {
      return NextResponse.json(
        { error: "Payable amount must be at least ₹1.00." },
        { status: 400 }
      );
    }

    const company = await getCompanySettings();
    const order = await createRazorpayOrder({
      keyId: creds.keyId,
      keySecret: creds.keySecret,
      amountPaise,
      receipt: invoice.invoiceNumber,
      notes: {
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        invoiceType: invoice.invoiceType,
        portalToken: invoice.token,
        customerName: invoice.customer.companyName.slice(0, 120),
      },
    });

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
      keyId: creds.keyId,
      mode: creds.mode,
      invoiceNumber: invoice.invoiceNumber,
      companyName: company.name,
      customer: {
        name:
          invoice.customer.contactPerson ||
          invoice.customer.companyName ||
          "",
        email: invoice.customer.email || "",
        phone: (invoice.customer.phone || "").replace(/[^\d+]/g, ""),
      },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to initialize Razorpay order.";
    console.error("Razorpay create-order error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
