import { prisma } from "@/lib/prisma";
import {
  computeRule88ASetOff,
  formatGstPortalDate,
  formatINR,
  formatMonthKeyLabel,
  getIstMonthKey,
  isServiceSacCode,
  normalizeHsnSac,
  parseGstPeriod,
} from "@/lib/gst";
import { getCompanySettings } from "@/lib/settings";
import { GstPeriodSelector, type PeriodOption } from "@/components/admin/GstPeriodSelector";
import { Download, FileSpreadsheet, Info, Layers } from "lucide-react";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ period?: string }>;
}

export default async function AdminGstReturnsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const company = await getCompanySettings();

  // Discover available months from Tax Invoices & Purchases so period picker is always relevant
  const [allTaxInvoiceDates, allPurchaseDates] = await Promise.all([
    prisma.invoice.findMany({
      where: { invoiceType: "TAX_INVOICE" },
      select: { invoiceDate: true },
      orderBy: { invoiceDate: "desc" },
    }),
    prisma.purchase.findMany({
      select: { billDate: true },
      orderBy: { billDate: "desc" },
    }),
  ]);

  const currentMonthKey = getIstMonthKey(new Date());
  const monthSet = new Set<string>([currentMonthKey]);
  for (const row of allTaxInvoiceDates) {
    monthSet.add(getIstMonthKey(row.invoiceDate));
  }
  for (const row of allPurchaseDates) {
    monthSet.add(getIstMonthKey(row.billDate));
  }
  const sortedMonths = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

  // Default to current month if it has activity, else latest month with Tax Invoices
  const latestTaxMonth = allTaxInvoiceDates[0]
    ? getIstMonthKey(allTaxInvoiceDates[0].invoiceDate)
    : currentMonthKey;
  const currentHasActivity =
    allTaxInvoiceDates.some((r) => getIstMonthKey(r.invoiceDate) === currentMonthKey) ||
    allPurchaseDates.some((r) => getIstMonthKey(r.billDate) === currentMonthKey);
  const defaultPeriodKey = currentHasActivity ? currentMonthKey : latestTaxMonth;

  const activePeriod = parseGstPeriod(sp.period || defaultPeriodKey);

  // Build FY quarters for the FY containing active/current month
  const nowIst = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const nowYear = nowIst.getUTCFullYear();
  const nowMonth = nowIst.getUTCMonth() + 1;
  const currentFyStart = nowMonth >= 4 ? nowYear : nowYear - 1;
  const fyShort = `${String(currentFyStart % 100).padStart(2, "0")}-${String((currentFyStart + 1) % 100).padStart(2, "0")}`;

  const periodOptions: PeriodOption[] = [
    ...sortedMonths.map((m) => ({
      key: m,
      label: formatMonthKeyLabel(m),
      group: "MONTH" as const,
    })),
    { key: `Q1-${currentFyStart}`, label: `Q1 FY ${fyShort} (Apr–Jun)`, group: "QUARTER" },
    { key: `Q2-${currentFyStart}`, label: `Q2 FY ${fyShort} (Jul–Sep)`, group: "QUARTER" },
    { key: `Q3-${currentFyStart}`, label: `Q3 FY ${fyShort} (Oct–Dec)`, group: "QUARTER" },
    { key: `Q4-${currentFyStart}`, label: `Q4 FY ${fyShort} (Jan–Mar)`, group: "QUARTER" },
    { key: "all", label: "All Periods (Cumulative)", group: "ALL" },
  ];

  const dateFilter =
    activePeriod.start && activePeriod.end
      ? { gte: activePeriod.start, lt: activePeriod.end }
      : undefined;

  // Fetch ONLY GST Tax Invoices for GSTR-1 / GSTR-3B + count excluded Proforma Invoices for clarity
  const [invoices, excludedProformaCount, purchases] = await Promise.all([
    prisma.invoice.findMany({
      where: {
        invoiceType: "TAX_INVOICE",
        ...(dateFilter ? { invoiceDate: dateFilter } : {}),
      },
      include: {
        customer: true,
        items: true,
      },
      orderBy: { invoiceDate: "asc" },
    }),
    prisma.invoice.count({
      where: {
        invoiceType: "PROFORMA_INVOICE",
        ...(dateFilter ? { invoiceDate: dateFilter } : {}),
      },
    }),
    prisma.purchase.findMany({
      where: dateFilter ? { billDate: dateFilter } : undefined,
      orderBy: { billDate: "asc" },
    }),
  ]);

  // Aggregate GST Output Tax (Strictly GST Tax Invoices)
  const totalSalesTaxable = invoices.reduce((s, i) => s + i.subtotal, 0);
  const totalOutputCGST = invoices.reduce((s, i) => s + i.cgstAmount, 0);
  const totalOutputSGST = invoices.reduce((s, i) => s + i.sgstAmount, 0);
  const totalOutputIGST = invoices.reduce((s, i) => s + i.igstAmount, 0);
  const totalOutputTax = totalOutputCGST + totalOutputSGST + totalOutputIGST;

  // Aggregate Eligible Input Tax Credit (ITC)
  const eligiblePurchases = purchases.filter((p) => p.itcEligible);
  const totalInputCGST = eligiblePurchases.reduce((s, p) => s + p.cgstAmount, 0);
  const totalInputSGST = eligiblePurchases.reduce((s, p) => s + p.sgstAmount, 0);
  const totalInputIGST = eligiblePurchases.reduce((s, p) => s + p.igstAmount, 0);
  const totalInputTax = totalInputCGST + totalInputSGST + totalInputIGST;

  // Compute Net Cash Tax Payable per Indian GST Rule 88A Cross-Set-Off
  const setOff = computeRule88ASetOff({
    outIGST: totalOutputIGST,
    outCGST: totalOutputCGST,
    outSGST: totalOutputSGST,
    inIGST: totalInputIGST,
    inCGST: totalInputCGST,
    inSGST: totalInputSGST,
  });

  const b2bInvoices = invoices.filter((i) => i.customer.isB2B && i.customer.gstin);
  const b2cInvoices = invoices.filter((i) => !i.customer.isB2B || !i.customer.gstin);

  // Build Table 12 HSN/SAC Summary Preview (with 9983 -> 998314 normalization)
  const hsnMap = new Map<
    string,
    {
      hsn: string;
      uqc: string;
      qty: number;
      taxable: number;
      cgst: number;
      sgst: number;
      igst: number;
      total: number;
    }
  >();
  for (const inv of invoices) {
    for (const item of inv.items) {
      const code = normalizeHsnSac(item.hsnCode, item.description);
      const cur = hsnMap.get(code) || {
        hsn: code,
        uqc: isServiceSacCode(code) ? "OTH-OTHERS" : "NOS-NUMBERS",
        qty: 0,
        taxable: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 0,
      };
      cur.qty += item.quantity;
      cur.taxable += item.quantity * item.unitPrice;
      cur.total += item.totalAmount;
      if (inv.igstAmount > 0) {
        cur.igst += item.taxAmount;
      } else {
        cur.cgst += item.taxAmount / 2;
        cur.sgst += item.taxAmount / 2;
      }
      hsnMap.set(code, cur);
    }
  }
  const hsnSummaryRows = Array.from(hsnMap.values());

  const exportQuery = encodeURIComponent(activePeriod.key);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div>
          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-md bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-mono text-blue-700 mb-2">
            <span>
              State: {company.state} ({company.stateCode}) &bull; GSTIN: {company.gstin}
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            One-Click GST Return Hub
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Government-ready GSTR-1 &amp; GSTR-3B Excel workbooks for{" "}
            <span className="font-semibold text-slate-700">{activePeriod.label}</span>{" "}
            (Tax Invoices only &bull; GST Rule 88A ITC cross-utilization).
          </p>
        </div>

        {/* Period Filter + 1-Click Export Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <GstPeriodSelector
            selectedKey={activePeriod.key}
            options={periodOptions}
          />
          <a
            href={`/api/admin/gst-export?type=gstr1&period=${exportQuery}`}
            download
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            <Download className="h-4 w-4" /> Download GSTR-1 Excel
          </a>
          <a
            href={`/api/admin/gst-export?type=gstr3b&period=${exportQuery}`}
            download
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 transition"
          >
            <FileSpreadsheet className="h-4 w-4" /> Download GSTR-3B Summary
          </a>
        </div>
      </div>

      {/* Excluded Proforma Info Banner */}
      {excludedProformaCount > 0 && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900">
          <Info className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            <strong>
              {excludedProformaCount} Proforma Invoice{excludedProformaCount > 1 ? "s" : ""} (PI)
            </strong>{" "}
            in {activePeriod.label} {excludedProformaCount > 1 ? "are" : "is"} automatically excluded from GSTR-1 &amp; GSTR-3B (only finalized GST Tax Invoices carry statutory GST liability).
          </span>
        </div>
      )}

      {/* Tax Liability & ITC Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Output Tax (Sales) */}
        <div className="admin-card p-5">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            1. Total Output GST (Tax Invoices)
          </span>
          <p className="mt-2 text-2xl font-black text-blue-600 font-mono">
            {formatINR(totalOutputTax)}
          </p>
          <div className="mt-2 space-y-0.5 text-[11px] text-slate-600 font-mono">
            <div className="flex justify-between">
              <span>Taxable Sales:</span> <span>{formatINR(totalSalesTaxable)}</span>
            </div>
            <div className="flex justify-between">
              <span>CGST (9%):</span> <span>{formatINR(totalOutputCGST)}</span>
            </div>
            <div className="flex justify-between">
              <span>SGST (9%):</span> <span>{formatINR(totalOutputSGST)}</span>
            </div>
            <div className="flex justify-between">
              <span>IGST (18%):</span> <span>{formatINR(totalOutputIGST)}</span>
            </div>
          </div>
        </div>

        {/* Input Tax Credit (Purchases) */}
        <div className="admin-card p-5">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            2. Eligible Input Tax Credit (ITC)
          </span>
          <p className="mt-2 text-2xl font-black text-emerald-700 font-mono">
            {formatINR(totalInputTax)}
          </p>
          <div className="mt-2 space-y-0.5 text-[11px] text-slate-600 font-mono">
            <div className="flex justify-between">
              <span>Eligible Bills:</span> <span>{eligiblePurchases.length}</span>
            </div>
            <div className="flex justify-between">
              <span>ITC CGST:</span> <span>{formatINR(totalInputCGST)}</span>
            </div>
            <div className="flex justify-between">
              <span>ITC SGST:</span> <span>{formatINR(totalInputSGST)}</span>
            </div>
            <div className="flex justify-between">
              <span>ITC IGST:</span> <span>{formatINR(totalInputIGST)}</span>
            </div>
          </div>
        </div>

        {/* Net Cash Payable (Rule 88A) */}
        <div className="admin-card p-5">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            3. Net Cash Tax Payable (Rule 88A)
          </span>
          <p className="mt-2 text-2xl font-black text-slate-900 font-mono">
            {formatINR(setOff.totalNetCashPayable)}
          </p>
          <div className="mt-2 space-y-0.5 text-[11px] text-slate-600 font-mono">
            <div className="flex justify-between">
              <span>Cash IGST:</span> <span>{formatINR(setOff.netCashIGST)}</span>
            </div>
            <div className="flex justify-between">
              <span>Cash CGST / SGST:</span>{" "}
              <span>
                {formatINR(setOff.netCashCGST)} / {formatINR(setOff.netCashSGST)}
              </span>
            </div>
            {setOff.totalCarryForwardITC > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold pt-0.5">
                <span>ITC Carry-Forward:</span>{" "}
                <span>{formatINR(setOff.totalCarryForwardITC)}</span>
              </div>
            )}
          </div>
          <p className="mt-2 text-[10.5px] text-slate-500 leading-relaxed">
            Net cash liability after GST Rule 88A cross-set-off of eligible vendor purchases ITC.
          </p>
        </div>
      </div>

      {/* GSTR-1 Table 4A Preview: B2B Supplies */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            GSTR-1 Sheet Preview: B2B Supplies ({b2bInvoices.length} Tax{" "}
            {b2bInvoices.length === 1 ? "Invoice" : "Invoices"} with GSTIN)
          </h3>
          {b2cInvoices.length > 0 && (
            <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
              + {b2cInvoices.length} B2C Tax {b2cInvoices.length === 1 ? "Invoice" : "Invoices"} included in B2CS sheet
            </span>
          )}
        </div>

        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            {b2bInvoices.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No B2B GST Tax Invoices found for <strong>{activePeriod.label}</strong>.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase">
                  <tr>
                    <th className="py-3 px-4">Recipient GSTIN</th>
                    <th className="py-3 px-4">Receiver Name</th>
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-center">Place of Supply</th>
                    <th className="py-3 px-4 text-right">Taxable (₹)</th>
                    <th className="py-3 px-4 text-right">CGST</th>
                    <th className="py-3 px-4 text-right">SGST</th>
                    <th className="py-3 px-4 text-right">IGST</th>
                    <th className="py-3 px-4 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {b2bInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-4 font-bold text-blue-600">
                        {inv.customer.gstin}
                      </td>
                      <td className="py-3.5 px-4 font-sans font-medium text-slate-900">
                        {inv.customer.companyName}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-semibold">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {formatGstPortalDate(inv.invoiceDate)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] text-slate-700 font-sans font-medium">
                          {inv.customer.stateCode}-{inv.customer.state}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600">
                        {formatINR(inv.subtotal)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600">
                        {formatINR(inv.cgstAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600">
                        {formatINR(inv.sgstAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600">
                        {formatINR(inv.igstAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                        {formatINR(inv.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* GSTR-1 Table 12 Preview: HSN / SAC Summary */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            GSTR-1 Table 12 Preview: HSN / SAC Summary ({hsnSummaryRows.length}{" "}
            {hsnSummaryRows.length === 1 ? "Code" : "Codes"})
          </h3>
        </div>

        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            {hsnSummaryRows.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No HSN/SAC line items for <strong>{activePeriod.label}</strong>.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase">
                  <tr>
                    <th className="py-3 px-4">HSN / SAC</th>
                    <th className="py-3 px-4">UQC</th>
                    <th className="py-3 px-4 text-right">Total Qty</th>
                    <th className="py-3 px-4 text-right">Taxable Value (₹)</th>
                    <th className="py-3 px-4 text-right">CGST</th>
                    <th className="py-3 px-4 text-right">SGST</th>
                    <th className="py-3 px-4 text-right">IGST</th>
                    <th className="py-3 px-4 text-right">Total Value (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {hsnSummaryRows.map((row) => (
                    <tr key={row.hsn} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-bold text-blue-700">{row.hsn}</td>
                      <td className="py-3 px-4 text-slate-600">{row.uqc}</td>
                      <td className="py-3 px-4 text-right text-slate-700">{row.qty}</td>
                      <td className="py-3 px-4 text-right text-slate-700">
                        {formatINR(row.taxable)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600">
                        {formatINR(row.cgst)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600">
                        {formatINR(row.sgst)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600">
                        {formatINR(row.igst)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">
                        {formatINR(row.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
