import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/gst";
import { getSession } from "@/lib/auth";
import { isFullAdminRole } from "@/lib/permissions";
import { getCompanySettings } from "@/lib/settings";
import Link from "next/link";
import { PlusCircle, ExternalLink, CornerDownRight } from "lucide-react";
import { ConvertQuotationButton } from "@/components/admin/ConvertQuotationButton";
import { CopyPortalLinkButton } from "@/components/admin/CopyPortalLinkButton";
import { WhatsAppShareButton } from "@/components/admin/WhatsAppShareButton";
import { QuotationReviseModal } from "@/components/admin/QuotationReviseModal";
import { SuperAdminDeleteButton } from "@/components/admin/SuperAdminDeleteButton";

export const dynamic = "force-dynamic";

export default async function AdminQuotationsPage() {
  const [session, company, quotations] = await Promise.all([
    getSession(),
    getCompanySettings(),
    prisma.quotation.findMany({
      include: {
        customer: true,
        items: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const isSuperAdmin = isFullAdminRole(session?.role);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1d1d1f] tracking-tight">
            Quotations &amp; Proposals
          </h1>
          <p className="text-xs text-[#6e6e73] mt-1">
            Client proposals with automated Haryana GST calculations, live client portal links, and 1-click invoice conversion.
          </p>
        </div>

        <Link
          href="/admin/quotations/create"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] px-4 py-2 text-xs font-semibold text-white shadow-xs transition self-start sm:self-auto"
        >
          <PlusCircle className="h-3.5 w-3.5" /> Create Quotation
        </Link>
      </div>

      {quotations.length === 0 ? (
        <div className="admin-card py-14 px-6 text-center text-xs text-slate-500">
          No quotations created yet. Click <b>Create Quotation</b> above to generate one.
        </div>
      ) : (
        <div className="space-y-3.5">
          {quotations.map((quote) => {
            let revNum = 1;
            try {
              if (quote.notes?.startsWith("{")) {
                const parsed = JSON.parse(quote.notes);
                if (parsed.rev && parsed.rev > 1) revNum = parsed.rev;
              }
            } catch {}

            const visibleItems = quote.items.slice(0, 3);
            const extraItems = quote.items.length - visibleItems.length;

            return (
              <div
                key={quote.id}
                className="admin-card p-4 sm:p-5 space-y-3.5 transition hover:border-slate-300"
              >
                {/* Top Row: Quote #, Badges, Date + Totals */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-blue-600">
                        {quote.quoteNumber}
                      </span>

                      {revNum > 1 && (
                        <span className="rounded-md bg-amber-100 border border-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          Rev {revNum}
                        </span>
                      )}

                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                          quote.taxType === "INTRA_STATE"
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200"
                        }`}
                      >
                        {quote.taxType === "INTRA_STATE" ? "CGST+SGST" : "IGST 18%"}
                      </span>

                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase border ${
                          quote.status === "ACCEPTED"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : quote.status === "CONVERTED"
                            ? "bg-purple-50 text-purple-700 border-purple-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {quote.status}
                      </span>

                      <span className="text-[11px] text-slate-400 font-medium">
                        &bull; {new Date(quote.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h3 className="text-base font-bold text-slate-900">
                        {quote.customer.companyName}
                      </h3>
                      <span className="text-xs text-slate-500">
                        {quote.customer.state} ({quote.customer.stateCode})
                        {quote.customer.gstin ? ` • GSTIN: ${quote.customer.gstin}` : ""}
                      </span>
                    </div>
                  </div>

                  {/* Right Totals Box */}
                  <div className="flex flex-wrap items-center gap-4 sm:gap-5 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 shrink-0 font-mono">
                    <div>
                      <div className="text-[10px] font-sans font-semibold uppercase text-slate-500">
                        Taxable
                      </div>
                      <div className="text-xs font-bold text-slate-700">
                        {formatINR(quote.subtotal)}
                      </div>
                    </div>

                    <div className="h-7 w-px bg-slate-200" />

                    <div>
                      <div className="text-[10px] font-sans font-semibold uppercase text-slate-500">
                        Grand Total
                      </div>
                      <div className="text-sm font-extrabold text-slate-900">
                        {formatINR(quote.totalAmount)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Line Items & Description Preview Box */}
                {visibleItems.length > 0 && (
                  <div className="rounded-xl border border-slate-200/80 bg-[#f8f9fb] px-3.5 py-2.5 space-y-1.5">
                    {visibleItems.map((it) => (
                      <div
                        key={it.id}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-1.5 min-w-0 text-slate-800 font-medium">
                          <CornerDownRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{it.description}</span>
                          {it.quantity !== 1 && (
                            <span className="text-[11px] font-mono text-slate-500 shrink-0">
                              (×{it.quantity})
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-700 shrink-0">
                          {formatINR(it.totalAmount)}
                        </span>
                      </div>
                    ))}
                    {extraItems > 0 && (
                      <div className="pl-5 text-[11px] font-semibold text-blue-600">
                        +{extraItems} more {extraItems === 1 ? "item" : "items"}
                      </div>
                    )}
                  </div>
                )}

                {/* Bottom Full Action Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  {quote.status !== "CONVERTED" && (
                    <ConvertQuotationButton quotationId={quote.id} />
                  )}

                  <QuotationReviseModal quote={quote} />

                  <WhatsAppShareButton
                    phone={quote.customer.phone}
                    clientName={quote.customer.companyName}
                    documentType="Quotation"
                    documentNumber={quote.quoteNumber}
                    amount={quote.totalAmount}
                    portalUrl={`https://garvix.in/portal/quotation/${quote.token}`}
                    companyName={company.name}
                  />

                  <CopyPortalLinkButton token={quote.token} type="quotation" />

                  <Link
                    href={`/portal/quotation/${quote.token}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition shadow-xs"
                  >
                    <ExternalLink className="h-3 w-3" />
                    <span>Open Portal</span>
                  </Link>

                  {isSuperAdmin && (
                    <div className="ml-auto">
                      <SuperAdminDeleteButton
                        entity="quotation"
                        id={quote.id}
                        label={`quotation ${quote.quoteNumber}`}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
