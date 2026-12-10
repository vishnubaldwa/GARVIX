import { prisma } from "@/lib/prisma";

function getIndianFyShort(date = new Date()): string {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  const year = ist.getUTCFullYear();
  const month = ist.getUTCMonth() + 1;
  const fyStart = month >= 4 ? year : year - 1;
  return `${String(fyStart % 100).padStart(2, "0")}-${String((fyStart + 1) % 100).padStart(2, "0")}`;
}

export async function generateNextLetterRefNumber(): Promise<string> {
  const prefix = `GARVIX/LTR/${getIndianFyShort()}/`;
  const existing = await prisma.officialLetter.findMany({
    where: { refNumber: { startsWith: prefix } },
    select: { refNumber: true },
  });

  let maxSeq = 0;
  for (const row of existing) {
    const n = parseInt(row.refNumber.slice(prefix.length), 10);
    if (!Number.isNaN(n) && n > maxSeq) maxSeq = n;
  }

  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

export interface OfficialLetterRecord {
  id: string;
  refNumber: string;
  category: string;
  letterDate: string; // YYYY-MM-DD
  recipient: string;
  recipientAlign: "left" | "center" | "right";
  subject: string;
  subjectAlign: "left" | "center" | "right";
  subjectBold: boolean;
  subjectUnderline: boolean;
  bodyHtml: string;
  baseFontSize: number;
  bodyDefaultAlign: "left" | "center" | "right" | "justify";
  lineSpacing: number;
  showRefDate: boolean;
  showSignature: boolean;
  showWatermark: boolean;
  showStampBox: boolean;
  signatoryName: string;
  signatoryRole: string;
  status: string;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export function serializeOfficialLetter(row: {
  id: string;
  refNumber: string;
  category: string;
  letterDate: Date;
  recipient: string | null;
  recipientAlign: string;
  subject: string | null;
  subjectAlign: string;
  subjectBold: boolean;
  subjectUnderline: boolean;
  bodyHtml: string;
  baseFontSize: number;
  bodyDefaultAlign: string;
  lineSpacing: number;
  showRefDate: boolean;
  showSignature: boolean;
  showWatermark: boolean;
  showStampBox: boolean;
  signatoryName: string;
  signatoryRole: string;
  status: string;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}): OfficialLetterRecord {
  const recAlign = ["left", "center", "right"].includes(row.recipientAlign)
    ? (row.recipientAlign as "left" | "center" | "right")
    : "left";
  const subAlign = ["left", "center", "right"].includes(row.subjectAlign)
    ? (row.subjectAlign as "left" | "center" | "right")
    : "left";
  const bodyAlign = ["left", "center", "right", "justify"].includes(
    row.bodyDefaultAlign
  )
    ? (row.bodyDefaultAlign as "left" | "center" | "right" | "justify")
    : "justify";

  return {
    id: row.id,
    refNumber: row.refNumber,
    category: row.category,
    letterDate: row.letterDate.toISOString().slice(0, 10),
    recipient: row.recipient || "",
    recipientAlign: recAlign,
    subject: row.subject || "",
    subjectAlign: subAlign,
    subjectBold: row.subjectBold,
    subjectUnderline: row.subjectUnderline,
    bodyHtml: row.bodyHtml || "",
    baseFontSize: row.baseFontSize || 10.5,
    bodyDefaultAlign: bodyAlign,
    lineSpacing: row.lineSpacing || 1.65,
    showRefDate: row.showRefDate,
    showSignature: row.showSignature,
    showWatermark: row.showWatermark,
    showStampBox: row.showStampBox,
    signatoryName: row.signatoryName || "Vishnu Baldwa",
    signatoryRole: row.signatoryRole || "Director / Authorized Signatory",
    status: row.status || "ISSUED",
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
