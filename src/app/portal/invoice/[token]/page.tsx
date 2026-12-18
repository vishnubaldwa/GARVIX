import { prisma } from "@/lib/prisma";
import { formatINR, isServiceSacCode, normalizeHsnSac, numberToWords } from "@/lib/gst";
import { notFound } from "next/navigation";
import { QrCode, Landmark, CheckCircle2 } from "lucide-react";
import { GarvixLogoMark } from "@/components/brand/GarvixLogo";
import { buildUpiUri, generateUpiQrCodeDataUrl } from "@/lib/upi";
import { getCompanySettings } from "@/lib/settings";
import { getRazorpayCredentials } from "@/lib/razorpay";
import { resolveTaxInvoiceTerms } from "@/lib/terms-templates";
import { PrintButton } from "@/components/portal/PrintButton";
import { UpiPayActions } from "@/components/portal/UpiPayActions";
import { RazorpayPayButton } from "@/components/portal/RazorpayPayButton";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function ClientInvoicePortalPage({ params }: Props) {
  const { token } = await params;
  const company = await getCompanySettings();

  const invoice = await prisma.invoice.findUnique({
    where: { token },
    include: {
      customer: true,
      items: true,
      payments: true,
    },
  });

  if (!invoice) {
    notFound();
  }

  const livePayeeName = company.upiName || company.name;
  const liveUpiId = company.upiId || "garvix@upi";
  const payableAmount = invoice.balanceDue > 0 ? invoice.balanceDue : invoice.totalAmount;
  const liveUpiUri = buildUpiUri({
    upiId: liveUpiId,
    payeeName: livePayeeName,
    amount: payableAmount,
    transactionRef: invoice.invoiceNumber.replace(/[^a-zA-Z0-9]/g, ""),
    note: `Invoice ${invoice.invoiceNumber}`,
  });
  const qrDataUrl = await generateUpiQrCodeDataUrl(liveUpiUri);
  const isProforma = invoice.invoiceType === "PROFORMA_INVOICE";
  const isPaid = invoice.paymentStatus === "PAID" || invoice.balanceDue <= 0.01;
  const showPayActions = !isPaid && payableAmount > 0;
  const razorpay = await getRazorpayCredentials();
  const showRazorpay =
    showPayActions &&
    invoice.allowCardPayment &&
    razorpay.enabled &&
    razorpay.mode !== "UNCONFIGURED";

  // Normalize 4-digit legacy SAC 9983 -> 998314 for GSTR-1 compliance
  const displayItems = invoice.items.map((item) => ({
    ...item,
    displayHsn: normalizeHsnSac(item.hsnCode, item.description),
  }));

  // Accurate Inter-State vs Intra-State & Service vs Goods supply classification
  const isInterState =
    invoice.taxType === "INTER_STATE" ||
    invoice.igstAmount > 0 ||
    (Boolean(invoice.customer.stateCode) &&
      Boolean(company.stateCode) &&
      invoice.customer.stateCode.trim() !== company.stateCode.trim());
  const isPureService =
    displayItems.length > 0 &&
    displayItems.every((item) => isServiceSacCode(item.displayHsn));
  const placeOfSupply = `${invoice.customer.state} (${invoice.customer.stateCode})`;

  // Deduplicate identical gateway payment receipts (defense-in-depth alongside DB unique key)
  const seenPaymentKeys = new Set<string>();
  const displayPayments = invoice.payments.filter((p) => {
    const ref = (p.referenceNumber || "").trim();
    if (!ref) return true;
    const key = `${p.paymentMode}|${ref}|${Math.round(p.amount * 100)}`;
    if (seenPaymentKeys.has(key)) return false;
    seenPaymentKeys.add(key);
    return true;
  });

  // Never show stale quotation wording ("50% advance upon quotation approval", "Quotation valid for 15 days")
  // on a GST Tax Invoice.
  const displayTerms = isProforma
    ? invoice.terms ||
      `1. Goods once sold will not be taken back.\n2. Warranty valid per manufacturer terms.\n3. Subject to Gurugram, ${company.state} Jurisdiction.`
    : resolveTaxInvoiceTerms({ terms: invoice.terms, isPaid });

  return (
    <div className="min-h-screen bg-[#07090e] py-4 sm:py-10 px-3 sm:px-6 lg:px-8 text-slate-100 print:min-h-0 print:bg-white print:p-0 print:text-slate-900">
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 print:max-w-none print:space-y-0">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 rounded-xl border border-cyan-500/30 bg-[#0d1424] p-3.5 sm:p-4 no-print">
          <div className="min-w-0">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400 block truncate">
              {company.name} Billing Portal
            </span>
            <h2 className="text-sm sm:text-base font-bold text-white font-mono">
              Invoice #{invoice.invoiceNumber}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
            {showRazorpay ? (
              <RazorpayPayButton
                token={token}
                formattedAmount={formatINR(payableAmount)}
                mode={razorpay.mode}
                compact
              />
            ) : showPayActions ? (
              <a
                href="#upi-payment"
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:from-cyan-400 hover:to-emerald-400 transition"
              >
                Pay {formatINR(payableAmount)}
              </a>
            ) : null}
            <PrintButton />
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold font-mono uppercase ml-auto sm:ml-0 ${
                invoice.paymentStatus === "PAID"
                  ? "bg-emerald-950/80 text-emerald-400 border border-emerald-500/30"
                  : invoice.paymentStatus === "PARTIAL"
                  ? "bg-amber-950/80 text-amber-400 border border-amber-500/30"
                  : "bg-rose-950/80 text-rose-400 border border-rose-500/30"
              }`}
            >
              {invoice.paymentStatus}
            </span>
          </div>
        </div>

        {/* Invoice Printable Sheet */}
        <div className="rounded-2xl border border-slate-800 bg-[#0b101c] p-4 sm:p-8 md:p-12 shadow-2xl text-slate-200 print:rounded-none print:border-0 print:bg-white print:p-2 print:shadow-none print:text-slate-900">
          {/* Centered Document Title */}
          <div className="text-center pb-3 mb-4 sm:pb-4 sm:mb-6 print:pb-1.5 print:mb-2 border-b border-slate-800/80 print:border-slate-300">
            <span className="inline-block rounded-md border border-cyan-500/40 bg-cyan-950/40 print:border-blue-700 print:bg-blue-50 px-4 py-1 print:px-4 print:py-0.5 text-sm sm:text-base print:text-xs font-mono font-black tracking-[0.18em] uppercase text-cyan-300 print:text-blue-900">
              {isProforma ? "PROFORMA INVOICE" : "TAX INVOICE"}
            </span>
            {isProforma && (
              <p className="mt-1.5 print:mt-0.5 text-[10.5px] print:text-[9px] text-amber-300/90 print:text-slate-600 font-medium">
                Proforma Invoice only — Not valid for claiming GST Input Tax Credit (ITC). Official GST Tax Invoice will be issued upon payment / confirmation.
              </p>
            )}
          </div>

          {/* Header */}
          <div className="flex flex-col sm:flex-row print:flex-row justify-between items-start gap-4 sm:gap-6 print:gap-4 border-b border-slate-800 print:border-slate-300 pb-5 sm:pb-6 print:pb-2.5">
            <div className="space-y-1 print:space-y-0.5 w-full sm:max-w-[65%] print:max-w-[65%]">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 print:h-8 print:w-8 items-center justify-center rounded-lg bg-[#16171a] border border-[#d8b56c]/40 shrink-0">
                  <GarvixLogoMark className="h-5 w-5 print:h-4 print:w-4" />
                </div>
                <span className="text-2xl print:text-xl font-black tracking-widest text-white print:text-slate-900">
                  {company.name.split(" ")[0] || "GARVIX"}
                </span>
              </div>
              <p className="text-xs print:text-[11px] text-cyan-400 print:text-blue-700 font-semibold mt-1">
                {company.name}
              </p>
              <p className="text-xs print:text-[10px] text-slate-400 print:text-slate-600 leading-snug">
                {company.address}
              </p>
              <p className="text-xs print:text-[10px] text-slate-400 print:text-slate-600">
                Email: {company.email} &bull; Phone: {company.phone}
              </p>
              <p className="text-xs print:text-[10px] text-slate-400 print:text-slate-800 font-mono font-medium">
                GSTIN: {company.gstin} &bull; State: {company.state} ({company.stateCode})
                {company.cin ? ` • CIN: ${company.cin}` : ""}
              </p>
            </div>

            <div className="text-left sm:text-right print:text-right space-y-1 print:space-y-0.5 shrink-0">
              <p className="text-[10px] print:text-[9px] font-bold uppercase tracking-wider text-slate-500 print:text-slate-500">
                {isProforma ? "Proforma No." : "Invoice No."}
              </p>
              <p className="text-sm print:text-xs font-bold text-white print:text-slate-900 font-mono">
                {invoice.invoiceNumber}
              </p>
              <p className="text-xs print:text-[10.5px] text-slate-400 print:text-slate-700">
                Date:{" "}
                {new Date(invoice.invoiceDate).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}
              </p>
              {invoice.dueDate && (
                <p className="text-xs print:text-[10.5px] text-slate-400 print:text-slate-700">
                  Due Date:{" "}
                  {new Date(invoice.dueDate).toLocaleDateString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </p>
              )}
            </div>
          </div>

          {/* Bill To & Dispatch Details */}
          <div className="my-5 sm:my-8 print:my-3 grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 sm:gap-4 print:gap-3 print-avoid-break">
            <div className="rounded-xl border border-slate-800/80 bg-[#070b14] p-4 sm:p-5 print:rounded-lg print:border-slate-300 print:bg-slate-50 print:p-3">
              <span className="text-[10px] print:text-[9px] font-bold uppercase tracking-wider text-slate-500 print:text-slate-500">
                Billed To (Buyer):
              </span>
              <h3 className="text-base print:text-xs font-bold text-white print:text-slate-900 mt-1 print:mt-0.5">
                {invoice.customer.companyName}
              </h3>
              {invoice.customer.contactPerson && (
                <p className="text-xs print:text-[10px] text-slate-300 print:text-slate-700 mt-0.5">
                  Attn: {invoice.customer.contactPerson}
                </p>
              )}
              <p className="text-xs print:text-[10px] text-slate-400 print:text-slate-600 mt-1 print:mt-0.5 leading-snug">
                {invoice.customer.billingAddress || "Office address"}
              </p>
              <p className="text-xs print:text-[10px] text-slate-400 print:text-slate-700">
                State: {invoice.customer.state} ({invoice.customer.stateCode})
              </p>
              {invoice.customer.gstin && (
                <p className="text-xs print:text-[10px] text-cyan-400 print:text-blue-800 font-mono mt-0.5 font-bold">
                  GSTIN: {invoice.customer.gstin}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-[#070b14] p-4 sm:p-5 print:rounded-lg print:border-slate-300 print:bg-slate-50 print:p-3 space-y-1.5 print:space-y-0.5 text-xs print:text-[10px]">
              <span className="text-[10px] print:text-[9px] font-bold uppercase tracking-wider text-slate-500">
                {invoice.ewayBillNo
                  ? "Transportation / E-Way Bill:"
                  : isPureService
                  ? "Supply & Place of Supply Details:"
                  : "Dispatch & Place of Supply:"}
              </span>
              {invoice.ewayBillNo ? (
                <>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400 print:text-slate-600">Place of Supply:</span>
                    <span className="text-white print:text-slate-900 font-semibold">{placeOfSupply}</span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400 print:text-slate-600">E-Way Bill No:</span>
                    <span className="text-cyan-400 print:text-blue-800 font-bold">{invoice.ewayBillNo}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 print:text-slate-600">Transporter:</span>
                    <span className="text-white print:text-slate-900">{invoice.transporterName || "N/A"}</span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400 print:text-slate-600">Vehicle No:</span>
                    <span className="text-white print:text-slate-900">{invoice.vehicleNo || "N/A"}</span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400 print:text-slate-600">LR / Doc No:</span>
                    <span className="text-white print:text-slate-900">{invoice.lrNo || "N/A"}</span>
                  </div>
                </>
              ) : (
                <div className="mt-1.5 print:mt-1 space-y-1 print:space-y-0.5 leading-snug">
                  <p className="text-white print:text-slate-900 font-semibold text-xs print:text-[10.5px]">
                    {isInterState
                      ? isPureService
                        ? "Inter-State Service Supply"
                        : "Inter-State Goods Supply"
                      : isPureService
                      ? "Intra-State Service Supply"
                      : "Intra-State Goods Supply"}{" "}
                    <span className="text-slate-500 print:text-slate-400 font-normal">|</span>{" "}
                    <span className="text-cyan-400 print:text-blue-800">
                      Place of Supply: {placeOfSupply}
                    </span>
                  </p>
                  <p className="text-slate-400 print:text-slate-700 text-[11px] print:text-[9.5px]">
                    Tax Type: <span className="font-mono font-semibold text-slate-200 print:text-slate-900">{isInterState ? "IGST" : "CGST + SGST"}</span>{" "}
                    &bull; Reverse Charge (RCM): <span className="font-semibold text-slate-200 print:text-slate-900">No</span>
                  </p>
                  <p className="text-slate-400 print:text-slate-600 italic text-[11px] print:text-[9.5px]">
                    {isPureService
                      ? "E-Way Bill: Not applicable for services."
                      : "E-Way Bill: Not required for consignments under ₹50,000."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Line Items — Mobile Card View (Zero Horizontal Scroll) */}
          <div className="sm:hidden print:hidden space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Line Items ({invoice.items.length})
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total (₹)
              </span>
            </div>
            {displayItems.map((item, index) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800/90 bg-[#070b14] p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded bg-slate-800 px-1.5 text-[10px] font-mono font-bold text-slate-300 shrink-0 mt-0.5">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white leading-snug break-words">
                          {item.description}
                        </p>
                        {item.serialNumbersList && (
                          <p className="text-[10px] text-cyan-400/80 font-mono mt-0.5 break-all">
                            Serials: {item.serialNumbersList}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="text-sm font-mono font-bold text-white shrink-0">
                    {formatINR(item.totalAmount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-800/80 pt-2 text-[11px] font-mono text-slate-400">
                  <span>HSN/SAC: {item.displayHsn}</span>
                  <span>
                    {item.quantity} × {formatINR(item.unitPrice)}
                  </span>
                  <span className="text-cyan-400/90">Tax: {formatINR(item.taxAmount)}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Line Items — Desktop & Print Table */}
          <div className="hidden sm:block print:block overflow-x-auto print:overflow-visible">
            <table className="w-full text-left text-xs print:text-[10.5px] border-collapse">
              <thead className="border-b border-slate-700 bg-slate-900/50 text-slate-400 print:border-slate-400 print:bg-slate-100 print:text-slate-800 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-3 print:py-1.5 print:px-2">#</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2">Item &amp; Description</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2">HSN/SAC</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2 text-right">Qty</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2 text-right">Rate</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2 text-right">Tax</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2 text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-slate-200 font-mono">
                {displayItems.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-900/30 print-avoid-break">
                    <td className="py-3 px-3 print:py-1.5 print:px-2 text-slate-500 print:text-slate-600">
                      {index + 1}
                    </td>
                    <td className="py-3 px-3 print:py-1.5 print:px-2 font-sans">
                      <div className="font-medium text-slate-200 print:text-slate-900">
                        {item.description}
                      </div>
                      {item.serialNumbersList && (
                        <div className="text-[10px] print:text-[9px] text-cyan-400/80 print:text-slate-600 font-mono mt-0.5">
                          Serials: {item.serialNumbersList}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 print:py-1.5 print:px-2 text-slate-400 print:text-slate-700">
                      {item.displayHsn}
                    </td>
                    <td className="py-3 px-3 print:py-1.5 print:px-2 text-right text-slate-300 print:text-slate-800">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-3 print:py-1.5 print:px-2 text-right text-slate-300 print:text-slate-800">
                      {formatINR(item.unitPrice)}
                    </td>
                    <td className="py-3 px-3 print:py-1.5 print:px-2 text-right text-slate-400 print:text-slate-700">
                      {formatINR(item.taxAmount)}
                    </td>
                    <td className="py-3 px-3 print:py-1.5 print:px-2 text-right font-bold text-white print:text-slate-900">
                      {formatINR(item.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & Payment Options Section (Balanced 2-Column Executive Layout) */}
          <div className="mt-6 pt-5 sm:mt-8 sm:pt-6 print:mt-3 print:pt-3 border-t border-slate-800 print:border-slate-300 grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-5 sm:gap-6 print:gap-4 items-stretch print-avoid-break">
            {/* Left Column: Direct Zero-Fee UPI QR & Bank Transfer */}
            <div
              id="upi-payment"
              className="md:col-span-6 print:col-span-7 rounded-xl border border-cyan-500/30 bg-[#070b14] p-4 sm:p-5 print:rounded-lg print:border-slate-300 print:bg-slate-50 print:p-3 flex flex-col justify-between order-2 md:order-1 print:order-1"
            >
              <div>
                {isPaid ? (
                  <div className="space-y-2.5 print:space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-emerald-400 print:text-emerald-800 text-xs print:text-[10.5px] font-bold uppercase">
                        <CheckCircle2 className="h-4 w-4 print:h-3.5 print:w-3.5 shrink-0" />
                        <span>Payment Received in Full</span>
                      </div>
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-950/70 print:border-emerald-600 print:bg-emerald-50 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase text-emerald-400 print:text-emerald-800">
                        PAID
                      </span>
                    </div>
                    <p className="text-xs print:text-[10px] text-slate-300 print:text-slate-700 leading-relaxed">
                      Full settlement of{" "}
                      <span className="font-mono font-bold text-emerald-400 print:text-emerald-800">
                        {formatINR(invoice.amountPaid || invoice.totalAmount)}
                      </span>{" "}
                      has been received against this invoice. Balance due is{" "}
                      <span className="font-mono font-bold text-white print:text-slate-900">₹0.00</span>.
                    </p>
                    {displayPayments.length > 0 && (
                      <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/20 print:border-emerald-200 print:bg-emerald-50/70 p-2.5 print:p-2 space-y-1 text-[11px] print:text-[9.5px] font-mono">
                        {displayPayments.map((p) => (
                          <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-slate-200 print:text-slate-800">
                            <span>
                              {p.paymentMode.replace(/_/g, " ")}
                              {p.referenceNumber ? ` • ${p.referenceNumber}` : ""}
                            </span>
                            <span className="text-emerald-400 print:text-emerald-800 font-bold">
                              {new Date(p.paymentDate).toLocaleDateString("en-IN", {
                                timeZone: "Asia/Kolkata",
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 mb-3 print:mb-2">
                      <div className="flex items-center gap-2 text-cyan-400 print:text-blue-800 text-xs print:text-[10px] font-bold uppercase">
                        <QrCode className="h-4 w-4 print:h-3.5 print:w-3.5 shrink-0" />
                        <span>Instant UPI Payment QR</span>
                      </div>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-950/70 px-2 py-0.5 text-[9.5px] font-bold uppercase text-emerald-400 no-print">
                        0% Fee
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row print:flex-row items-center print:items-start gap-4 print:gap-3">
                      {qrDataUrl && (
                        <div className="bg-white p-2 print:p-1.5 rounded-xl print:rounded-lg shadow-lg print:shadow-none print:border print:border-slate-200 shrink-0">
                          <img
                            src={qrDataUrl}
                            alt="UPI Payment QR Code"
                            className="w-28 h-28 print:w-24 print:h-24 object-contain"
                          />
                        </div>
                      )}
                      <div className="text-xs print:text-[10px] space-y-1.5 print:space-y-0.5 text-slate-300 print:text-slate-800 min-w-0 flex-1 w-full">
                        <div className="font-mono text-[11px] print:text-[10px]">
                          <span className="text-slate-400 print:text-slate-600 block text-[10px] uppercase">
                            UPI VPA
                          </span>
                          <span className="text-cyan-400 print:text-blue-800 font-bold break-all">
                            {liveUpiId}
                          </span>
                        </div>
                        <p className="text-slate-400 print:text-slate-600 font-mono text-[11px] print:text-[10px] leading-snug">
                          Payee:{" "}
                          <span className="text-white print:text-slate-900 font-semibold">
                            {livePayeeName}
                          </span>
                        </p>
                        <p className="text-slate-400 print:text-slate-600 font-mono text-[11px] print:text-[10px]">
                          Amount:{" "}
                          <span className="text-emerald-400 print:text-emerald-700 font-bold">
                            {formatINR(payableAmount)}
                          </span>
                        </p>
                        <p className="text-[10px] print:text-[9px] text-slate-400 print:text-slate-600 leading-snug">
                          Scan via PhonePe, Google Pay, Paytm, or BHIM.
                        </p>
                      </div>
                    </div>

                    {showPayActions && (
                      <UpiPayActions
                        upiUri={liveUpiUri}
                        upiId={liveUpiId}
                        formattedAmount={formatINR(payableAmount)}
                      />
                    )}
                  </>
                )}
              </div>

              {(company.bankName || company.accountNo || company.ifscCode) && (
                <div className="mt-4 pt-3 print:mt-2.5 print:pt-2 border-t border-slate-800 print:border-slate-300 space-y-1 print:space-y-0.5 text-[11px] print:text-[10px] font-mono text-slate-300 print:text-slate-800">
                  <div className="flex items-center gap-1.5 text-emerald-400 print:text-emerald-800 font-sans font-bold uppercase text-[10px] print:text-[9.5px] mb-1 print:mb-0.5">
                    <Landmark className="h-3.5 w-3.5 print:h-3 print:w-3 shrink-0" />
                    <span>Bank Transfer (NEFT / IMPS / RTGS)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 print:flex print:flex-wrap print:gap-x-4 gap-x-3 gap-y-1 print:gap-y-0.5">
                    {company.bankName && (
                      <p className="text-slate-400 print:text-slate-600 sm:col-span-2">
                        Bank: <span className="text-white print:text-slate-900 font-semibold">{company.bankName}</span>
                      </p>
                    )}
                    {company.accountNo && (
                      <p className="text-slate-400 print:text-slate-600">
                        A/C: <span className="text-white print:text-slate-900 font-bold">{company.accountNo}</span>
                      </p>
                    )}
                    {company.ifscCode && (
                      <p className="text-slate-400 print:text-slate-600">
                        IFSC: <span className="text-cyan-400 print:text-blue-800 font-bold">{company.ifscCode}</span>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Tax Totals Summary + Online Card Checkout */}
            <div className="md:col-span-6 print:col-span-5 flex flex-col justify-between gap-4 print:gap-0 order-1 md:order-2 print:order-2">
              <div className="rounded-xl border border-slate-800/80 bg-[#070b14] p-4 sm:p-5 print:rounded-none print:border-0 print:bg-transparent print:p-0 space-y-2 print:space-y-1 font-mono text-xs print:text-[10.5px] flex-1">
                <div className="flex justify-between text-slate-400 print:text-slate-700">
                  <span>Taxable Subtotal:</span>
                  <span>{formatINR(invoice.subtotal)}</span>
                </div>

                {invoice.taxType === "INTRA_STATE" ? (
                  <>
                    <div className="flex justify-between text-slate-400 print:text-slate-700">
                      <span>CGST ({invoice.cgstRate}%):</span>
                      <span>{formatINR(invoice.cgstAmount)}</span>
                    </div>
                    <div className="flex justify-between text-slate-400 print:text-slate-700">
                      <span>SGST ({invoice.sgstRate}%):</span>
                      <span>{formatINR(invoice.sgstAmount)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-slate-400 print:text-slate-700">
                    <span>IGST ({invoice.igstRate}%):</span>
                    <span>{formatINR(invoice.igstAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between border-t border-slate-700 print:border-slate-400 pt-2 print:pt-1.5 text-base print:text-sm font-bold text-white print:text-slate-900">
                  <span>{isProforma ? "Proforma Total:" : "Invoice Total:"}</span>
                  <span>{formatINR(invoice.totalAmount)}</span>
                </div>

                <div className="flex justify-between text-emerald-400 print:text-emerald-700 pt-1 print:pt-0.5">
                  <span>Amount Paid:</span>
                  <span>{formatINR(invoice.amountPaid)}</span>
                </div>

                <div className="flex justify-between text-base print:text-sm font-bold text-cyan-400 print:text-blue-800 border-t border-slate-800 print:border-slate-300 pt-2 print:pt-1.5">
                  <span>Balance Due:</span>
                  <span>{formatINR(invoice.balanceDue)}</span>
                </div>

                <p className="text-[11px] print:text-[9.5px] text-slate-400 print:text-slate-600 font-sans italic pt-1.5 print:pt-1 leading-snug">
                  Amount in words: {numberToWords(invoice.totalAmount)}
                </p>

                {displayPayments.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800 print:border-slate-300 space-y-1">
                    <p className="text-[10px] font-sans font-bold uppercase tracking-wider text-emerald-400 print:text-emerald-800">
                      Recorded Payment Receipts
                    </p>
                    {displayPayments.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] print:text-[9.5px] text-slate-300 print:text-slate-700"
                      >
                        <span className="truncate">
                          {p.paymentMode.replace(/_/g, " ")}
                          {p.referenceNumber ? ` • ${p.referenceNumber}` : ""}
                        </span>
                        <span className="font-bold text-emerald-400 print:text-emerald-700 shrink-0">
                          {formatINR(p.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {showRazorpay && (
                <RazorpayPayButton
                  token={token}
                  formattedAmount={formatINR(payableAmount)}
                  mode={razorpay.mode}
                />
              )}
            </div>
          </div>

          {/* Footer Signature */}
          <div className="mt-6 pt-5 sm:mt-8 sm:pt-6 print:mt-4 print:pt-3 border-t border-slate-800 print:border-slate-300 flex flex-col sm:flex-row print:flex-row justify-between items-start sm:items-end print:items-end gap-6 text-xs print:text-[10px] text-slate-400 print:text-slate-700 print-avoid-break">
            <div className="w-full sm:max-w-[60%] print:max-w-[60%]">
              <p className="font-semibold text-slate-300 print:text-slate-900">
                Terms &amp; Conditions:
              </p>
              <p className="text-[11px] print:text-[9.5px] text-slate-500 print:text-slate-700 whitespace-pre-line mt-1 print:mt-0.5 leading-snug">
                {displayTerms}
              </p>
            </div>
            <div className="w-full sm:w-auto text-right shrink-0">
              <div className="flex justify-end items-end border-b border-dashed border-slate-700 print:border-slate-400 w-52 print:w-44 ml-auto pb-1 mb-1.5 print:mb-1">
                <img
                  src="/api/public/signature"
                  alt="Authorized Signatory"
                  className="h-14 print:h-11 w-auto max-w-[180px] object-contain brightness-0 invert print:filter-none"
                />
              </div>
              <p className="text-slate-300 print:text-slate-900 font-semibold print:text-[10.5px]">
                For {company.name}
              </p>
              <p className="text-[11px] print:text-[9.5px] text-slate-500 print:text-slate-600">
                Authorized Signatory
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
