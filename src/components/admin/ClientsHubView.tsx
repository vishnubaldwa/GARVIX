"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  Mail,
  MapPin,
  Phone,
  Plus,
  Receipt,
  Search,
  User,
  Wallet,
} from "lucide-react";
import { formatINR, normalizeHsnSac } from "@/lib/gst";
import { CopyPortalLinkButton } from "@/components/admin/CopyPortalLinkButton";
import { RecordPaymentModal } from "@/components/admin/RecordPaymentModal";
import { WhatsAppShareButton } from "@/components/admin/WhatsAppShareButton";
import { SuperAdminDeleteButton } from "@/components/admin/SuperAdminDeleteButton";
import { ConvertProformaButton } from "@/components/admin/ConvertProformaButton";
import { ToggleCardPaymentButton } from "@/components/admin/ToggleCardPaymentButton";
import { ConvertQuotationButton } from "@/components/admin/ConvertQuotationButton";
import { QuotationReviseModal } from "@/components/admin/QuotationReviseModal";
import {
  EditInvoiceModal,
  type TermsTemplateOption,
} from "@/components/admin/EditInvoiceModal";

export interface ClientLineItemDto {
  id: string;
  productId: string | null;
  description: string;
  hsnCode: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
}

export interface ClientQuotationDto {
  id: string;
  quoteNumber: string;
  token: string;
  taxType: string;
  subtotal: number;
  totalAmount: number;
  status: string;
  notes: string | null;
  createdAt: string;
  items: ClientLineItemDto[];
}

export interface ClientPaymentDto {
  id: string;
  paymentDate: string;
  amount: number;
  paymentMode: string;
  referenceNumber: string | null;
}

export interface ClientInvoiceDto {
  id: string;
  invoiceNumber: string;
  originalProformaNumber?: string | null;
  token: string;
  invoiceType: string;
  invoiceDate: string;
  taxType: string;
  subtotal: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  paymentStatus: string;
  allowCardPayment: boolean;
  terms?: string | null;
  items: ClientLineItemDto[];
  payments?: ClientPaymentDto[];
}

export interface ClientHubRecord {
  id: string;
  companyName: string;
  contactPerson: string | null;
  phone: string;
  email: string | null;
  gstin: string | null;
  state: string;
  stateCode: string;
  billingAddress: string | null;
  isB2B: boolean;
  quotations: ClientQuotationDto[];
  invoices: ClientInvoiceDto[];
}

