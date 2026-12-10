import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import { serializeOfficialLetter } from "@/lib/official-letters";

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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!(await canAccessLetters(session.role))) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.officialLetter.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Letter record not found." }, { status: 404 });
    }

    const body = await request.json();
    const newRef =
      typeof body.refNumber === "string" && body.refNumber.trim()
        ? body.refNumber.trim()
        : existing.refNumber;

    if (newRef !== existing.refNumber) {
      const collision = await prisma.officialLetter.findUnique({
        where: { refNumber: newRef },
        select: { id: true },
      });
      if (collision) {
        return NextResponse.json(
          { error: `Reference No. "${newRef}" is already used by another letter.` },
          { status: 409 }
        );
      }
    }

    let letterDate = existing.letterDate;
    if (typeof body.letterDate === "string" && body.letterDate.trim()) {
      const parsed = new Date(
        body.letterDate.length === 10
          ? `${body.letterDate}T00:00:00.000Z`
          : body.letterDate
      );
      if (!Number.isNaN(parsed.getTime())) {
        letterDate = parsed;
      }
    }

    const updated = await prisma.officialLetter.update({
      where: { id },
      data: {
        refNumber: newRef,
        category: body.category
          ? String(body.category).toUpperCase()
          : existing.category,
        letterDate,
        recipient:
          body.recipient !== undefined ? String(body.recipient) : existing.recipient,
        recipientAlign:
          body.recipientAlign !== undefined
            ? String(body.recipientAlign)
            : existing.recipientAlign,
        subject:
          body.subject !== undefined ? String(body.subject).trim() : existing.subject,
        subjectAlign:
          body.subjectAlign !== undefined
            ? String(body.subjectAlign)
            : existing.subjectAlign,
        subjectBold:
          body.subjectBold !== undefined
            ? Boolean(body.subjectBold)
            : existing.subjectBold,
        subjectUnderline:
          body.subjectUnderline !== undefined
            ? Boolean(body.subjectUnderline)
            : existing.subjectUnderline,
        bodyHtml:
          body.bodyHtml !== undefined ? String(body.bodyHtml) : existing.bodyHtml,
        baseFontSize:
          body.baseFontSize !== undefined
            ? Number(body.baseFontSize) || 10.5
            : existing.baseFontSize,
        bodyDefaultAlign:
          body.bodyDefaultAlign !== undefined
            ? String(body.bodyDefaultAlign)
            : existing.bodyDefaultAlign,
        lineSpacing:
          body.lineSpacing !== undefined
            ? Number(body.lineSpacing) || 1.65
            : existing.lineSpacing,
        showRefDate:
          body.showRefDate !== undefined
            ? Boolean(body.showRefDate)
            : existing.showRefDate,
        showSignature:
          body.showSignature !== undefined
            ? Boolean(body.showSignature)
            : existing.showSignature,
        showWatermark:
          body.showWatermark !== undefined
            ? Boolean(body.showWatermark)
            : existing.showWatermark,
        showStampBox:
          body.showStampBox !== undefined
            ? Boolean(body.showStampBox)
            : existing.showStampBox,
        signatoryName:
          typeof body.signatoryName === "string" && body.signatoryName.trim()
            ? body.signatoryName.trim()
            : existing.signatoryName,
        signatoryRole:
          typeof body.signatoryRole === "string" && body.signatoryRole.trim()
            ? body.signatoryRole.trim()
            : existing.signatoryRole,
        status:
          body.status === "DRAFT" || body.status === "ISSUED"
            ? body.status
            : existing.status,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        username: session.email || session.username,
        action: "UPDATE",
        entityType: "OFFICIAL_LETTER",
        entityId: updated.id,
        details: `Updated Official Letter ${updated.refNumber}${updated.subject ? ` — ${updated.subject}` : ""}`,
      },
    });

    revalidatePath("/admin/letterhead");

    return NextResponse.json({
      success: true,
      letter: serializeOfficialLetter(updated),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update letter record.";
    console.error("Update official letter error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Permanent delete is strictly SUPER_ADMIN only
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role.toUpperCase() !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Only Super Admin can permanently delete saved official letters." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const existing = await prisma.officialLetter.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Letter record not found." }, { status: 404 });
    }

    await prisma.officialLetter.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        username: session.email || session.username,
        action: "DELETE",
        entityType: "OFFICIAL_LETTER",
        entityId: id,
        details: `Permanently deleted Official Letter ${existing.refNumber}${existing.subject ? ` — ${existing.subject}` : ""}`,
      },
    });

    revalidatePath("/admin/letterhead");

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to delete letter record.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
