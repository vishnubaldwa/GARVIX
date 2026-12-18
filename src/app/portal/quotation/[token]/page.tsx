import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/gst";
import { notFound } from "next/navigation";
import { CheckCircle } from "lucide-react";
import { GarvixLogoMark } from "@/components/brand/GarvixLogo";
import { ClientQuotationAcceptButton } from "@/components/portal/ClientQuotationAcceptButton";
import { PrintButton } from "@/components/portal/PrintButton";
import { getCompanySettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function ClientQuotationPage({ params }: Props) {
  const { token } = await params;
  const company = await getCompanySettings();

  const quotation = await prisma.quotation.findUnique({
    where: { token },
    include: {
      customer: true,
      items: true,
      invoices: true,
    },
  });

  if (!quotation) {
    notFound();
  }

  const isAccepted = quotation.status === "ACCEPTED" || quotation.status === "CONVERTED";
  const proformaInvoice = quotation.invoices?.[0];

  return (
    <div className="min-h-screen bg-[#07090e] py-4 sm:py-10 px-3 sm:px-6 lg:px-8 text-slate-100 print:min-h-0 print:bg-white print:p-0 print:text-slate-900">
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 print:max-w-none print:space-y-0">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 rounded-xl border border-cyan-500/30 bg-[#0d1424] p-3.5 sm:p-4 no-print">
          <div className="min-w-0">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400 block truncate">
              {company.name} Client Document Portal
            </span>
            <h2 className="text-sm sm:text-base font-bold text-white font-mono">
              Quotation #{quotation.quoteNumber}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
            <PrintButton />
            {!isAccepted && (
              <ClientQuotationAcceptButton token={token} />
            )}
          </div>
        </div>

        {isAccepted && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-4 text-emerald-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0" />
              <span>
                <strong>Quotation Accepted!</strong> Signed by {quotation.acceptedSignature || "Authorized Signatory"} on {quotation.acceptedAt ? new Date(quotation.acceptedAt).toLocaleDateString("en-IN") : "Record"}.
              </span>
            </div>
            {proformaInvoice && (
              <a
                href={`/portal/invoice/${proformaInvoice.token}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-bold text-black hover:bg-cyan-400 transition shrink-0"
              >
                <span>View Proforma Invoice (PI) →</span>
              </a>
            )}
          </div>
        )}

        {/* Printable Quotation Document Card */}
        <div className="rounded-2xl border border-slate-800 bg-[#0b101c] p-4 sm:p-8 md:p-12 shadow-2xl text-slate-200 print:rounded-none print:border-0 print:bg-white print:p-2 print:shadow-none print:text-slate-900">
          {/* Centered Document Title */}
          <div className="text-center pb-3 mb-4 sm:pb-4 sm:mb-6 print:pb-1.5 print:mb-2 border-b border-slate-800/80 print:border-slate-300">
            <span className="inline-block rounded-md border border-cyan-500/40 bg-cyan-950/40 print:border-blue-700 print:bg-blue-50 px-4 py-1 print:px-4 print:py-0.5 text-sm sm:text-base print:text-xs font-mono font-black tracking-[0.18em] uppercase text-cyan-300 print:text-blue-900">
              QUOTATION
            </span>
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
                Quotation No.
              </p>
              <p className="text-sm print:text-xs font-bold text-white print:text-slate-900 font-mono">
                {quotation.quoteNumber}
              </p>
              <p className="text-xs print:text-[10.5px] text-slate-400 print:text-slate-700">
                Date:{" "}
                {new Date(quotation.createdAt).toLocaleDateString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}
              </p>
              <p className="text-xs print:text-[10.5px] text-slate-400 print:text-slate-700">
                Valid Until:{" "}
                {quotation.validUntil
                  ? new Date(quotation.validUntil).toLocaleDateString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    })
                  : "15 Days from Date"}
              </p>
            </div>
          </div>

          {/* Client Info */}
          <div className="my-5 sm:my-8 print:my-3 rounded-xl border border-slate-800/80 bg-[#070b14] p-4 sm:p-5 print:rounded-lg print:border-slate-300 print:bg-slate-50 print:p-3 print-avoid-break">
            <span className="text-[10px] print:text-[9px] font-bold uppercase tracking-wider text-slate-500">
              Quotation Prepared For:
            </span>
            <h3 className="text-base print:text-xs font-bold text-white print:text-slate-900 mt-1 print:mt-0.5">
              {quotation.customer.companyName}
            </h3>
            {quotation.customer.contactPerson && (
              <p className="text-xs print:text-[10px] text-slate-300 print:text-slate-700 mt-0.5">
                Attn: {quotation.customer.contactPerson}
              </p>
            )}
            <p className="text-xs print:text-[10px] text-slate-400 print:text-slate-600 mt-1 print:mt-0.5 leading-snug">
              {quotation.customer.billingAddress || "Office address on file"}
            </p>
            <p className="text-xs print:text-[10px] text-slate-400 print:text-slate-700">
              State: {quotation.customer.state} ({quotation.customer.stateCode}) &bull; Phone:{" "}
              {quotation.customer.phone}
            </p>
            {quotation.customer.gstin && (
              <p className="text-xs print:text-[10px] text-cyan-400 print:text-blue-800 font-mono font-bold mt-0.5">
                Client GSTIN: {quotation.customer.gstin}
              </p>
            )}
          </div>

          {/* Line Items — Mobile Card View (Zero Horizontal Scroll) */}
          <div className="sm:hidden print:hidden space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Line Items ({quotation.items.length})
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Amount (₹)
              </span>
            </div>
            {quotation.items.map((item, index) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800/90 bg-[#070b14] p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded bg-slate-800 px-1.5 text-[10px] font-mono font-bold text-slate-300 shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <p className="text-xs font-semibold text-white leading-snug break-words">
                      {item.description}
                    </p>
                  </div>
                  <span className="text-sm font-mono font-bold text-white shrink-0">
                    {formatINR(item.totalAmount)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-800/80 pt-2 text-[11px] font-mono text-slate-400">
                  <span>HSN/SAC: {item.hsnCode}</span>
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
                  <th className="py-3 px-3 print:py-1.5 print:px-2">Description</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2">HSN/SAC</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2 text-right">Qty</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2 text-right">Unit Rate</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2 text-right">Tax (18%)</th>
                  <th className="py-3 px-3 print:py-1.5 print:px-2 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-slate-200 font-mono">
                {quotation.items.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-900/30 print-avoid-break">
                    <td className="py-3 px-3 print:py-1.5 print:px-2 text-slate-500 print:text-slate-600">
                      {index + 1}
                    </td>
                    <td className="py-3 px-3 print:py-1.5 print:px-2 font-sans font-medium text-slate-200 print:text-slate-900">
                      {item.description}
                    </td>
                    <td className="py-3 px-3 print:py-1.5 print:px-2 text-slate-400 print:text-slate-700">
                      {item.hsnCode}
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

          {/* Tax Breakdown & Totals */}
          <div className="mt-6 pt-5 sm:mt-8 sm:pt-6 print:mt-3 print:pt-3 border-t border-slate-800 print:border-slate-300 flex flex-col-reverse sm:flex-row print:flex-row justify-between gap-6 print:gap-4 print-avoid-break">
            <div className="max-w-md print:max-w-[58%] text-xs print:text-[10px] space-y-2 print:space-y-1 text-slate-400 print:text-slate-700">
              <h4 className="font-bold uppercase text-slate-300 print:text-slate-900 text-[11px] print:text-[10px]">
                Terms &amp; Conditions:
              </h4>
              <p className="whitespace-pre-line leading-relaxed print:leading-snug text-[11px] print:text-[9.5px]">
                {quotation.terms || "1. 50% Advance with official Purchase Order, 50% on installation/delivery.\n2. Goods remain property of GARVIX until paid in full.\n3. Haryana State Jurisdiction."}
              </p>
            </div>

            <div className="w-full sm:w-72 print:w-64 space-y-2 print:space-y-1 font-mono text-xs print:text-[10.5px] shrink-0">
              <div className="flex justify-between text-slate-400 print:text-slate-700">
                <span>Subtotal (Taxable):</span>
                <span>{formatINR(quotation.subtotal)}</span>
              </div>

              {quotation.taxType === "INTRA_STATE" ? (
                <>
                  <div className="flex justify-between text-slate-400 print:text-slate-700">
                    <span>CGST (9%):</span>
                    <span>{formatINR(quotation.cgstAmount)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400 print:text-slate-700">
                    <span>SGST (9%):</span>
                    <span>{formatINR(quotation.sgstAmount)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-slate-400 print:text-slate-700">
                  <span>IGST (18%):</span>
                  <span>{formatINR(quotation.igstAmount)}</span>
                </div>
              )}

              <div className="flex justify-between border-t border-slate-700 print:border-slate-400 pt-2 print:pt-1.5 text-base print:text-sm font-bold text-cyan-400 print:text-blue-800">
                <span>Grand Total:</span>
                <span>{formatINR(quotation.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Footer Signature */}
          <div className="mt-8 pt-6 sm:mt-12 sm:pt-8 print:mt-4 print:pt-3 border-t border-slate-800 print:border-slate-300 flex flex-col sm:flex-row print:flex-row justify-between items-start sm:items-end print:items-end gap-6 text-xs print:text-[10px] text-slate-400 print:text-slate-700 print-avoid-break">
            <div className="w-full sm:w-auto">
              <p className="font-semibold text-slate-300 print:text-slate-900">
                Thank you for considering {company.name}.
              </p>
              <p className="text-[11px] print:text-[9.5px] text-slate-500 print:text-slate-600 mt-1 print:mt-0.5">
                Computer-generated quotation powered by {company.name}.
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