type ClientTabKey = "QUOTATIONS" | "PI" | "TAX" | "PENDING";

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function dedupeClientPayments(payments: ClientPaymentDto[]): ClientPaymentDto[] {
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

export function ClientsHubView({
  clients,
  companyName,
  isSuperAdmin,
  canManageInvoices,
  initialOpenClientId,
  initialOpenTab,
  termsTemplates = [],
}: {
  clients: ClientHubRecord[];
  companyName: string;
  isSuperAdmin: boolean;
  canManageInvoices: boolean;
  initialOpenClientId?: string;
  initialOpenTab?: ClientTabKey;
  termsTemplates?: TermsTemplateOption[];
}) {
  const [search, setSearch] = useState("");
  const [expandedInvoiceIds, setExpandedInvoiceIds] = useState<Record<string, boolean>>({});
  const [openTabs, setOpenTabs] = useState<Record<string, ClientTabKey | null>>(
    () =>
      initialOpenClientId && initialOpenTab
        ? { [initialOpenClientId]: initialOpenTab }
        : {}
  );

  const toggleTab = (clientId: string, tab: ClientTabKey) => {
    setOpenTabs((prev) => ({
      ...prev,
      [clientId]: prev[clientId] === tab ? null : tab,
    }));
  };

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => {
      const hay = [
        c.companyName,
        c.contactPerson || "",
        c.phone,
        c.email || "",
        c.gstin || "",
        c.state,
        c.billingAddress || "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [clients, search]);

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client by company, contact, phone, GSTIN or state..."
            className="w-full rounded-xl border border-black/[0.08] bg-white pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 shadow-xs"
          />
        </div>
        <span className="text-xs font-medium text-slate-500">
          Showing <b className="text-slate-900">{filteredClients.length}</b> of{" "}
          {clients.length} {clients.length === 1 ? "client" : "clients"} — click any KPI card below to open details
        </span>
      </div>

      {filteredClients.length === 0 ? (
        <div className="admin-card py-14 px-6 text-center text-xs text-slate-500">
          {clients.length === 0
            ? "No clients added yet. Click 'Add New Client' above to get started."
            : "No clients match your search."}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredClients.map((client) => {
            const proformas = client.invoices.filter(
              (inv) => inv.invoiceType === "PROFORMA_INVOICE"
            );
            const taxInvoices = client.invoices.filter(
              (inv) => inv.invoiceType !== "PROFORMA_INVOICE"
            );
            const unpaidBills = client.invoices.filter(
              (inv) => inv.paymentStatus !== "PAID" && inv.balanceDue > 0
            );

            const totalQuotesValue = client.quotations.reduce(
              (s, q) => s + q.totalAmount,
              0
            );
            const piTotalValue = proformas.reduce((s, i) => s + i.totalAmount, 0);
            const piPendingValue = proformas.reduce((s, i) => s + i.balanceDue, 0);
            const taxTotalValue = taxInvoices.reduce((s, i) => s + i.totalAmount, 0);
            const taxPendingValue = taxInvoices.reduce((s, i) => s + i.balanceDue, 0);

            const totalBilled = client.invoices.reduce(
              (s, i) => s + i.totalAmount,
              0
            );
            const totalPaid = client.invoices.reduce(
              (s, i) => s + i.amountPaid,
              0
            );
            const totalPending = client.invoices.reduce(
              (s, i) => s + i.balanceDue,
              0
            );

            const activeTab = openTabs[client.id] || null;
            const isB2B = client.isB2B || Boolean(client.gstin);

            return (
              <div
                key={client.id}
                className="admin-card p-5 sm:p-6 space-y-5 border border-black/[0.07]"
              >
                {/* Top Client Header + Quick Create Buttons */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 border border-blue-200/80 text-blue-700 shrink-0">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                        {client.companyName}
                      </h2>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase border ${
                          isB2B
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {isB2B ? "B2B" : "B2C"}
                      </span>
                      {client.gstin && (
                        <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10.5px] font-mono font-semibold text-slate-700">
                          GSTIN: {client.gstin}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pl-0.5">
                      {client.contactPerson && (
                        <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          {client.contactPerson}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {client.phone}
                      </span>
                      {client.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {client.email}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {client.state} ({client.stateCode})
                        {client.billingAddress ? ` — ${client.billingAddress}` : ""}
                      </span>
                    </div>
                  </div>

                  {/* Quick Create Bar (Auto-selects this Client!) */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/admin/quotations/create?clientId=${client.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-2 text-xs font-bold text-blue-800 transition"
                    >
                      <Plus className="h-3.5 w-3.5" /> Quotation
                    </Link>

                    <Link
                      href={`/admin/invoices/create?type=PROFORMA_INVOICE&clientId=${client.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900 transition"
                    >
                      <Plus className="h-3.5 w-3.5" /> Proforma (PI)
                    </Link>

                    <Link
                      href={`/admin/invoices/create?type=TAX_INVOICE&clientId=${client.id}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] px-3 py-2 text-xs font-bold text-white shadow-xs transition"
                    >
                      <Plus className="h-3.5 w-3.5" /> Tax Invoice
                    </Link>

                    {isSuperAdmin && (
                      <SuperAdminDeleteButton
                        entity="client"
                        id={client.id}
                        label={`client "${client.companyName}"`}
                      />
                    )}
                  </div>
                </div>

                {/* 4 Clickable KPI Cards (Click Any Card → Opens Details Below) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* KPI 1: Quotations */}
                  <button
                    type="button"
                    onClick={() => toggleTab(client.id, "QUOTATIONS")}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                      activeTab === "QUOTATIONS"
                        ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20 shadow-sm"
                        : "border-slate-200/90 bg-[#fbfbfd] hover:border-blue-300 hover:bg-blue-50/30"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        Quotations
                      </span>
                      {activeTab === "QUOTATIONS" ? (
                        <ChevronUp className="h-4 w-4 text-blue-600" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-black font-mono text-slate-900">
                        {client.quotations.length}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-600">
                        {formatINR(totalQuotesValue)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Click to view &amp; manage quotes
                    </p>
                  </button>

                  {/* KPI 2: Proforma Invoices (PI) */}
                  <button
                    type="button"
                    onClick={() => toggleTab(client.id, "PI")}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                      activeTab === "PI"
                        ? "border-amber-500 bg-amber-50/80 ring-2 ring-amber-500/20 shadow-sm"
                        : "border-slate-200/90 bg-[#fbfbfd] hover:border-amber-300 hover:bg-amber-50/30"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                        <FileCheck2 className="h-3.5 w-3.5" />
                        Proforma (PI)
                      </span>
                      {activeTab === "PI" ? (
                        <ChevronUp className="h-4 w-4 text-amber-700" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-black font-mono text-slate-900">
                        {proformas.length}
                      </span>
                      <span className="text-xs font-mono font-bold text-amber-800">
                        {formatINR(piTotalValue)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {piPendingValue > 0
                        ? `Pending: ${formatINR(piPendingValue)}`
                        : proformas.length > 0
                        ? "All PIs settled"
                        : "Click to create / manage PI"}
                    </p>
                  </button>

                  {/* KPI 3: Tax Invoices */}
                  <button
                    type="button"
                    onClick={() => toggleTab(client.id, "TAX")}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                      activeTab === "TAX"
                        ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20 shadow-sm"
                        : "border-slate-200/90 bg-[#fbfbfd] hover:border-emerald-300 hover:bg-emerald-50/30"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        <Receipt className="h-3.5 w-3.5" />
                        Tax Invoices
                      </span>
                      {activeTab === "TAX" ? (
                        <ChevronUp className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-black font-mono text-slate-900">
                        {taxInvoices.length}
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-700">
                        {formatINR(taxTotalValue)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {taxPendingValue > 0
                        ? `Due: ${formatINR(taxPendingValue)}`
                        : taxInvoices.length > 0
                        ? "All Tax bills settled"
                        : "Click to create / manage Tax"}
                    </p>
                  </button>

                  {/* KPI 4: Pending Balance */}
                  <button
                    type="button"
                    onClick={() => toggleTab(client.id, "PENDING")}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                      activeTab === "PENDING"
                        ? totalPending > 0
                          ? "border-rose-500 bg-rose-50/80 ring-2 ring-rose-500/20 shadow-sm"
                          : "border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/20 shadow-sm"
                        : totalPending > 0
                        ? "border-rose-200/80 bg-rose-50/30 hover:border-rose-400 hover:bg-rose-50/60"
                        : "border-emerald-200/80 bg-emerald-50/30 hover:border-emerald-400"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                          totalPending > 0 ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        Pending Balance
                      </span>
                      {activeTab === "PENDING" ? (
                        <ChevronUp
                          className={`h-4 w-4 ${
                            totalPending > 0 ? "text-rose-600" : "text-emerald-600"
                          }`}
                        />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </div>
                    <div className="mt-2">
                      <span
                        className={`text-xl font-black font-mono ${
                          totalPending > 0 ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        {totalPending > 0 ? formatINR(totalPending) : "Settled ✓"}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 font-mono">
                      Paid: {formatINR(totalPaid)} &bull; {unpaidBills.length} unpaid
                    </p>
                  </button>
                </div>

                {/* Expanded Inline Detail Panel (Opens When Any KPI Card Is Clicked) */}
                {activeTab && (
                  <div className="rounded-2xl border border-slate-200 bg-[#f8f9fb] p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {activeTab === "QUOTATIONS" &&
                            `Quotations (${client.quotations.length}) — ${client.companyName}`}
                          {activeTab === "PI" &&
                            `Proforma Invoices / PI (${proformas.length}) — ${client.companyName}`}
                          {activeTab === "TAX" &&
                            `GST Tax Invoices (${taxInvoices.length}) — ${client.companyName}`}
                          {activeTab === "PENDING" &&
                            `Pending Balance & Unpaid Bills (${unpaidBills.length}) — ${client.companyName}`}
                        </h3>
                        {activeTab === "PENDING" && (
                          <p className="text-[11px] text-slate-600 mt-0.5 font-mono">
                            Total (Tax + PI): <b>{formatINR(totalBilled)}</b> &bull; Paid:{" "}
                            <b className="text-emerald-700">{formatINR(totalPaid)}</b>{" "}
                            &bull; PI Pending:{" "}
                            <b className="text-amber-800">{formatINR(piPendingValue)}</b>{" "}
                            &bull; Tax Due:{" "}
                            <b className="text-rose-700">{formatINR(taxPendingValue)}</b>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {activeTab === "QUOTATIONS" && (
                          <Link
                            href={`/admin/quotations/create?clientId=${client.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-[11px] font-bold text-white transition"
                          >
                            <Plus className="h-3.5 w-3.5" /> New Quotation
                          </Link>
                        )}
                        {activeTab === "PI" && (
                          <Link
                            href={`/admin/invoices/create?type=PROFORMA_INVOICE&clientId=${client.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1.5 text-[11px] font-bold text-white transition"
                          >
                            <Plus className="h-3.5 w-3.5" /> New Proforma (PI)
                          </Link>
                        )}
                        {activeTab === "TAX" && (
                          <Link
                            href={`/admin/invoices/create?type=TAX_INVOICE&clientId=${client.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white transition"
                          >
                            <Plus className="h-3.5 w-3.5" /> New Tax Invoice
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleTab(client.id, activeTab)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition"
                        >
                          Close ▲
                        </button>
                      </div>
                    </div>

                    {/* QUOTATIONS LIST */}
                    {activeTab === "QUOTATIONS" &&
                      (client.quotations.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-8 px-4 text-center space-y-2">
                          <p className="text-xs font-semibold text-slate-600">
                            No quotations created for {client.companyName} yet.
                          </p>
                          <Link
                            href={`/admin/quotations/create?clientId=${client.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-bold text-white transition"
                          >
                            <Plus className="h-3.5 w-3.5" /> Create First Quotation
                          </Link>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {client.quotations.map((quote) => {
                            let revNum = 1;
                            try {
                              if (quote.notes?.startsWith("{")) {
                                const parsed = JSON.parse(quote.notes);
                                if (parsed.rev && parsed.rev > 1) revNum = parsed.rev;
                              }
                            } catch {}
                            const visibleItems = quote.items.slice(0, 3);
                            const extraItems =
                              quote.items.length - visibleItems.length;

                            return (
                              <div
                                key={quote.id}
                                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-sm font-extrabold text-blue-600">
                                      {quote.quoteNumber}
                                    </span>
                                    {revNum > 1 && (
                                      <span className="rounded bg-amber-100 border border-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                        Rev {revNum}
                                      </span>
                                    )}
                                    <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                                      {quote.status}
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                      &bull; {formatShortDate(quote.createdAt)}
                                    </span>
                                  </div>
                                  <div className="font-mono text-sm font-extrabold text-slate-900">
                                    {formatINR(quote.totalAmount)}{" "}
                                    <span className="text-[11px] font-normal text-slate-500">
                                      (Taxable {formatINR(quote.subtotal)})
                                    </span>
                                  </div>
                                </div>

                                {visibleItems.length > 0 && (
                                  <div className="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2 space-y-1">
                                    {visibleItems.map((it) => (
                                      <div
                                        key={it.id}
                                        className="flex items-center justify-between gap-2 text-xs"
                                      >
                                        <span className="inline-flex items-center gap-1.5 text-slate-800 font-medium min-w-0">
                                          <CornerDownRight className="h-3 w-3 text-slate-400 shrink-0" />
                                          <span className="truncate">
                                            {it.description}
                                            {it.quantity !== 1 ? ` (×${it.quantity})` : ""}
                                          </span>
                                        </span>
                                        <span className="font-mono font-semibold text-slate-700 shrink-0">
                                          {formatINR(it.totalAmount)}
                                        </span>
                                      </div>
                                    ))}
                                    {extraItems > 0 && (
                                      <p className="pl-4 text-[11px] font-semibold text-blue-600">
                                        +{extraItems} more items
                                      </p>
                                    )}
                                  </div>
                                )}

                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                                  {quote.status !== "CONVERTED" && (
                                    <ConvertQuotationButton quotationId={quote.id} />
                                  )}
                                  <QuotationReviseModal
                                    quote={{
                                      id: quote.id,
                                      quoteNumber: quote.quoteNumber,
                                      totalAmount: quote.totalAmount,
                                      subtotal: quote.subtotal,
                                      notes: quote.notes,
                                      customer: {
                                        companyName: client.companyName,
                                        phone: client.phone,
                                      },
                                      items: quote.items,
                                    }}
                                  />
                                  <WhatsAppShareButton
                                    phone={client.phone}
                                    clientName={client.companyName}
                                    documentType="Quotation"
                                    documentNumber={quote.quoteNumber}
                                    amount={quote.totalAmount}
                                    portalUrl={`https://garvix.in/portal/quotation/${quote.token}`}
                                    companyName={companyName}
                                  />
                                  <CopyPortalLinkButton
                                    token={quote.token}
                                    type="quotation"
                                  />
                                  <Link
                                    href={`/portal/quotation/${quote.token}`}
                                    target="_blank"
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition"
                                  >
                                    <ExternalLink className="h-3 w-3" /> Open Portal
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
                      ))}

                    {/* INVOICES LIST (PI / TAX / PENDING) */}
                    {activeTab !== "QUOTATIONS" && (() => {
                      const list =
                        activeTab === "PI"
                          ? proformas
                          : activeTab === "TAX"
                          ? taxInvoices
                          : unpaidBills;

                      if (list.length === 0) {
                        return (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-8 px-4 text-center space-y-2">
                            <p className="text-xs font-semibold text-slate-600">
                              {activeTab === "PENDING"
                                ? `All bills for ${client.companyName} are settled — ₹0 pending!`
                                : activeTab === "PI"
                                ? `No Proforma Invoices (PI) created for ${client.companyName} yet.`
                                : `No GST Tax Invoices issued for ${client.companyName} yet.`}
                            </p>
                            {activeTab !== "PENDING" && (
                              <Link
                                href={`/admin/invoices/create?type=${
                                  activeTab === "PI"
                                    ? "PROFORMA_INVOICE"
                                    : "TAX_INVOICE"
                                }&clientId=${client.id}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0071e3] hover:bg-[#0077ed] px-3.5 py-1.5 text-xs font-bold text-white transition"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                {activeTab === "PI"
                                  ? "Create Proforma (PI)"
                                  : "Create Tax Invoice"}
                              </Link>
                            )}
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-3">
                          {list.map((inv) => {
                            const isProforma =
                              inv.invoiceType === "PROFORMA_INVOICE";
                            const isPaid = inv.paymentStatus === "PAID";
                            const isExpanded = Boolean(expandedInvoiceIds[inv.id]);
                            const visibleItems = isExpanded
                              ? inv.items
                              : inv.items.slice(0, 3);
                            const extraItems = inv.items.length - 3;
                            const cleanPayments = dedupeClientPayments(
                              inv.payments || []
                            );
                            const latestPayment =
                              cleanPayments[cleanPayments.length - 1];

                            return (
                              <div
                                key={inv.id}
                                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs"
                              >
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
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
                                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase border ${
                                        isProforma
                                          ? "bg-amber-50 text-amber-800 border-amber-200"
                                          : "bg-blue-50 text-blue-700 border-blue-200"
                                      }`}
                                    >
                                      {isProforma ? "Proforma (PI)" : "Tax Invoice"}
                                    </span>
                                    {!isProforma && inv.originalProformaNumber && (
                                      <span
                                        className="rounded px-2 py-0.5 text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 border border-slate-200"
                                        title={`Converted from ${inv.originalProformaNumber}`}
                                      >
                                        From{" "}
                                        {inv.originalProformaNumber.replace(
                                          /^GARVIX\//,
                                          ""
                                        )}
                                      </span>
                                    )}
                                    <span
                                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase border ${
                                        isPaid
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                          : inv.paymentStatus === "PARTIAL"
                                          ? "bg-amber-50 text-amber-700 border-amber-200"
                                          : "bg-rose-50 text-rose-700 border-rose-200"
                                      }`}
                                    >
                                      {inv.paymentStatus}
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                      &bull; {formatShortDate(inv.invoiceDate)}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                                    <span className="text-slate-600">
                                      Total:{" "}
                                      <b className="text-slate-900">
                                        {formatINR(inv.totalAmount)}
                                      </b>
                                    </span>
                                    <span className="text-emerald-700">
                                      Paid: <b>{formatINR(inv.amountPaid)}</b>
                                    </span>
                                    <span
                                      className={
                                        inv.balanceDue > 0
                                          ? "text-rose-700 font-extrabold"
                                          : "text-emerald-700 font-bold"
                                      }
                                    >
                                      Due: {formatINR(inv.balanceDue)}
                                    </span>
                                  </div>
                                </div>

                                {visibleItems.length > 0 && (
                                  <div className="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2 space-y-1">
                                    {visibleItems.map((it) => (
                                      <div
                                        key={it.id}
                                        className="flex items-center justify-between gap-2 text-xs"
                                      >
                                        <span className="inline-flex items-center gap-1.5 text-slate-800 font-medium min-w-0">
                                          <CornerDownRight className="h-3 w-3 text-slate-400 shrink-0" />
                                          <span className="truncate">
                                            {it.description}
                                            {it.quantity !== 1 ? ` (×${it.quantity})` : ""}
                                          </span>
                                          <span className="rounded bg-white border border-slate-200 px-1.5 text-[10px] font-mono text-slate-500 shrink-0">
                                            {normalizeHsnSac(it.hsnCode, it.description)}
                                          </span>
                                        </span>
                                        <span className="font-mono font-semibold text-slate-700 shrink-0">
                                          {formatINR(it.totalAmount)}
                                        </span>
                                      </div>
                                    ))}
                                    {extraItems > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedInvoiceIds((prev) => ({
                                            ...prev,
                                            [inv.id]: !prev[inv.id],
                                          }))
                                        }
                                        className="pl-4 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline transition"
                                      >
                                        {isExpanded ? (
                                          <>
                                            <span>Show fewer items</span>
                                            <ChevronUp className="h-3 w-3" />
                                          </>
                                        ) : (
                                          <>
                                            <span>+{extraItems} more items</span>
                                            <ChevronDown className="h-3 w-3" />
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                )}

                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                                  {isProforma && canManageInvoices && (
                                    <ConvertProformaButton
                                      invoiceId={inv.id}
                                      invoiceNumber={inv.invoiceNumber}
                                      customerName={client.companyName}
                                      totalAmountFormatted={formatINR(
                                        inv.totalAmount
                                      )}
                                      amountPaidFormatted={formatINR(
                                        inv.amountPaid
                                      )}
                                    />
                                  )}

                                  {isPaid ? (
                                    <span className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                      <span>Settled</span>
                                      {latestPayment && (
                                        <span className="font-mono text-[10.5px] text-emerald-700">
                                          &bull;{" "}
                                          {latestPayment.paymentMode.replace(/_/g, " ")}
                                          {latestPayment.referenceNumber
                                            ? ` (${latestPayment.referenceNumber})`
                                            : ""}
                                          {" • "}
                                          {formatShortDate(latestPayment.paymentDate)}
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
                                        customerName: client.companyName,
                                        customerStateCode: client.stateCode,
                                        terms: inv.terms || null,
                                        items: inv.items.map((it) => ({
                                          productId: it.productId,
                                          description: it.description,
                                          hsnCode: normalizeHsnSac(
                                            it.hsnCode,
                                            it.description
                                          ),
                                          quantity: it.quantity,
                                          unitPrice: it.unitPrice,
                                        })),
                                      }}
                                      termsTemplates={termsTemplates}
                                    />
                                  )}

                                  <WhatsAppShareButton
                                    phone={client.phone}
                                    clientName={client.companyName}
                                    documentType={
                                      activeTab === "PENDING"
                                        ? "Payment Reminder"
                                        : isProforma
                                        ? "Proforma Invoice"
                                        : "Tax Invoice"
                                    }
                                    documentNumber={inv.invoiceNumber}
                                    amount={
                                      activeTab === "PENDING"
                                        ? inv.balanceDue
                                        : inv.totalAmount
                                    }
                                    paymentStatus={inv.paymentStatus}
                                    balanceDue={inv.balanceDue}
                                    portalUrl={`https://garvix.in/portal/invoice/${inv.token}`}
                                    customLabel={
                                      activeTab === "PENDING"
                                        ? "Remind on WhatsApp"
                                        : "WhatsApp"
                                    }
                                    companyName={companyName}
                                  />

                                  {canManageInvoices && !isPaid && (
                                    <ToggleCardPaymentButton
                                      invoiceId={inv.id}
                                      initialEnabled={inv.allowCardPayment}
                                      showLabel
                                    />
                                  )}

                                  <CopyPortalLinkButton
                                    token={inv.token}
                                    type="invoice"
                                  />

                                  <Link
                                    href={`/portal/invoice/${inv.token}`}
                                    target="_blank"
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition"
                                  >
                                    <ExternalLink className="h-3 w-3" /> Open Portal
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
                      );
                    })()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
