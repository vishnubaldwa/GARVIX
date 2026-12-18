import * as XLSX from "xlsx";
import {
  computeRule88ASetOff,
  formatGstPortalDate,
  isServiceSacCode,
  normalizeHsnSac,
} from "@/lib/gst";

export interface InvoiceRecord {
  invoiceNumber: string;
  invoiceDate: Date;
  totalAmount: number;
  subtotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  customer: {
    companyName: string;
    gstin?: string | null;
    state: string;
    stateCode: string;
    isB2B: boolean;
  };
  items: {
    hsnCode: string;
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
    taxAmount: number;
    totalAmount: number;
  }[];
}

export interface PurchaseRecord {
  billNumber: string;
  vendorName: string;
  vendorGstin?: string | null;
  billDate: Date;
  subtotal: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
  itcEligible: boolean;
}

export function generateGstr1Workbook(
  invoices: InvoiceRecord[],
  periodLabel: string
): Buffer {
  const wb = XLSX.utils.book_new();

  // 1. B2B Sheet (GST Portal Offline Tool compliant format)
  const b2bRows = invoices
    .filter((inv) => inv.customer.isB2B && inv.customer.gstin)
    .map((inv) => ({
      "GSTIN/UIN of Recipient": inv.customer.gstin,
      "Receiver Name": inv.customer.companyName,
      "Invoice Number": inv.invoiceNumber,
      "Invoice date": formatGstPortalDate(inv.invoiceDate),
      "Invoice Value": Math.round(inv.totalAmount * 100) / 100,
      "Place Of Supply": `${inv.customer.stateCode}-${inv.customer.state}`,
      "Reverse Charge": "N",
      "Applicable % of Tax Rate": "",
      "Invoice Type": "Regular",
      "E-Commerce GSTIN": "",
      "Rate (%)": 18,
      "Taxable Value": Math.round(inv.subtotal * 100) / 100,
      "Central Tax (CGST)": Math.round(inv.cgstAmount * 100) / 100,
      "State Tax (SGST)": Math.round(inv.sgstAmount * 100) / 100,
      "Integrated Tax (IGST)": Math.round(inv.igstAmount * 100) / 100,
      "Cess Amount": 0,
    }));

  const wsB2B = XLSX.utils.json_to_sheet(
    b2bRows.length > 0 ? b2bRows : [{ Note: `No B2B Tax Invoices for ${periodLabel}` }]
  );
  XLSX.utils.book_append_sheet(wb, wsB2B, "b2b");

  // 2. B2CS Sheet (Grouped by Place Of Supply + Rate per GSTR-1 rules)
  const b2csMap = new Map<
    string,
    { pos: string; rate: number; taxable: number; cgst: number; sgst: number; igst: number }
  >();
  for (const inv of invoices.filter((i) => !i.customer.isB2B || !i.customer.gstin)) {
    const pos = `${inv.customer.stateCode}-${inv.customer.state}`;
    const rate = 18;
    const key = `${pos}|${rate}`;
    const cur = b2csMap.get(key) || { pos, rate, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
    cur.taxable += inv.subtotal;
    cur.cgst += inv.cgstAmount;
    cur.sgst += inv.sgstAmount;
    cur.igst += inv.igstAmount;
    b2csMap.set(key, cur);
  }
  const b2csRows = Array.from(b2csMap.values()).map((r) => ({
    Type: "OE",
    "Place Of Supply": r.pos,
    "Applicable % of Tax Rate": "",
    "Rate (%)": r.rate,
    "Taxable Value": Math.round(r.taxable * 100) / 100,
    "Central Tax": Math.round(r.cgst * 100) / 100,
    "State Tax": Math.round(r.sgst * 100) / 100,
    "Integrated Tax": Math.round(r.igst * 100) / 100,
    "Cess Amount": 0,
    "E-Commerce GSTIN": "",
  }));

  const wsB2CS = XLSX.utils.json_to_sheet(
    b2csRows.length > 0 ? b2csRows : [{ Note: `No B2C Tax Invoices for ${periodLabel}` }]
  );
  XLSX.utils.book_append_sheet(wb, wsB2CS, "b2cs");

  // 3. HSN Summary Sheet
  const hsnMap = new Map<string, { desc: string; qty: number; totalVal: number; taxableVal: number; igst: number; cgst: number; sgst: number }>();
  for (const inv of invoices) {
    for (const item of inv.items) {
      const normalizedHsn = normalizeHsnSac(item.hsnCode, item.description);
      const existing = hsnMap.get(normalizedHsn) || {
        desc: item.description,
        qty: 0,
        totalVal: 0,
        taxableVal: 0,
        igst: 0,
        cgst: 0,
        sgst: 0,
      };
      existing.qty += item.quantity;
      existing.totalVal += item.totalAmount;
      const taxable = item.quantity * item.unitPrice;
      existing.taxableVal += taxable;
      if (inv.igstAmount > 0) {
        existing.igst += item.taxAmount;
      } else {
        existing.cgst += item.taxAmount / 2;
        existing.sgst += item.taxAmount / 2;
      }
      hsnMap.set(normalizedHsn, existing);
    }
  }

  const hsnRows = Array.from(hsnMap.entries()).map(([hsn, d]) => ({
    HSN: hsn,
    Description: d.desc,
    UQC: isServiceSacCode(hsn) ? "OTH-OTHERS" : "NOS-NUMBERS",
    "Total Quantity": d.qty,
    "Total Value": Math.round(d.totalVal * 100) / 100,
    "Rate (%)": 18,
    "Taxable Value": Math.round(d.taxableVal * 100) / 100,
    "Integrated Tax Amount": Math.round(d.igst * 100) / 100,
    "Central Tax Amount": Math.round(d.cgst * 100) / 100,
    "State/UT Tax Amount": Math.round(d.sgst * 100) / 100,
    "Cess Amount": 0,
  }));

  const wsHSN = XLSX.utils.json_to_sheet(hsnRows.length > 0 ? hsnRows : [{ Note: "No items recorded" }]);
  XLSX.utils.book_append_sheet(wb, wsHSN, "hsn");

  // 4. Docs Issued Sheet
  const firstInv = invoices[0]?.invoiceNumber || "N/A";
  const lastInv = invoices[invoices.length - 1]?.invoiceNumber || "N/A";
  const docRows = [
    {
      "Nature of Document": "Invoices for outward supply",
      "Sr. No. From": firstInv,
      "Sr. No. To": lastInv,
      "Total Number": invoices.length,
      Cancelled: 0,
    },
  ];
  const wsDocs = XLSX.utils.json_to_sheet(docRows);
  XLSX.utils.book_append_sheet(wb, wsDocs, "doc_issue");

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
}

export function generateGstr3bSummaryWorkbook(
  invoices: InvoiceRecord[],
  purchases: PurchaseRecord[],
  periodLabel: string
): Buffer {
  const wb = XLSX.utils.book_new();
  const r2 = (n: number) => Math.round(n * 100) / 100;

  const totalSalesTaxable = r2(invoices.reduce((s, i) => s + i.subtotal, 0));
  const totalOutputCGST = r2(invoices.reduce((s, i) => s + i.cgstAmount, 0));
  const totalOutputSGST = r2(invoices.reduce((s, i) => s + i.sgstAmount, 0));
  const totalOutputIGST = r2(invoices.reduce((s, i) => s + i.igstAmount, 0));

  const eligiblePurchases = purchases.filter((p) => p.itcEligible);
  const totalInputTaxable = r2(eligiblePurchases.reduce((s, p) => s + p.subtotal, 0));
  const totalInputCGST = r2(eligiblePurchases.reduce((s, p) => s + p.cgstAmount, 0));
  const totalInputSGST = r2(eligiblePurchases.reduce((s, p) => s + p.sgstAmount, 0));
  const totalInputIGST = r2(eligiblePurchases.reduce((s, p) => s + p.igstAmount, 0));

  const setOff = computeRule88ASetOff({
    outIGST: totalOutputIGST,
    outCGST: totalOutputCGST,
    outSGST: totalOutputSGST,
    inIGST: totalInputIGST,
    inCGST: totalInputCGST,
    inSGST: totalInputSGST,
  });

  const summaryRows = [
    {
      Section: `3.1(a) Outward Taxable Supplies (${periodLabel})`,
      "Taxable Value (₹)": totalSalesTaxable,
      "IGST (₹)": totalOutputIGST,
      "CGST (₹)": totalOutputCGST,
      "SGST (₹)": totalOutputSGST,
      "Total Tax (₹)": r2(totalOutputCGST + totalOutputSGST + totalOutputIGST),
    },
    {
      Section: "4(A) Eligible Input Tax Credit (ITC — Purchases)",
      "Taxable Value (₹)": totalInputTaxable,
      "IGST (₹)": totalInputIGST,
      "CGST (₹)": totalInputCGST,
      "SGST (₹)": totalInputSGST,
      "Total Tax (₹)": r2(totalInputCGST + totalInputSGST + totalInputIGST),
    },
    {
      Section: "6.1 Net Tax Payable in Cash (Per GST Rule 88A Cross-Set-Off)",
      "Taxable Value (₹)": "-",
      "IGST (₹)": setOff.netCashIGST,
      "CGST (₹)": setOff.netCashCGST,
      "SGST (₹)": setOff.netCashSGST,
      "Total Tax (₹)": setOff.totalNetCashPayable,
    },
    {
      Section: "Closing Balance — Unutilized ITC Carry-Forward",
      "Taxable Value (₹)": "-",
      "IGST (₹)": setOff.carryForwardIGST,
      "CGST (₹)": setOff.carryForwardCGST,
      "SGST (₹)": setOff.carryForwardSGST,
      "Total Tax (₹)": setOff.totalCarryForwardITC,
    },
  ];

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, "GSTR-3B Summary");

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
}
