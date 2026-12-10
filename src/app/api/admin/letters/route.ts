import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import {
  generateNextLetterRefNumber,
  serializeOfficialLetter,
} from "@/lib/official-letters";

export const dynamic = "force-dynamic";

async function canAccessLetters(role: string): Promise<boolean> {
  if (role.toUpperCase() === "DOCUMENT_VIEWER") return false;
  if (isFullAdminRole(role)) return true;
  const [canQuote, canInvoice, canDocs] = await Promise.all([
    hasPermission(role, "CAN_CREATE_QUOTATION"),
    hasPermission(role, "CAN_MANAGE_INVOICES"),
    hasPermission(role, "CAN_VIEW_DOCUMENTS"),
  ]);
  return canQuote || canInvoice || canDocs;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!(await canAccessLetters(session.role))) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const [rows, nextRefNumber] = await Promise.all([
      prisma.officialLetter.findMany({
        orderBy: [{ letterDate: "desc" }, { createdAt: "desc" }],
      }),
      generateNextLetterRefNumber(),
    ]);

    return NextResponse.json({
      letters: rows.map(serializeOfficialLetter),
      nextRefNumber,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to load saved letters.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!(await canAccessLetters(session.role))) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const body = await request.json();
    let refNumber =
      typeof body.refNumber === "string" ? body.refNumber.trim() : "";
    if (!refNumber) {
      refNumber = await generateNextLetterRefNumber();
    }

    const duplicate = await prisma.officialLetter.findUnique({
      where: { refNumber },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json(
        {
          error: `Reference No. "${refNumber}" already exists. Use a unique Ref No. or open that record to update it.`,
        },
        { status: 409 }
      );
    }

    const parsedDate =
      typeof body.letterDate === "string" && body.letterDate.trim()
        ? new Date(
            body.letterDate.length === 10
              ? `${body.letterDate}T00:00:00.000Z`
              : body.letterDate
          )
        : new Date();

    const validDate = Number.isNaN(parsedDate.getTime())
      ? new Date()
      : parsedDate;

    const created = await prisma.officialLetter.create({
      data: {
        refNumber,
        category: String(body.category || "GENERAL").toUpperCase(),
        letterDate: validDate,
        recipient: typeof body.recipient === "string" ? body.recipient : "",
        recipientAlign: String(body.recipientAlign || "left"),
        subject: typeof body.subject === "string" ? body.subject.trim() : "",
        subjectAlign: String(body.subjectAlign || "left"),
        subjectBold: body.subjectBold === undefined ? true : Boolean(body.subjectBold),
        subjectUnderline:
          body.subjectUnderline === undefined ? true : Boolean(body.subjectUnderline),
        bodyHtml: typeof body.bodyHtml === "string" ? body.bodyHtml : "",
        baseFontSize: Number(body.baseFontSize) || 10.5,
        bodyDefaultAlign: String(body.bodyDefaultAlign || "justify"),
        lineSpacing: Number(body.lineSpacing) || 1.65,
        showRefDate: body.showRefDate === undefined ? true : Boolean(body.showRefDate),
        showSignature:
          body.showSignature === undefined ? true : Boolean(body.showSignature),
        showWatermark:
          body.showWatermark === undefined ? true : Boolean(body.showWatermark),
        showStampBox: Boolean(body.showStampBox),
        signatoryName:
          typeof body.signatoryName === "string" && body.signatoryName.trim()
            ? body.signatoryName.trim()
            : session.name || "Vishnu Baldwa",
        signatoryRole:
          typeof body.signatoryRole === "string" && body.signatoryRole.trim()
            ? body.signatoryRole.trim()
            : "Director / Authorized Signatory",
        status: body.status === "DRAFT" ? "DRAFT" : "ISSUED",
        createdBy: session.email || session.username,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        username: session.email || session.username,
        action: "CREATE",
        entityType: "OFFICIAL_LETTER",
        entityId: created.id,
        details: `Saved Official Letter ${created.refNumber}${created.subject ? ` — ${created.subject}` : ""}`,
      },
    });

    const nextRefNumber = await generateNextLetterRefNumber();
    revalidatePath("/admin/letterhead");

    return NextResponse.json({
      success: true,
      letter: serializeOfficialLetter(created),
      nextRefNumber,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to save official letter.";
    console.error("Save official letter error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
