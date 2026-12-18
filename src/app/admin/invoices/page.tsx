import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import { getCompanySettings } from "@/lib/settings";
import { getTermsTemplates } from "@/lib/terms-templates";
import {
  InvoicesListView,
  type SerializedInvoiceRow,
} from "@/components/admin/InvoicesListView";
import Link from "next/link";
import { PlusCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminInvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const activeType = (sp.type || "ALL").toUpperCase();
  const activeStatus = (sp.status || "").toUpperCase();

  const [session, company, allInvoices, termsTemplates] = await Promise.all([
    getSession(),
    getCompanySettings(),
    prisma.invoice.findMany({
      include: {
        customer: true,
        items: true,
        payments: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: [{ invoiceDate: "desc" }, { createdAt: "desc" }],
    }),
    getTermsTemplates(),
  ]);

  const isSuperAdmin = isFullAdminRole(session?.role);
  const canManageInvoices =
    isSuperAdmin ||
    (session?.role ? await hasPermission(session.role, "CAN_MANAGE_INVOICES") : false);

  const piInvoices = allInvoices.filter((i) => i.invoiceType === "PROFORMA_INVOICE");
  const taxInvoices = allInvoices.filter((i) => i.invoiceType !== "PROFORMA_INVOICE");
  const unpaidCount = allInvoices.filter((i) => i.paymentStatus !== "PAID").length;

  const allInvoicesStats = {
    taxCount: taxInvoices.length,
    taxTotal: taxInvoices.reduce((s, i) => s + i.totalAmount, 0),
    piCount: piInvoices.length,
    piTotal: piInvoices.reduce((s, i) => s + i.totalAmount, 0),
    totalCollected: allInvoices.reduce((s, i) => s + i.amountPaid, 0),
    totalPending: allInvoices.reduce((s, i) => s + i.balanceDue, 0),
  };

  const filteredInvoices = allInvoices.filter((inv) => {
    if (activeType === "PI" && inv.invoiceType !== "PROFORMA_INVOICE") return false;
    if (activeType === "TAX" && inv.invoiceType === "PROFORMA_INVOICE") return false;
    if (activeStatus === "UNPAID" && inv.paymentStatus === "PAID") return false;
    return true;
  });

  const serializedInvoices: SerializedInvoiceRow[] = filteredInvoices.map((inv) => ({
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    originalProformaNumber: inv.originalProformaNumber || null,
    token: inv.token,
    invoiceType: inv.invoiceType,
    invoiceDate: inv.invoiceDate.toISOString(),
    subtotal: inv.subtotal,
    taxType: inv.taxType,
    cgstRate: inv.cgstRate,
    sgstRate: inv.sgstRate,
    igstRate: inv.igstRate,
    totalAmount: inv.totalAmount,
    amountPaid: inv.amountPaid,
    balanceDue: inv.balanceDue,
    paymentStatus: inv.paymentStatus,
    allowCardPayment: inv.allowCardPayment,
    terms: inv.terms || null,
    customer: {
      id: inv.customer.id,
      companyName: inv.customer.companyName,
      phone: inv.customer.phone,
      state: inv.customer.state,
      stateCode: inv.customer.stateCode,
      gstin: inv.customer.gstin || null,
    },
    items: inv.items.map((it) => ({
      id: it.id,
      productId: it.productId || null,
      description: it.description,
      hsnCode: it.hsnCode,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      totalAmount: it.totalAmount,
      serialNumbersList: it.serialNumbersList || null,
    })),
    payments: inv.payments.map((p) => ({
      id: p.id,
      paymentDate: p.paymentDate.toISOString(),
      amount: p.amount,
      paymentMode: p.paymentMode,
      referenceNumber: p.referenceNumber || null,
    })),
  }));

  const heading =
    activeType === "PI"
      ? "Proforma Invoices (PI)"
      : activeType === "TAX"
      ? "GST Tax Invoices"
      : "Invoices & Proforma (PI)";

  const subtitle =
    activeType === "PI"
      ? "Advance / Proforma invoices — edit anytime before payment or click 'To Tax' to upgrade into an official GST Tax Invoice."
      : activeType === "TAX"
      ? "Official GST Tax Invoices included in GSTR-1 / GSTR-3B with payment receipts and strict compliance delete guard."
      : "Manage Proforma Invoices (PI) and GST Tax Invoices with UPI QR, Razorpay Checkout, and live payment reconciliation.";

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1d1d1f] tracking-tight">{heading}</h1>
          <p className="text-xs text-[#6e6e73] mt-1">{subtitle}</p>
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
            label: `Proforma / PI (${piInvoices.length})`,
            active: activeType === "PI" && !activeStatus,
          },
          {
            href: "/admin/invoices?type=TAX",
            label: `Tax Invoices (${taxInvoices.length})`,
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

      <InvoicesListView
        invoices={serializedInvoices}
        allInvoicesStats={allInvoicesStats}
        companyName={company.name}
        isSuperAdmin={isSuperAdmin}
        canManageInvoices={canManageInvoices}
        termsTemplates={termsTemplates.map((t) => ({
          id: t.id,
          title: t.title,
          content: t.content,
        }))}
      />
    </div>
  );
}
