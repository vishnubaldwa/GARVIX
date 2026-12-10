import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import { getTermsTemplates } from "@/lib/terms-templates";

export const dynamic = "force-dynamic";

async function canAccessTerms(role: string): Promise<boolean> {
  if (isFullAdminRole(role)) return true;
  if (await hasPermission(role, "CAN_CREATE_QUOTATION")) return true;
  if (await hasPermission(role, "CAN_MANAGE_INVOICES")) return true;
  if (await hasPermission(role, "CAN_MANAGE_SETTINGS")) return true;
  return false;
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || `terms-${Date.now()}`
  );
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!(await canAccessTerms(session.role))) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const templates = await getTermsTemplates();
    return NextResponse.json({
      templates,
      isSuperAdmin: isFullAdminRole(session.role),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to load terms templates." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!(await canAccessTerms(session.role))) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const body = await request.json();
    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();
    const rawCat = String(body.category || "DEVELOPMENT").trim().toUpperCase();
    const category = ["DEVELOPMENT", "MODIFICATION", "HARDWARE_GENERAL"].includes(
      rawCat
    )
      ? rawCat
      : "DEVELOPMENT";
    const isDefault = Boolean(body.isDefault);
    const displayOrder = Number(body.displayOrder || 50) || 50;

    if (!title || !content) {
      return NextResponse.json(
        { error: "Template Title and Terms Content are required." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(title);
    const existingSlug = await prisma.termsTemplate.findUnique({
      where: { slug: baseSlug },
    });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    if (isDefault) {
      await prisma.termsTemplate.updateMany({
        data: { isDefault: false },
      });
    }

    const created = await prisma.termsTemplate.create({
      data: {
        slug,
        title,
        category,
        content,
        isDefault,
        displayOrder,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        username: session.email,
        action: "CREATE",
        entityType: "TERMS_TEMPLATE",
        entityId: created.id,
        details: `Created Terms & Conditions template '${created.title}'`,
      },
    });

    return NextResponse.json({ success: true, template: created });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to create terms template." },
      { status: 500 }
    );
  }
}
