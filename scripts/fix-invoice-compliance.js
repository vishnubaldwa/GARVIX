/**
 * Idempotent GST & Payment Compliance Repair Script
 * -------------------------------------------------
 * 1. Removes duplicate Razorpay/gateway Payment rows sharing identical
 *    (invoiceId, paymentMode, referenceNumber, amount), backfills
 *    externalPaymentId ("razorpay:<pay_id>"), and recalculates invoice totals.
 * 2. Upgrades 4-digit generic SAC "9983" -> 6-digit "998314" across
 *    InvoiceItem, QuotationItem, and Product catalog for GSTR-1 Table 12.
 * 3. Replaces stale quotation wording ("upon quotation approval", "Quotation valid for")
 *    on finalized TAX_INVOICE records with clean Paid / Standard GST Tax Invoice terms.
 *
 * Safe to run multiple times (100% idempotent).
 */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const PAID_TAX_INVOICE_TERMS = `1. Payment Status: Payment received in full against this Tax Invoice. Balance due is NIL.
2. Taxes & Reverse Charge: GST @ 18% has been charged as applicable. Tax payable under Reverse Charge Mechanism (RCM): No.
3. Delivery & Scope: Software development / modification services have been delivered as per the agreed scope.
4. Support Window: 15 days complimentary bug-fixing support strictly limited to the delivered scope. Additional enhancements or third-party cloud/infrastructure charges are billed separately.
5. Jurisdiction: All disputes are subject to the exclusive jurisdiction of the courts of Gurugram, Haryana, India.`;

const STANDARD_TAX_INVOICE_TERMS = `1. Payment Terms: 100% payable within 7 days of Tax Invoice issue via UPI, NEFT/IMPS/RTGS, or online payment link.
2. Taxes & Reverse Charge: GST @ 18% charged as applicable. Tax payable under Reverse Charge Mechanism (RCM): No.
3. Delivery & Scope: Services / goods supplied as per approved scope / Purchase Order.
4. Jurisdiction: All disputes are subject to the exclusive jurisdiction of the courts of Gurugram, Haryana, India.`;

function hasQuotationOnlyWording(terms) {
  const t = String(terms || "").trim();
  if (!t) return false;
  return (
    /upon quotation approval/i.test(t) ||
    /quotation valid for/i.test(t) ||
    /listed in this quotation/i.test(t)
  );
}

