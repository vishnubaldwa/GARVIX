"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  CornerDownRight,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  X,
} from "lucide-react";
import { formatINR, normalizeHsnSac } from "@/lib/gst";
import { CopyPortalLinkButton } from "@/components/admin/CopyPortalLinkButton";
import { RecordPaymentModal } from "@/components/admin/RecordPaymentModal";
import { WhatsAppShareButton } from "@/components/admin/WhatsAppShareButton";
import { SuperAdminDeleteButton } from "@/components/admin/SuperAdminDeleteButton";
import { ConvertProformaButton } from "@/components/admin/ConvertProformaButton";
import { ToggleCardPaymentButton } from "@/components/admin/ToggleCardPaymentButton";
import {
  EditInvoiceModal,
  type TermsTemplateOption,
} from "@/components/admin/EditInvoiceModal";

export interface SerializedInvoiceItem {
  id: string;
  productId: string | null;
  description: string;
  hsnCode: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  serialNumbersList: string | null;
}

export interface SerializedInvoicePayment {
  id: string;
  paymentDate: string;
  amount: number;
  paymentMode: string;
  referenceNumber: string | null;
}

export interface SerializedInvoiceRow {
  id: string;
  invoiceNumber: string;
  originalProformaNumber: string | null;
  token: string;
  invoiceType: string;
  invoiceDate: string;
  subtotal: number;
  taxType: string;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  paymentStatus: string;
  allowCardPayment: boolean;
  terms: string | null;
  customer: {
    id: string;
    companyName: string;
    phone: string;
    state: string;
    stateCode: string;
    gstin: string | null;
  };
  items: SerializedInvoiceItem[];
  payments: SerializedInvoicePayment[];
}

function formatIstDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function dedupePayments(
  payments: SerializedInvoicePayment[]
): SerializedInvoicePayment[] {
  const seen = new Set<string>();
  return payments.filter((p) => {
    const ref = (p.referenceNumber || "").trim();
    if (!ref) return true;
    const key = `${p.paymentMode}|${ref}|${Math.round(p.amount * 100)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function InvoicesListView({
  invoices,
  allInvoicesStats,
  companyName,
  isSuperAdmin,
  canManageInvoices,
  termsTemplates,
}: {
  invoices: SerializedInvoiceRow[];
  allInvoicesStats: {
    taxCount: number;
    taxTotal: number;
    piCount: number;
    piTotal: number;
    totalCollected: number;
    totalPending: number;
  };
  companyName: string;
  isSuperAdmin: boolean;
  canManageInvoices: boolean;
  termsTemplates: TermsTemplateOption[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((inv) => {
      if (inv.invoiceNumber.toLowerCase().includes(q)) return true;
      if ((inv.originalProformaNumber || "").toLowerCase().includes(q)) return true;
      if (inv.customer.companyName.toLowerCase().includes(q)) return true;
      if ((inv.customer.gstin || "").toLowerCase().includes(q)) return true;
      if (
        inv.items.some(
          (it) =>
            it.description.toLowerCase().includes(q) ||
            it.hsnCode.toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      if (
        inv.payments.some((p) =>
          (p.referenceNumber || "").toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      return false;
    });
  }, [invoices, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Compact Financial Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="admin-card px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              GST Tax Invoices ({allInvoicesStats.taxCount})
            </span>
            <p className="text-lg font-extrabold text-slate-900 font-mono mt-0.5">
              {formatINR(allInvoicesStats.taxTotal)}
            </p>
          </div>
          <span className="rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-[10px] font-bold text-blue-700">
            GSTR-1 Active
          </span>
        </div>

        <div className="admin-card px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
              Total Collected
            </span>
            <p className="text-lg font-extrabold text-emerald-700 font-mono mt-0.5">
              {formatINR(allInvoicesStats.totalCollected)}
            </p>
          </div>
          <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
            Settled
          </span>
        </div>

        <div className="admin-card px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">
              Pending Balance ({allInvoicesStats.piCount} PI)
            </span>
            <p className="text-lg font-extrabold text-amber-700 font-mono mt-0.5">
              {formatINR(allInvoicesStats.totalPending)}
            </p>
          </div>
          <span className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-[10px] font-bold text-amber-800">
            PI: {formatINR(allInvoicesStats.piTotal)}
          </span>
        </div>
      </div>

      {/* Instant Search Bar */}
      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by invoice #, client name, GSTIN, item description, SAC code, or Razorpay payment ID..."
          className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 shadow-2xs"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Invoice Cards */}
      {filtered.length === 0 ? (
        <div className="admin-card py-14 px-6 text-center text-xs text-slate-500">
          {searchQuery ? (
            <>
              No invoices match <b>&ldquo;{searchQuery}&rdquo;</b>.
            </>
          ) : (
            <>
              No invoices match this filter yet. Click <b>New Proforma (PI)</b> or{" "}
              <b>New Tax Invoice</b> above to create one.
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((inv) => {
            const isProforma = inv.invoiceType === "PROFORMA_INVOICE";
            const isPaid = inv.paymentStatus === "PAID";
            const isExpanded = Boolean(expandedIds[inv.id]);
            const visibleItems = isExpanded ? inv.items : inv.items.slice(0, 3);
            const extraItems = inv.items.length - 3;
            const taxRateDisplay =
              inv.taxType === "INTRA_STATE"
                ? Math.round((inv.cgstRate + inv.sgstRate) * 100) / 100 || 18
                : Math.round(inv.igstRate * 100) / 100 || 18;
            const cleanPayments = dedupePayments(inv.payments);
            const latestPayment = cleanPayments[cleanPayments.length - 1];

            return (
              <div
                key={inv.id}
                className="admin-card p-4 sm:p-5 space-y-3.5 transition hover:border-slate-300"
              >
                {/* Top Row: Clickable Invoice #, Badges, IST Date (left) + Financial Summary (right) */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/portal/invoice/${inv.token}`}
                        target="_blank"
                        className="font-mono text-sm font-extrabold text-blue-600 hover:text-blue-800 hover:underline transition"
                        title={`Open ${inv.invoiceNumber} in Client Portal`}
                      >
                        {inv.invoiceNumber}
                      </Link>

                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase border ${
                          isProforma
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}
                      >
                        {isProforma ? "Proforma (PI)" : "Tax Invoice"}
                      </span>

                      {!isProforma && inv.originalProformaNumber && (
                        <span
                          className="rounded-md px-2 py-0.5 text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 border border-slate-200"
                          title={`Converted from ${inv.originalProformaNumber}`}
                        >
                          From {inv.originalProformaNumber.replace(/^GARVIX\//, "")}
                        </span>
                      )}

                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                          inv.taxType === "INTRA_STATE"
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200"
                        }`}
                      >
                        {inv.taxType === "INTRA_STATE"
                          ? `CGST+SGST ${taxRateDisplay}%`
                          : `IGST ${taxRateDisplay}%`}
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
                        &bull; {formatIstDate(inv.invoiceDate)}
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

                {/* Line Items & Description Preview Box (Expandable!) */}
                {visibleItems.length > 0 && (
                  <div className="rounded-xl border border-slate-200/80 bg-[#f8f9fb] px-3.5 py-2.5 space-y-1.5">
                    {visibleItems.map((it) => {
                      const cleanHsn = normalizeHsnSac(it.hsnCode, it.description);
                      return (
                        <div
                          key={it.id}
                          className="flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-1.5 min-w-0 text-slate-800 font-medium">
                            <CornerDownRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{it.description}</span>
                            <span className="rounded bg-white border border-slate-200 px-1.5 py-0.2 text-[10px] font-mono text-slate-500 shrink-0">
                              {cleanHsn}
                            </span>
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
                      );
                    })}
                    {extraItems > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(inv.id)}
                        className="pl-5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline transition"
                      >
                        {isExpanded ? (
                          <>
                            <span>Show fewer items</span>
                            <ChevronUp className="h-3 w-3" />
                          </>
                        ) : (
                          <>
                            <span>
                              +{extraItems} more {extraItems === 1 ? "item" : "items"}
                            </span>
                            <ChevronDown className="h-3 w-3" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}

                {/* Bottom Full Action Bar */}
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

                  {isPaid ? (
                    <span className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>Settled</span>
                      {latestPayment && (
                        <span className="font-mono text-[10.5px] text-emerald-700">
                          &bull; {latestPayment.paymentMode.replace(/_/g, " ")}
                          {latestPayment.referenceNumber
                            ? ` (${latestPayment.referenceNumber})`
                            : ""}
                          {" • "}
                          {formatIstDate(latestPayment.paymentDate)}
                        </span>
                      )}
                    </span>
                  ) : (
                    canManageInvoices && <RecordPaymentModal invoice={inv} />
                  )}

                  {canManageInvoices && inv.amountPaid <= 0 && (
                    <EditInvoiceModal
                      invoice={{
                        id: inv.id,
                        invoiceNumber: inv.invoiceNumber,
                        invoiceType: inv.invoiceType,
                        invoiceDate: inv.invoiceDate,
                        customerName: inv.customer.companyName,
                        customerStateCode: inv.customer.stateCode,
                        terms: inv.terms,
                        items: inv.items.map((it) => ({
                          productId: it.productId,
                          description: it.description,
                          hsnCode: normalizeHsnSac(it.hsnCode, it.description),
                          quantity: it.quantity,
                          unitPrice: it.unitPrice,
                          serialNumbersList: it.serialNumbersList,
                        })),
                      }}
                      termsTemplates={termsTemplates}
                    />
                  )}

                  <WhatsAppShareButton
                    phone={inv.customer.phone}
                    clientName={inv.customer.companyName}
                    documentType={isProforma ? "Proforma Invoice" : "Tax Invoice"}
                    documentNumber={inv.invoiceNumber}
                    amount={inv.totalAmount}
                    paymentStatus={inv.paymentStatus}
                    balanceDue={inv.balanceDue}
                    portalUrl={`https://garvix.in/portal/invoice/${inv.token}`}
                    companyName={companyName}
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
                        requireTypedConfirmation={
                          !isProforma ? inv.invoiceNumber : undefined
                        }
                        warningText={
                          !isProforma
                            ? `You are about to permanently delete official GST Tax Invoice ${inv.invoiceNumber} (${
                                isPaid ? "PAID" : inv.paymentStatus
                              } • ${formatINR(
                                inv.totalAmount
                              )}). Deleting a GST Tax Invoice removes payment receipts and breaks sequential GST invoice numbering for GSTR-1.`
                            : undefined
                        }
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
