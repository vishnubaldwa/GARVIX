import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { buildUpiUri } from "@/lib/upi";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import { getCompanySettings } from "@/lib/settings";
import { normalizeHsnSac } from "@/lib/gst";
import { resolveTaxInvoiceTerms } from "@/lib/terms-templates";

function getIndianFyShort(date: Date): string {
  // IST-adjusted calendar month/year so FY rolls cleanly on April 1 IST
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  const year = ist.getUTCFullYear();
  const month = ist.getUTCMonth() + 1; // 1..12
  const fyStart = month >= 4 ? year : year - 1;
  const start2 = String(fyStart % 100).padStart(2, "0");
  const end2 = String((fyStart + 1) % 100).padStart(2, "0");
  return `${start2}-${end2}`;
}

export async function POST(request: Request) {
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
    const invoiceId = String(body.invoiceId || "").trim();
    const rawDate =
      typeof body.invoiceDate === "string" ? body.invoiceDate.trim() : "";

    if (!invoiceId) {
      return NextResponse.json(
        { error: "Invoice ID is required." },
        { status: 400 }
      );
    }

    const existing = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { customer: true, items: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Proforma Invoice not found." },
        { status: 404 }
      );
    }

    if (existing.invoiceType !== "PROFORMA_INVOICE") {
      return NextResponse.json(
        { error: `Invoice ${existing.invoiceNumber} is already a Tax Invoice.` },
        { status: 400 }
      );
    }

    let issueDate = new Date();
    if (rawDate) {
      const parsed = new Date(
        rawDate.length === 10 ? `${rawDate}T00:00:00.000Z` : rawDate
      );
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: "Invalid Tax Invoice date format." },
          { status: 400 }
        );
      }
      issueDate = parsed;
    }

    // Generate next collision-safe sequential Tax Invoice number for this FY
    const fyShort = getIndianFyShort(issueDate);
    const prefix = `GARVIX/${fyShort}/`;
    const existingTaxInvoices = await prisma.invoice.findMany({
      where: { invoiceNumber: { startsWith: prefix } },
      select: { invoiceNumber: true },
    });

    let maxSeq = 0;
    for (const inv of existingTaxInvoices) {
      const n = parseInt(inv.invoiceNumber.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
    }
    const nextSeq = String(maxSeq + 1).padStart(3, "0");
    const newInvoiceNumber = `${prefix}${nextSeq}`;

    // Rebuild Dynamic UPI QR URI with new Tax Invoice Number & current payable balance
    const companySettings = await getCompanySettings();
    const payableAmount =
      existing.balanceDue > 0 ? existing.balanceDue : existing.totalAmount;
    const upiUri = buildUpiUri({
      upiId: companySettings.upiId || process.env.NEXT_PUBLIC_UPI_ID || "garvix@upi",
      payeeName:
        companySettings.upiName || companySettings.name || "GARVIX TECHNOLOGIES",
      amount: payableAmount,
      transactionRef: newInvoiceNumber.replace(/[^a-zA-Z0-9]/g, ""),
      note: `Invoice ${newInvoiceNumber}`,
    });

    const dateTag = issueDate.toISOString().slice(0, 10);
    const conversionNote = `Converted from Proforma Invoice ${existing.invoiceNumber} on ${dateTag}`;
    const updatedNotes = existing.notes
      ? `${existing.notes}\n${conversionNote}`
      : conversionNote;

    const isAlreadyPaid =
      existing.paymentStatus === "PAID" || existing.balanceDue <= 0.01;
    const cleanTerms = resolveTaxInvoiceTerms({
      terms: existing.terms,
      isPaid: isAlreadyPaid,
    });

    const updated = await prisma.invoice.update({
      where: { id: existing.id },
      data: {
        invoiceType: "TAX_INVOICE",
        invoiceNumber: newInvoiceNumber,
        originalProformaNumber:
          existing.originalProformaNumber || existing.invoiceNumber,
        invoiceDate: issueDate,
        upiQrString: upiUri,
        notes: updatedNotes,
        terms: cleanTerms,
      },
      include: { customer: true },
    });

    // Upgrade any legacy 4-digit SAC 9983 line items to 6-digit 998314 for GSTR-1 compliance
    for (const item of existing.items) {
      const normalized = normalizeHsnSac(item.hsnCode, item.description);
      if (normalized !== item.hsnCode) {
        await prisma.invoiceItem.update({
          where: { id: item.id },
          data: { hsnCode: normalized },
        });
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        username: session.email,
        action: "CONVERT",
        entityType: "INVOICE",
        entityId: updated.id,
        details: `Converted Proforma Invoice ${existing.invoiceNumber} → Tax Invoice ${newInvoiceNumber} for ${existing.customer.companyName} (Total: INR ${updated.totalAmount}, Paid: INR ${updated.amountPaid})`,
      },
    });

    revalidatePath("/admin", "layout");
    revalidatePath(`/portal/invoice/${updated.token}`);

    return NextResponse.json({
      success: true,
      previousInvoiceNumber: existing.invoiceNumber,
      invoice: updated,
    });
  } catch (err: any) {
    console.error("Convert proforma invoice error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to convert Proforma Invoice." },
      { status: 500 }
    );
  }
}
