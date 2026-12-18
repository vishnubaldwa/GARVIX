import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { computeGst, normalizeHsnSac } from "@/lib/gst";
import { buildUpiUri } from "@/lib/upi";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import { getCompanySettings } from "@/lib/settings";
import { resolveTaxInvoiceTerms } from "@/lib/terms-templates";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const allowed =
      isFullAdminRole(session.role) ||
      (await hasPermission(session.role, "CAN_MANAGE_INVOICES"));
    if (!allowed) {
      return NextResponse.json(
        { error: "Access denied. Invoice management permission required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const invoiceId = String(body?.invoiceId || "").trim();
    const rawDate = typeof body?.invoiceDate === "string" ? body.invoiceDate.trim() : "";
    const terms = typeof body?.terms === "string" ? body.terms : undefined;
    const items = Array.isArray(body?.items) ? body.items : [];

    if (!invoiceId || items.length === 0) {
      return NextResponse.json(
        { error: "Invoice ID and at least one line item are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { customer: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }

    if (existing.paymentStatus === "PAID" || existing.amountPaid > 0) {
      return NextResponse.json(
        {
          error:
            "Invoices with recorded payments cannot be edited directly. Create a fresh invoice or contact Super Admin.",
        },
        { status: 400 }
      );
    }

    let invoiceDate = existing.invoiceDate;
    if (rawDate) {
      const parsed = new Date(
        rawDate.length === 10 ? `${rawDate}T06:00:00.000Z` : rawDate
      );
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: "Invalid invoice date format." },
          { status: 400 }
        );
      }
      invoiceDate = parsed;
    }

    let subtotal = 0;
    const itemsData = items.map((it: any) => {
      const qty = Math.max(0.01, Number(it.quantity) || 1);
      const unitPrice = Math.max(0, Number(it.unitPrice) || 0);
      const desc = String(it.description || "").trim();
      if (!desc) {
        throw new Error("Every line item must have a description.");
      }
      const taxable = Math.round(qty * unitPrice * 100) / 100;
      subtotal += taxable;
      const taxAmount = Math.round(((taxable * 18) / 100) * 100) / 100;
      return {
        productId: it.productId || null,
        description: desc,
        hsnCode: normalizeHsnSac(it.hsnCode, desc),
        quantity: qty,
        unitPrice,
        taxRate: 18,
        taxAmount,
        totalAmount: Math.round((taxable + taxAmount) * 100) / 100,
        serialNumbersList: it.serialNumbersList || null,
      };
    });

    subtotal = Math.round(subtotal * 100) / 100;
    const taxDetails = computeGst(subtotal, existing.customer.stateCode, 18);
    const grandTotal = Math.round((subtotal + taxDetails.totalTax) * 100) / 100;

    const companySettings = await getCompanySettings();
    const upiUri = buildUpiUri({
      upiId: companySettings.upiId || process.env.NEXT_PUBLIC_UPI_ID || "garvix@upi",
      payeeName: companySettings.upiName || companySettings.name || "GARVIX TECHNOLOGIES",
      amount: grandTotal,
      transactionRef: existing.invoiceNumber.replace(/[^a-zA-Z0-9]/g, ""),
      note: `Invoice ${existing.invoiceNumber}`,
    });

    const isProforma = existing.invoiceType === "PROFORMA_INVOICE";
    const resolvedTerms =
      terms !== undefined
        ? isProforma
          ? terms.trim() || null
          : resolveTaxInvoiceTerms({ terms, isPaid: false })
        : existing.terms;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.invoiceItem.deleteMany({ where: { invoiceId: existing.id } });
      return tx.invoice.update({
        where: { id: existing.id },
        data: {
          invoiceDate,
          subtotal,
          taxType: taxDetails.taxType,
          cgstRate: taxDetails.cgstRate,
          cgstAmount: taxDetails.cgstAmount,
          sgstRate: taxDetails.sgstRate,
          sgstAmount: taxDetails.sgstAmount,
          igstRate: taxDetails.igstRate,
          igstAmount: taxDetails.igstAmount,
          totalAmount: grandTotal,
          balanceDue: grandTotal,
          upiQrString: upiUri,
          terms: resolvedTerms,
          items: {
            create: itemsData,
          },
        },
        include: { customer: true, items: true },
      });
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        username: session.email,
        action: "UPDATE",
        entityType: "INVOICE",
        entityId: updated.id,
        details: `Edited ${existing.invoiceNumber} for ${existing.customer.companyName} (New Total: INR ${grandTotal}, Items: ${itemsData.length})`,
      },
    });

    revalidatePath("/admin", "layout");
    revalidatePath(`/portal/invoice/${updated.token}`);

    return NextResponse.json({ success: true, invoice: updated });
  } catch (err: any) {
    console.error("Update invoice error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update invoice." },
      { status: 500 }
    );
  }
}
