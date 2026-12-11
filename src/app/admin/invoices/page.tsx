import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/gst";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import { getCompanySettings } from "@/lib/settings";
import Link from "next/link";
import { PlusCircle, ExternalLink, CornerDownRight } from "lucide-react";
import { CopyPortalLinkButton } from "@/components/admin/CopyPortalLinkButton";
import { RecordPaymentModal } from "@/components/admin/RecordPaymentModal";
import { WhatsAppShareButton } from "@/components/admin/WhatsAppShareButton";
import { SuperAdminDeleteButton } from "@/components/admin/SuperAdminDeleteButton";
import { ConvertProformaButton } from "@/components/admin/ConvertProformaButton";
import { ToggleCardPaymentButton } from "@/components/admin/ToggleCardPaymentButton";

export const dynamic = "force-dynamic";

export default async function AdminInvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const activeType = (sp.type || "ALL").toUpperCase();
  const activeStatus = (sp.status || "").toUpperCase();

  const [session, company, allInvoices] = await Promise.all([
    getSession(),
    getCompanySettings(),
    prisma.invoice.findMany({
      include: {
        customer: true,
        items: true,
        payments: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const isSuperAdmin = isFullAdminRole(session?.role);
  const canManageInvoices =
    isSuperAdmin ||
    (session?.role ? await hasPermission(session.role, "CAN_MANAGE_INVOICES") : false);

  const piCount = allInvoices.filter((i) => i.invoiceType === "PROFORMA_INVOICE").length;
  const taxCount = allInvoices.filter((i) => i.invoiceType !== "PROFORMA_INVOICE").length;
  const unpaidCount = allInvoices.filter((i) => i.paymentStatus !== "PAID").length;

  const invoices = allInvoices.filter((inv) => {
    if (activeType === "PI" && inv.invoiceType !== "PROFORMA_INVOICE") return false;
    if (activeType === "TAX" && inv.invoiceType === "PROFORMA_INVOICE") return false;
    if (activeStatus === "UNPAID" && inv.paymentStatus === "PAID") return false;
    return true;
  });

  const heading =
    activeType === "PI"
      ? "Proforma Invoices (PI)"
      : activeType === "TAX"
      ? "GST Tax Invoices"
      : "Invoices & Proforma (PI)";

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1d1d1f] tracking-tight">{heading}</h1>
          <p className="text-xs text-[#6e6e73] mt-1">
            {activeType === "PI"
              ? "Advance / Proforma invoices — click 'To Tax' anytime to upgrade into an official GST Tax Invoice."
              : "GST Tax Invoices with Dynamic NPCI UPI QR code, Razorpay Card Checkout, and payment reconciliation."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/invoices/create?type=PROFORMA_INVOICE"
            className="flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 px-4 py-2 text-xs font-semibold text-amber-900 transition"
          >
            <PlusCircle className="h-3.5 w-3.5" /> New Proforma (PI)
          </Link>
          <Link
            href="/admin/invoices/create?type=TAX_INVOICE"
            className="flex items-center gap-1.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] px-4 py-2 text-xs font-semibold text-white shadow-xs transition"
          >
            <PlusCircle className="h-3.5 w-3.5" /> New Tax Invoice
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          {
            href: "/admin/invoices",
            label: `All (${allInvoices.length})`,
            active: activeType === "ALL" && !activeStatus,
          },
          {
            href: "/admin/invoices?type=PI",
            label: `Proforma / PI (${piCount})`,
            active: activeType === "PI" && !activeStatus,
          },
          {
            href: "/admin/invoices?type=TAX",
            label: `Tax Invoices (${taxCount})`,
            active: activeType === "TAX" && !activeStatus,
          },
          {
            href: "/admin/invoices?status=UNPAID",
            label: `Unpaid / Partial (${unpaidCount})`,
            active: activeStatus === "UNPAID",
          },
        ].map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              tab.active
                ? "bg-[#1d1d1f] text-white"
                : "bg-white border border-black/[0.08] text-[#424245] hover:bg-[#f5f5f7]"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Clean Full-Visibility Invoice Cards (Zero Horizontal Cut-Off) */}
      {invoices.length === 0 ? (
        <div className="admin-card py-14 px-6 text-center text-xs text-slate-500">
          No invoices match this filter yet. Click <b>New Proforma (PI)</b> or{" "}
          <b>New Tax Invoice</b> above to create one.
        </div>
      ) : (
        <div className="space-y-3.5">
          {invoices.map((inv) => {
            const isProforma = inv.invoiceType === "PROFORMA_INVOICE";
            const isPaid = inv.paymentStatus === "PAID";
            const visibleItems = inv.items.slice(0, 3);
            const extraItems = inv.items.length - visibleItems.length;

            return (
              <div
                key={inv.id}
                className="admin-card p-4 sm:p-5 space-y-3.5 transition hover:border-slate-300"
              >
                {/* Top Row: Invoice #, Badges, Date (left) + Financial Summary (right) */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-blue-600">
                        {inv.invoiceNumber}
                      </span>

                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase border ${
                          isProforma
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}
                      >
                        {isProforma ? "Proforma (PI)" : "Tax Invoice"}
                      </span>

                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                          inv.taxType === "INTRA_STATE"
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200"
                        }`}
                      >
                        {inv.taxType === "INTRA_STATE" ? "CGST+SGST" : "IGST 18%"}
                      </span>

                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase border ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : inv.paymentStatus === "PARTIAL"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {inv.paymentStatus}
                      </span>

                      <span className="text-[11px] text-slate-400 font-medium">
                        &bull; {new Date(inv.invoiceDate).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h3 className="text-base font-bold text-slate-900">
                        {inv.customer.companyName}
                      </h3>
                      <span className="text-xs text-slate-500">
                        {inv.customer.state} ({inv.customer.stateCode})
                        {inv.customer.gstin ? ` • GSTIN: ${inv.customer.gstin}` : ""}
                      </span>
                    </div>
                  </div>

                  {/* Right Money Metrics Strip */}
                  <div className="flex flex-wrap items-center gap-4 sm:gap-5 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 shrink-0 font-mono">
                    <div>
                      <div className="text-[10px] font-sans font-semibold uppercase text-slate-500">
                        Taxable
                      </div>
                      <div className="text-xs font-bold text-slate-700">
                        {formatINR(inv.subtotal)}
                      </div>
                    </div>

                    <div className="h-7 w-px bg-slate-200" />

                    <div>
                      <div className="text-[10px] font-sans font-semibold uppercase text-slate-500">
                        Total
                      </div>
                      <div className="text-sm font-extrabold text-slate-900">
                        {formatINR(inv.totalAmount)}
                      </div>
                    </div>

                    <div className="h-7 w-px bg-slate-200" />

                    <div>
                      <div className="text-[10px] font-sans font-semibold uppercase text-emerald-700">
                        Paid
                      </div>
                      <div className="text-xs font-bold text-emerald-700">
                        {formatINR(inv.amountPaid)}
                      </div>
                    </div>

                    <div className="h-7 w-px bg-slate-200" />

                    <div>
                      <div className="text-[10px] font-sans font-semibold uppercase text-amber-700">
                        Balance
                      </div>
                      <div
                        className={`text-sm font-extrabold ${
                          inv.balanceDue > 0 ? "text-amber-700" : "text-emerald-700"
                        }`}
                      >
                        {formatINR(inv.balanceDue)}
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

                {/* Bottom Full Action Bar (All Buttons Clearly Visible, Never Clipped) */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  {isProforma && canManageInvoices && (
                    <ConvertProformaButton
                      invoiceId={inv.id}
                      invoiceNumber={inv.invoiceNumber}
                      customerName={inv.customer.companyName}
                      totalAmountFormatted={formatINR(inv.totalAmount)}
                      amountPaidFormatted={formatINR(inv.amountPaid)}
                    />
                  )}

                  <RecordPaymentModal invoice={inv} />

                  <WhatsAppShareButton
                    phone={inv.customer.phone}
                    clientName={inv.customer.companyName}
                    documentType={isProforma ? "Proforma Invoice" : "Tax Invoice"}
                    documentNumber={inv.invoiceNumber}
                    amount={inv.totalAmount}
                    portalUrl={`https://garvix.in/portal/invoice/${inv.token}`}
                    companyName={company.name}
                  />

                  {canManageInvoices && !isPaid && (
                    <ToggleCardPaymentButton
                      invoiceId={inv.id}
                      initialEnabled={inv.allowCardPayment}
                      showLabel
                    />
                  )}

                  <CopyPortalLinkButton token={inv.token} type="invoice" />

                  <Link
                    href={`/portal/invoice/${inv.token}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition shadow-xs"
                  >
                    <ExternalLink className="h-3 w-3" />
                    <span>Open Portal</span>
                  </Link>

                  {isSuperAdmin && (
                    <div className="ml-auto">
                      <SuperAdminDeleteButton
                        entity="invoice"
                        id={inv.id}
                        label={`invoice ${inv.invoiceNumber}`}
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
