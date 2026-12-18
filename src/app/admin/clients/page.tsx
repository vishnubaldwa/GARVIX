import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/gst";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import { getCompanySettings } from "@/lib/settings";
import { getTermsTemplates } from "@/lib/terms-templates";
import { ClientCreateModal } from "@/components/admin/ClientCreateModal";
import {
  ClientsHubView,
  ClientHubRecord,
} from "@/components/admin/ClientsHubView";

export const dynamic = "force-dynamic";

export default async function AdminClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ openClient?: string; tab?: string }>;
}) {
  const sp = await searchParams;
  const initialOpenClientId = sp.openClient?.trim() || undefined;
  const rawTab = (sp.tab || "").toUpperCase();
  const initialOpenTab =
    rawTab === "QUOTATIONS" ||
    rawTab === "PI" ||
    rawTab === "TAX" ||
    rawTab === "PENDING"
      ? rawTab
      : undefined;

  const [session, company, customers, termsTemplates] = await Promise.all([
    getSession(),
    getCompanySettings(),
    prisma.customer.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        quotations: {
          orderBy: { createdAt: "desc" },
          include: { items: true },
        },
        invoices: {
          orderBy: [{ invoiceDate: "desc" }, { createdAt: "desc" }],
          include: {
            items: true,
            payments: {
              orderBy: { createdAt: "asc" },
            },
          },
        },
      },
    }),
    getTermsTemplates(),
  ]);

  const isSuperAdmin = isFullAdminRole(session?.role);
  const canManageInvoices =
    isSuperAdmin ||
    (session?.role
      ? await hasPermission(session.role, "CAN_MANAGE_INVOICES")
      : false);

  const totalClients = customers.length;
  const b2bClients = customers.filter((c) => c.isB2B || c.gstin).length;
  const totalPendingAll = customers.reduce(
    (sum, c) => sum + c.invoices.reduce((s, inv) => s + inv.balanceDue, 0),
    0
  );

  const serializedClients: ClientHubRecord[] = customers.map((c) => ({
    id: c.id,
    companyName: c.companyName,
    contactPerson: c.contactPerson,
    phone: c.phone,
    email: c.email,
    gstin: c.gstin,
    state: c.state,
    stateCode: c.stateCode,
    billingAddress: c.billingAddress,
    isB2B: c.isB2B,
    quotations: c.quotations.map((q) => ({
      id: q.id,
      quoteNumber: q.quoteNumber,
      token: q.token,
      taxType: q.taxType,
      subtotal: q.subtotal,
      totalAmount: q.totalAmount,
      status: q.status,
      notes: q.notes,
      createdAt: q.createdAt.toISOString(),
      items: q.items.map((it) => ({
        id: it.id,
        productId: it.productId,
        description: it.description,
        hsnCode: it.hsnCode,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        totalAmount: it.totalAmount,
      })),
    })),
    invoices: c.invoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      originalProformaNumber: inv.originalProformaNumber || null,
      token: inv.token,
      invoiceType: inv.invoiceType,
      invoiceDate: inv.invoiceDate.toISOString(),
      taxType: inv.taxType,
      subtotal: inv.subtotal,
      totalAmount: inv.totalAmount,
      amountPaid: inv.amountPaid,
      balanceDue: inv.balanceDue,
      paymentStatus: inv.paymentStatus,
      allowCardPayment: inv.allowCardPayment,
      terms: inv.terms || null,
      items: inv.items.map((it) => ({
        id: it.id,
        productId: it.productId,
        description: it.description,
        hsnCode: it.hsnCode,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        totalAmount: it.totalAmount,
      })),
      payments: inv.payments.map((p) => ({
        id: p.id,
        paymentDate: p.paymentDate.toISOString(),
        amount: p.amount,
        paymentMode: p.paymentMode,
        referenceNumber: p.referenceNumber || null,
      })),
    })),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Clients &amp; Customer Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create &amp; manage Quotations, Proforma (PI), Tax Invoices, and Pending Balances directly inside each client card.
          </p>
        </div>

        <ClientCreateModal />
      </div>

      {/* Global Overview KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="admin-card p-4">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            Total Clients
          </span>
          <p className="mt-1 text-2xl font-black text-slate-900 font-mono">
            {totalClients}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Active business accounts
          </p>
        </div>

        <div className="admin-card p-4">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            B2B Registered
          </span>
          <p className="mt-1 text-2xl font-black text-blue-600 font-mono">
            {b2bClients}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Entities with valid GSTIN
          </p>
        </div>

        <div className="admin-card p-4">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            Total Pending Balance
          </span>
          <p
            className={`mt-1 text-2xl font-black font-mono ${
              totalPendingAll > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {totalPendingAll > 0 ? formatINR(totalPendingAll) : "Settled ✓"}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Combined unpaid PI &amp; Tax invoices
          </p>
        </div>
      </div>

      {/* Interactive Client KPI Hub Cards */}
      <ClientsHubView
        clients={serializedClients}
        companyName={company.name}
        isSuperAdmin={isSuperAdmin}
        canManageInvoices={canManageInvoices}
        initialOpenClientId={initialOpenClientId}
        initialOpenTab={initialOpenTab}
        termsTemplates={termsTemplates.map((t) => ({
          id: t.id,
          title: t.title,
          content: t.content,
        }))}
      />
    </div>
  );
}
