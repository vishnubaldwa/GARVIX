export const HARYANA_STATE_CODE = "06";

export const INDIAN_STATES: { code: string; name: string }[] = [
  { code: "01", name: "Jammu and Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "19", name: "West Bengal" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" },
  { code: "33", name: "Tamil Nadu" },
  { code: "36", name: "Telangana" },
];

export const STANDARD_HSN_CODES = [
  { code: "8471", label: "8471 - RFID Readers, Scanners & Processing Machines", category: "Hardware" },
  { code: "8523", label: "8523 - RFID Tags, Cards, Antennas & Smart Devices", category: "Hardware" },
  { code: "8543", label: "8543 - RFID Custom Electrical Transceivers", category: "Hardware" },
  { code: "998314", label: "998314 - Custom Software Design & Development", category: "Service" },
  { code: "998315", label: "998315 - Software & Hardware Maintenance / AMC", category: "Service" },
  { code: "9987", label: "9987 - Maintenance and Repair of Computers & Peripherals", category: "Service" },
];

export interface TaxBreakdown {
  taxType: "INTRA_STATE" | "INTER_STATE";
  taxRate: number; // e.g. 18
  cgstRate: number; // 9
  cgstAmount: number;
  sgstRate: number; // 9
  sgstAmount: number;
  igstRate: number; // 18 or 0
  igstAmount: number;
  totalTax: number;
}

export function normalizeHsnSac(code?: string | null, description?: string | null): string {
  const cleaned = String(code || "").trim().replace(/\s+/g, "");
  if (!cleaned) {
    const desc = String(description || "").toLowerCase();
    if (
      /amc|maintenance|support|visit|consult/i.test(desc)
    ) {
      return "998315";
    }
    if (
      /software|app|mobile|web|portal|erp|pos|develop|modif|design|ui|ux|api|integration|report/i.test(desc)
    ) {
      return "998314";
    }
    return "998314";
  }
  // Upgrade 4-digit generic SAC 9983 to 6-digit 998314 (IT design & development services, 18% GST)
  // per GSTR-1 Table 12 B2B 6-digit SAC compliance
  if (cleaned === "9983") {
    return "998314";
  }
  return cleaned;
}

export function isServiceSacCode(code?: string | null): boolean {
  return String(code || "").trim().startsWith("99");
}

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** Formats a Date as DD-MMM-YYYY (e.g. 17-Dec-2026) in IST per GST Portal Offline Tool spec. */
export function formatGstPortalDate(date: Date | string): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const ist = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
  const dd = String(ist.getUTCDate()).padStart(2, "0");
  const mmm = SHORT_MONTHS[ist.getUTCMonth()];
  const yyyy = ist.getUTCFullYear();
  return `${dd}-${mmm}-${yyyy}`;
}