async function main() {
  console.log("[GARVIX Compliance Repair] Starting...");

  // 1. Deduplicate Payment rows & backfill externalPaymentId for Razorpay payments
  const allPayments = await prisma.payment.findMany({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  const seenKeys = new Set();
  const duplicateIds = [];
  const affectedInvoiceIds = new Set();
  let backfilledExtIds = 0;

  for (const p of allPayments) {
    const ref = (p.referenceNumber || "").trim();
    if (!ref) continue;

    const key = `${p.invoiceId}|${p.paymentMode}|${ref}|${Math.round(p.amount * 100)}`;
    if (seenKeys.has(key)) {
      duplicateIds.push(p.id);
      affectedInvoiceIds.add(p.invoiceId);
      continue;
    }
    seenKeys.add(key);

    if (ref.startsWith("pay_") && !p.externalPaymentId) {
      await prisma.payment.update({
        where: { id: p.id },
        data: { externalPaymentId: `razorpay:${ref}` },
      });
      backfilledExtIds += 1;
    }
  }

  if (duplicateIds.length > 0) {
    await prisma.payment.deleteMany({
      where: { id: { in: duplicateIds } },
    });
    console.log(`[Payments] Removed ${duplicateIds.length} duplicate payment receipt row(s).`);
  } else {
    console.log("[Payments] No duplicate payment receipt rows found.");
  }

  if (backfilledExtIds > 0) {
    console.log(`[Payments] Backfilled unique externalPaymentId on ${backfilledExtIds} Razorpay payment(s).`);
  }

  // Recalculate totals for any invoice whose duplicate payment was removed
  for (const invoiceId of affectedInvoiceIds) {
    const inv = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!inv) continue;
    const agg = await prisma.payment.aggregate({
      where: { invoiceId },
      _sum: { amount: true },
    });
    const amountPaid = Math.round(Number(agg._sum.amount || 0) * 100) / 100;
    const rawBalance = Math.max(0, Math.round((inv.totalAmount - amountPaid) * 100) / 100);
    const paymentStatus =
      rawBalance <= 0.01 ? "PAID" : amountPaid > 0 ? "PARTIAL" : "UNPAID";
    const balanceDue = paymentStatus === "PAID" ? 0 : rawBalance;

    await prisma.invoice.update({
      where: { id: invoiceId },
      data: { amountPaid, balanceDue, paymentStatus },
    });
    console.log(
      `[Invoice] Recalculated ${inv.invoiceNumber}: Paid=${amountPaid}, Balance=${balanceDue}, Status=${paymentStatus}`
    );
  }

  // 2. Upgrade 4-digit generic SAC "9983" -> 6-digit "998314"
  const [invItemsRes, quoteItemsRes, prodRes] = await Promise.all([
    prisma.invoiceItem.updateMany({
      where: { hsnCode: "9983" },
      data: { hsnCode: "998314" },
    }),
    prisma.quotationItem.updateMany({
      where: { hsnCode: "9983" },
      data: { hsnCode: "998314" },
    }),
    prisma.product.updateMany({
      where: { hsnCode: "9983" },
      data: { hsnCode: "998314" },
    }),
  ]);
  console.log(
    `[SAC 9983 -> 998314] Updated ${invItemsRes.count} InvoiceItem(s), ${quoteItemsRes.count} QuotationItem(s), ${prodRes.count} Product(s).`
  );

  // 3. Backfill originalProformaNumber & replace stale quotation-only wording on finalized GST Tax Invoices
  const taxInvoices = await prisma.invoice.findMany({
    where: { invoiceType: "TAX_INVOICE" },
  });
  let updatedTermsCount = 0;
  let backfilledPiCount = 0;
  for (const inv of taxInvoices) {
    const patch = {};
    if (!inv.originalProformaNumber && inv.notes) {
      const m = inv.notes.match(/Converted from Proforma Invoice (GARVIX\/PI\/[0-9-]+\/\d+)/);
      if (m) {
        patch.originalProformaNumber = m[1];
        backfilledPiCount += 1;
      }
    }
    if (!inv.terms || !inv.terms.trim() || hasQuotationOnlyWording(inv.terms)) {
      const isPaid = inv.paymentStatus === "PAID" || inv.balanceDue <= 0.01;
      patch.terms = isPaid ? PAID_TAX_INVOICE_TERMS : STANDARD_TAX_INVOICE_TERMS;
      updatedTermsCount += 1;
      console.log(
        `[Terms] Updated ${inv.invoiceNumber} -> ${isPaid ? "Paid Tax Invoice Terms" : "Standard Tax Invoice Terms"}`
      );
    }
    if (Object.keys(patch).length > 0) {
      await prisma.invoice.update({
        where: { id: inv.id },
        data: patch,
      });
    }
  }
  if (backfilledPiCount > 0) {
    console.log(`[PI History] Backfilled originalProformaNumber on ${backfilledPiCount} converted Tax Invoice(s).`);
  }
  if (updatedTermsCount === 0) {
    console.log("[Terms] All Tax Invoices already have clean Tax Invoice terms.");
  }

  // 4. Safely renumber any UNPAID Proforma Invoice whose PI number clashes with an
  //    already-converted Tax Invoice's originalProformaNumber (e.g. PI/26-27/001 -> PI/26-27/002),
  //    and fix mismatched Mobile App Store terms on Software Modification PIs.
  const SOFTWARE_MOD_PROFORMA_TERMS = `1. Payment Terms: 100% payable within 7 days of Proforma Invoice issue via UPI, NEFT/IMPS/RTGS, or online payment link. Official GST Tax Invoice will be issued upon payment receipt.
2. Taxes & Reverse Charge: GST @ 18% charged as applicable. Tax payable under Reverse Charge Mechanism (RCM): No. Proforma Invoice is not valid for claiming GST ITC.
3. Scope of Modification: Strictly covers the listed software / module modification work. Additional changes or new modules shall be billed separately.
4. Support Window: 15 days complimentary bug-fixing support strictly limited to the newly modified module/feature.
5. Jurisdiction: All disputes are subject to the exclusive jurisdiction of the courts of Gurugram, Haryana, India.`;

  const usedPiNumbers = new Set();
  const allConverted = await prisma.invoice.findMany({
    where: { originalProformaNumber: { not: null } },
    select: { originalProformaNumber: true },
  });
  for (const row of allConverted) {
    if (row.originalProformaNumber) usedPiNumbers.add(row.originalProformaNumber);
  }

  const allProformas = await prisma.invoice.findMany({
    where: { invoiceType: "PROFORMA_INVOICE" },
    include: { items: true },
    orderBy: { createdAt: "asc" },
  });

  const existingInvoiceNumbers = new Set(
    (await prisma.invoice.findMany({ select: { invoiceNumber: true } })).map(
      (r) => r.invoiceNumber
    )
  );

  for (const pi of allProformas) {
    const patch = {};

    // Renumber clashing unpaid PI (e.g. GARVIX/PI/26-27/001 when 001 was already converted)
    if (pi.amountPaid <= 0 && usedPiNumbers.has(pi.invoiceNumber)) {
      const m = pi.invoiceNumber.match(/^(GARVIX\/PI\/[0-9-]+\/)(\d+)$/);
      if (m) {
        const prefix = m[1];
        let seq = parseInt(m[2], 10);
        let candidate = "";
        do {
          seq += 1;
          candidate = `${prefix}${String(seq).padStart(3, "0")}`;
        } while (existingInvoiceNumbers.has(candidate) || usedPiNumbers.has(candidate));

        patch.invoiceNumber = candidate;
        if (pi.upiQrString) {
          const oldRef = pi.invoiceNumber.replace(/[^a-zA-Z0-9]/g, "");
          const newRef = candidate.replace(/[^a-zA-Z0-9]/g, "");
          patch.upiQrString = pi.upiQrString
            .replace(oldRef, newRef)
            .replace(encodeURIComponent(`Invoice ${pi.invoiceNumber}`), encodeURIComponent(`Invoice ${candidate}`))
            .replace(`Invoice ${pi.invoiceNumber}`, `Invoice ${candidate}`);
        }
        existingInvoiceNumbers.add(candidate);
        usedPiNumbers.add(candidate);
        console.log(`[PI Renumber] Renamed clashing unpaid ${pi.invoiceNumber} -> ${candidate}`);
      }
    }

    // If an unpaid Software Modification PI accidentally has Mobile App Store (APK/Keystore) terms, clean them
    const isSoftwareAuditMod =
      pi.amountPaid <= 0 &&
      pi.items.length > 0 &&
      pi.items.every((it) => !/mobile|android|ios|apk|app store/i.test(it.description)) &&
      /APK\/AAB\/iOS|Keystore|Play \/ App Store/i.test(pi.terms || "");

    if (isSoftwareAuditMod) {
      patch.terms = SOFTWARE_MOD_PROFORMA_TERMS;
      console.log(
        `[PI Terms] Replaced mismatched Mobile App terms on ${patch.invoiceNumber || pi.invoiceNumber} with clean Software Modification Proforma terms.`
      );
    }

    if (Object.keys(patch).length > 0) {
      await prisma.invoice.update({
        where: { id: pi.id },
        data: patch,
      });
    }
  }

  console.log("[GARVIX Compliance Repair] Completed successfully.");
}

main()
  .catch((err) => {
    console.error("[GARVIX Compliance Repair] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
