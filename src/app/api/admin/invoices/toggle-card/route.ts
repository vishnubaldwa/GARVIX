import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const allowed =
      isFullAdminRole(session.role) ||
      (await hasPermission(session.role, "CAN_MANAGE_INVOICES"));
    if (!allowed) {
      return NextResponse.json(
        { error: "Access denied. Invoice management permission required." },
        { status: 403 }
      );
    }

    const { invoiceId, allowCardPayment } = await request.json();
    if (!invoiceId || typeof allowCardPayment !== "boolean") {
      return NextResponse.json(
        { error: "invoiceId and boolean allowCardPayment are required." },
        { status: 400 }
      );
    }

    const updated = await prisma.invoice.update({
      where: { id: invoiceId },
      data: { allowCardPayment },
      select: {
        id: true,
        invoiceNumber: true,
        token: true,
        allowCardPayment: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        username: session.email || session.username,
        action: "UPDATE",
        entityType: "INVOICE",
        entityId: updated.id,
        details: `${allowCardPayment ? "Enabled" : "Disabled"} online Card/Razorpay payment for ${updated.invoiceNumber}`,
      },
    });

    revalidatePath(`/portal/invoice/${updated.token}`);
    revalidatePath("/admin/invoices");

    return NextResponse.json({ success: true, invoice: updated });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to toggle card payment.";
    console.error("Toggle card payment error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