export function getIstMonthKey(date: Date = new Date()): string {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  const yyyy = ist.getUTCFullYear();
  const mm = String(ist.getUTCMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}`;
}

export function formatMonthKeyLabel(monthKey: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!m) return monthKey;
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return monthKey;
  return `${SHORT_MONTHS[monthIdx]} ${year}`;
}

export interface GstPeriodRange {
  key: string;
  label: string;
  start?: Date;
  end?: Date; // exclusive upper bound
}

/**
 * Parses a GST Return period key ("all", "YYYY-MM", or "FY26-27-Q3") into IST Date boundaries.
 */
export function parseGstPeriod(periodKey?: string | null): GstPeriodRange {
  const raw = String(periodKey || "all").trim();
  if (!raw || raw.toLowerCase() === "all") {
    return { key: "all", label: "All Periods (Cumulative)" };
  }

  // Monthly: YYYY-MM
  const monthMatch = /^(\d{4})-(\d{2})$/.exec(raw);
  if (monthMatch) {
    const year = Number(monthMatch[1]);
    const month = Number(monthMatch[2]); // 1..12
    if (month >= 1 && month <= 12) {
      const startIso = `${year}-${String(month).padStart(2, "0")}-01T00:00:00+05:30`;
      const nextYear = month === 12 ? year + 1 : year;
      const nextMonth = month === 12 ? 1 : month + 1;
      const endIso = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01T00:00:00+05:30`;
      return {
        key: `${year}-${String(month).padStart(2, "0")}`,
        label: `${SHORT_MONTHS[month - 1]} ${year}`,
        start: new Date(startIso),
        end: new Date(endIso),
      };
    }
  }

  // Indian FY Quarter: Q1-2026 (Apr-Jun 2026), Q2-2026 (Jul-Sep 2026), Q3-2026 (Oct-Dec 2026), Q4-2026 (Jan-Mar 2027)
  const qMatch = /^Q([1-4])-(\d{4})$/i.exec(raw);
  if (qMatch) {
    const q = Number(qMatch[1]);
    const fyStartYear = Number(qMatch[2]);
    const fyShort = `${String(fyStartYear % 100).padStart(2, "0")}-${String((fyStartYear + 1) % 100).padStart(2, "0")}`;
    const ranges: Record<number, { sm: number; sy: number; em: number; ey: number; tag: string }> = {
      1: { sm: 4, sy: fyStartYear, em: 7, ey: fyStartYear, tag: "Apr–Jun" },
      2: { sm: 7, sy: fyStartYear, em: 10, ey: fyStartYear, tag: "Jul–Sep" },
      3: { sm: 10, sy: fyStartYear, em: 1, ey: fyStartYear + 1, tag: "Oct–Dec" },
      4: { sm: 1, sy: fyStartYear + 1, em: 4, ey: fyStartYear + 1, tag: "Jan–Mar" },
    };
    const r = ranges[q];
    return {
      key: `Q${q}-${fyStartYear}`,
      label: `Q${q} FY ${fyShort} (${r.tag})`,
      start: new Date(`${r.sy}-${String(r.sm).padStart(2, "0")}-01T00:00:00+05:30`),
      end: new Date(`${r.ey}-${String(r.em).padStart(2, "0")}-01T00:00:00+05:30`),
    };
  }

  return { key: "all", label: "All Periods (Cumulative)" };
}

export interface GstRule88ASetOff {
  netCashIGST: number;
  netCashCGST: number;
  netCashSGST: number;
  totalNetCashPayable: number;
  itcUtilizedTotal: number;
  carryForwardIGST: number;
  carryForwardCGST: number;
  carryForwardSGST: number;
  totalCarryForwardITC: number;
}

/**
 * Computes GSTR-3B Net Cash Tax Payable per Indian GST Rule 88A / Sec 49A-49B:
 * 1. Input IGST offsets Output IGST first, then Output CGST, then Output SGST.
 * 2. Input CGST offsets Output CGST first, then remaining Output IGST (never SGST).
 * 3. Input SGST offsets Output SGST first, then remaining Output IGST (never CGST).
 */
