import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { hasQuotationOnlyWording, PAID_TAX_INVOICE_TERMS } from "@/lib/terms-templates";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const allowed = await hasPermission(session.role, "CAN_MANAGE_INVOICES");
    if (!allowed) {
      return NextResponse.json({ error: "Access denied. Invoice payment permission required." }, { status: 403 });
    }

    const { invoiceId, amount, paymentMode, referenceNumber, notes } = await request.json();

    if (!invoiceId || !amount || amount <= 0) {
      return NextResponse.json({ error: "Invalid payment parameters." }, { status: 400 });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { customer: true },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }

    const paymentAmount = Number(amount);
    const cleanRef =
      typeof referenceNumber === "string" && referenceNumber.trim()
        ? referenceNumber.trim()
        : null;

    // Create payment entry
    const payment = await prisma.payment.create({
      data: {
        invoiceId,
        amount: paymentAmount,
        paymentMode,
        referenceNumber: cleanRef,
        notes,
      },
    });

    // Recompute totals from actual Payment sum so invoice totals stay exact
    const paidAgg = await prisma.payment.aggregate({
      where: { invoiceId },
      _sum: { amount: true },
    });
    const newAmountPaid =
      Math.round(Number(paidAgg._sum.amount || 0) * 100) / 100;
    const rawBalance = Math.max(
      0,
      Math.round((invoice.totalAmount - newAmountPaid) * 100) / 100
    );
    const newStatus = rawBalance <= 0.01 ? "PAID" : "PARTIAL";
    const newBalanceDue = newStatus === "PAID" ? 0 : rawBalance;

    const shouldRefreshPaidTerms =
      newStatus === "PAID" &&
      invoice.invoiceType === "TAX_INVOICE" &&
      hasQuotationOnlyWording(invoice.terms);

    // Update invoice
    await prisma.invoice.update({
      where: { id: invoiceId },
      data: {
        amountPaid: newAmountPaid,
        balanceDue: newBalanceDue,
        paymentStatus: newStatus,
        ...(shouldRefreshPaidTerms ? { terms: PAID_TAX_INVOICE_TERMS } : {}),
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        username: session?.email || "admin@garvix.in",
        action: "UPDATE",
        entityType: "PAYMENT",
        entityId: payment.id,
        details: `Recorded ${paymentMode} payment of INR ${paymentAmount} for Invoice ${invoice.invoiceNumber}. New Status: ${newStatus}`,
      },
    });

    return NextResponse.json({ success: true, payment });
  } catch (err: any) {
    console.error("Payment recording error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
