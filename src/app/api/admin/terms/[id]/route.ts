import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const allowed =
      isFullAdminRole(session.role) ||
      (await hasPermission(session.role, "CAN_CREATE_QUOTATION")) ||
      (await hasPermission(session.role, "CAN_MANAGE_INVOICES")) ||
      (await hasPermission(session.role, "CAN_MANAGE_SETTINGS"));

    if (!allowed) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();

    const data: Record<string, unknown> = {};
    if (typeof body.title === "string" && body.title.trim()) {
      data.title = body.title.trim();
    }
    if (typeof body.content === "string" && body.content.trim()) {
      data.content = body.content.trim();
    }
    if (typeof body.category === "string") {
      const cat = body.category.trim().toUpperCase();
      if (["DEVELOPMENT", "MODIFICATION", "HARDWARE_GENERAL"].includes(cat)) {
        data.category = cat;
      }
    }
    if (body.displayOrder !== undefined) {
      data.displayOrder = Number(body.displayOrder) || 0;
    }
    if (typeof body.isDefault === "boolean") {
      if (body.isDefault) {
        await prisma.termsTemplate.updateMany({ data: { isDefault: false } });
      }
      data.isDefault = body.isDefault;
    }

    const updated = await prisma.termsTemplate.update({
      where: { id },
      data,
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        username: session.email,
        action: "UPDATE",
        entityType: "TERMS_TEMPLATE",
        entityId: updated.id,
        details: `Updated Terms & Conditions template '${updated.title}'`,
      },
    });

    return NextResponse.json({ success: true, template: updated });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to update terms template." },
      { status: 500 }
    );
  }
}

/**
 * DELETE: Strictly Super Admin ONLY
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isFullAdminRole(session.role)) {
      return NextResponse.json(
        { error: "Only Super Admin can permanently delete terms templates." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const existing = await prisma.termsTemplate.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Template not found." }, { status: 404 });
    }

    await prisma.termsTemplate.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        username: session.email,
        action: "DELETE",
        entityType: "TERMS_TEMPLATE",
        entityId: id,
        details: `Permanently deleted Terms & Conditions template '${existing.title}'`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to delete terms template." },
      { status: 500 }
    );
  }
}