export function computeRule88ASetOff(params: {
  outIGST: number;
  outCGST: number;
  outSGST: number;
  inIGST: number;
  inCGST: number;
  inSGST: number;
}): GstRule88ASetOff {
  const r2 = (n: number) => Math.round(n * 100) / 100;

  let remOutIGST = Math.max(0, params.outIGST);
  let remOutCGST = Math.max(0, params.outCGST);
  let remOutSGST = Math.max(0, params.outSGST);

  let remInIGST = Math.max(0, params.inIGST);
  let remInCGST = Math.max(0, params.inCGST);
  let remInSGST = Math.max(0, params.inSGST);

  // Step 1: Exhaust Input IGST -> IGST, then CGST, then SGST
  const igstToIgst = Math.min(remInIGST, remOutIGST);
  remOutIGST -= igstToIgst;
  remInIGST -= igstToIgst;

  const igstToCgst = Math.min(remInIGST, remOutCGST);
  remOutCGST -= igstToCgst;
  remInIGST -= igstToCgst;

  const igstToSgst = Math.min(remInIGST, remOutSGST);
  remOutSGST -= igstToSgst;
  remInIGST -= igstToSgst;

  // Step 2: Input CGST -> CGST, then IGST (never SGST)
  const cgstToCgst = Math.min(remInCGST, remOutCGST);
  remOutCGST -= cgstToCgst;
  remInCGST -= cgstToCgst;

  const cgstToIgst = Math.min(remInCGST, remOutIGST);
  remOutIGST -= cgstToIgst;
  remInCGST -= cgstToIgst;

  // Step 3: Input SGST -> SGST, then IGST (never CGST)
  const sgstToSgst = Math.min(remInSGST, remOutSGST);
  remOutSGST -= sgstToSgst;
  remInSGST -= sgstToSgst;

  const sgstToIgst = Math.min(remInSGST, remOutIGST);
  remOutIGST -= sgstToIgst;
  remInSGST -= sgstToIgst;

  const netCashIGST = r2(remOutIGST);
  const netCashCGST = r2(remOutCGST);
  const netCashSGST = r2(remOutSGST);
  const carryForwardIGST = r2(remInIGST);
  const carryForwardCGST = r2(remInCGST);
  const carryForwardSGST = r2(remInSGST);

  const totalInput = Math.max(0, params.inIGST) + Math.max(0, params.inCGST) + Math.max(0, params.inSGST);
  const totalCarryForwardITC = r2(carryForwardIGST + carryForwardCGST + carryForwardSGST);

  return {
    netCashIGST,
    netCashCGST,
    netCashSGST,
    totalNetCashPayable: r2(netCashIGST + netCashCGST + netCashSGST),
    itcUtilizedTotal: r2(Math.max(0, totalInput - totalCarryForwardITC)),
    carryForwardIGST,
    carryForwardCGST,
    carryForwardSGST,
    totalCarryForwardITC,
  };
}

export function computeGst(
  taxableAmount: number,
  customerStateCode: string = "06",
  ratePercent: number = 18
): TaxBreakdown {
  const isIntraState = customerStateCode.trim() === HARYANA_STATE_CODE;
  const totalTax = Math.round(((taxableAmount * ratePercent) / 100) * 100) / 100;

  if (isIntraState) {
    const halfRate = ratePercent / 2;
    const halfTax = Math.round((totalTax / 2) * 100) / 100;
    return {
      taxType: "INTRA_STATE",
      taxRate: ratePercent,
      cgstRate: halfRate,
      cgstAmount: halfTax,
      sgstRate: halfRate,
      sgstAmount: halfTax,
      igstRate: 0,
      igstAmount: 0,
      totalTax: halfTax * 2,
    };
  } else {
    return {
      taxType: "INTER_STATE",
      taxRate: ratePercent,
      cgstRate: 0,
      cgstAmount: 0,
      sgstRate: 0,
      sgstAmount: 0,
      igstRate: ratePercent,
      igstAmount: totalTax,
      totalTax: totalTax,
    };
  }
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount || 0);
}

export function numberToWords(num: number): string {
  const a = [
    "", "One ", "Two ", "Three ", "Four ", "Five ", "Six ", "Seven ", "Eight ", "Nine ",
    "Ten ", "Eleven ", "Twelve ", "Thirteen ", "Fourteen ", "Fifteen ", "Sixteen ",
    "Seventeen ", "Eighteen ", "Nineteen ",
  ];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const n = ("000000000" + Math.floor(num)).slice(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return "";

  let str = "";
  str += Number(n[1]) !== 0 ? (a[Number(n[1])] || b[Number(n[1][0])] + " " + a[Number(n[1][1])]) + "Crore " : "";
  str += Number(n[2]) !== 0 ? (a[Number(n[2])] || b[Number(n[2][0])] + " " + a[Number(n[2][1])]) + "Lakh " : "";
  str += Number(n[3]) !== 0 ? (a[Number(n[3])] || b[Number(n[3][0])] + " " + a[Number(n[3][1])]) + "Thousand " : "";
  str += Number(n[4]) !== 0 ? (a[Number(n[4])] || b[Number(n[4][0])] + " " + a[Number(n[4][1])]) + "Hundred " : "";
  str += Number(n[5]) !== 0
    ? (str !== "" ? "and " : "") + (a[Number(n[5])] || b[Number(n[5][0])] + " " + a[Number(n[5][1])])
    : "";

  return str ? `Rupees ${str.trim()} Only` : "Zero Rupees";
}
