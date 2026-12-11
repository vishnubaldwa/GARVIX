import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/gst";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import { getCompanySettings } from "@/lib/settings";
import Link from "next/link";
import { PlusCircle, ExternalLink } from "lucide-react";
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
              : "GST Tax Invoices with Dynamic NPCI UPI QR code, E-Way details, and payment reconciliation."}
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

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Invoice #</th>
                <th className="py-3 px-4">Customer &amp; State</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Tax Type</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Taxable</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Total</th>
                <th className="py-3 px-4 text-right text-emerald-700 whitespace-nowrap">Paid</th>
                <th className="py-3 px-4 text-right text-amber-700 whitespace-nowrap">Balance</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50 transition">
                  <td className="py-3.5 px-4 font-bold text-blue-600 whitespace-nowrap">
                    <div>{inv.invoiceNumber}</div>
                    <span
                      className={`mt-1 inline-block rounded px-1.5 py-0.5 font-sans text-[9.5px] font-bold uppercase ${
                        inv.invoiceType === "PROFORMA_INVOICE"
                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                          : "bg-blue-50 text-blue-700 border border-blue-200"
                      }`}
                    >
                      {inv.invoiceType === "PROFORMA_INVOICE" ? "Proforma (PI)" : "Tax Invoice"}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 font-sans">
                    <div className="font-bold text-slate-900 text-sm">{inv.customer.companyName}</div>
                    <div className="text-[11px] text-slate-500">
                      {inv.customer.state} ({inv.customer.stateCode}) {inv.customer.gstin ? `• ${inv.customer.gstin}` : ""}
                    </div>
                    {inv.items.length > 0 && (
                      <div className="mt-1 text-[11px] text-slate-700 font-medium line-clamp-2 max-w-xs">
                        {inv.items
                          .slice(0, 2)
                          .map((it) => it.description)
                          .join(" • ")}
                        {inv.items.length > 2 && (
                          <span className="ml-1 text-blue-600 font-semibold">
                            +{inv.items.length - 2} more
                          </span>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-center font-sans whitespace-nowrap">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        inv.taxType === "INTRA_STATE"
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                      }`}
                    >
                      {inv.taxType === "INTRA_STATE" ? "CGST+SGST" : "IGST"}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right text-slate-600 whitespace-nowrap">
                    {formatINR(inv.subtotal)}
                  </td>

                  <td className="py-3.5 px-4 text-right font-bold text-slate-900 text-sm whitespace-nowrap">
                    {formatINR(inv.totalAmount)}
                  </td>

                  <td className="py-3.5 px-4 text-right text-emerald-700 font-semibold whitespace-nowrap">
                    {formatINR(inv.amountPaid)}
                  </td>

                  <td className="py-3.5 px-4 text-right text-amber-700 font-bold whitespace-nowrap">
                    {formatINR(inv.balanceDue)}
                  </td>

                  <td className="py-3.5 px-4 text-center font-sans whitespace-nowrap">
                    <span
                      className={`inline-block rounded-md px-2.5 py-1 text-[10px] font-bold uppercase ${
                        inv.paymentStatus === "PAID"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : inv.paymentStatus === "PARTIAL"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      {inv.paymentStatus}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right font-sans whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {inv.invoiceType === "PROFORMA_INVOICE" && canManageInvoices && (
                        <ConvertProformaButton
                          invoiceId={inv.id}
                          invoiceNumber={inv.invoiceNumber}
                          customerName={inv.customer.companyName}
                          totalAmountFormatted={formatINR(inv.totalAmount)}
                          amountPaidFormatted={formatINR(inv.amountPaid)}
                        />
                      )}

                      <WhatsAppShareButton
                        phone={inv.customer.phone}
                        clientName={inv.customer.companyName}
                        documentType={inv.invoiceType === "PROFORMA_INVOICE" ? "Proforma Invoice" : "Tax Invoice"}
                        documentNumber={inv.invoiceNumber}
                        amount={inv.totalAmount}
                        portalUrl={`https://garvix.in/portal/invoice/${inv.token}`}
                        companyName={company.name}
                        iconOnly
                      />

                      <RecordPaymentModal invoice={inv} iconOnly />

                      {canManageInvoices && inv.paymentStatus !== "PAID" && (
                        <ToggleCardPaymentButton
                          invoiceId={inv.id}
                          initialEnabled={inv.allowCardPayment}
                        />
                      )}

                      <CopyPortalLinkButton token={inv.token} type="invoice" iconOnly />

                      <Link
                        href={`/portal/invoice/${inv.token}`}
                        target="_blank"
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition"
                        title="View Tax Invoice & Dynamic UPI QR"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>

                      {isSuperAdmin && (
                        <SuperAdminDeleteButton
                          entity="invoice"
                          id={inv.id}
                          label={`invoice ${inv.invoiceNumber}`}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
