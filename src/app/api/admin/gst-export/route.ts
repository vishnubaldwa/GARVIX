import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseGstPeriod } from "@/lib/gst";
import { generateGstr1Workbook, generateGstr3bSummaryWorkbook } from "@/lib/excel-export";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const allowed = await hasPermission(session.role, "CAN_VIEW_FINANCES");
    if (!allowed) {
      return NextResponse.json(
        { error: "Access denied. Finance export permission required." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "gstr1";
    const periodParam =
      searchParams.get("period") || searchParams.get("month") || "all";
    const period = parseGstPeriod(periodParam);

    const invoiceDateFilter =
      period.start && period.end
        ? { gte: period.start, lt: period.end }
        : undefined;
    const billDateFilter =
      period.start && period.end
        ? { gte: period.start, lt: period.end }
        : undefined;

    // Fetch ONLY GST Tax Invoices (exclude unconverted Proforma Invoices per Indian GST rules)
    const [invoices, purchases] = await Promise.all([
      prisma.invoice.findMany({
        where: {
          invoiceType: "TAX_INVOICE",
          ...(invoiceDateFilter ? { invoiceDate: invoiceDateFilter } : {}),
        },
        include: {
          customer: true,
          items: true,
        },
        orderBy: { invoiceDate: "asc" },
      }),
      prisma.purchase.findMany({
        where: billDateFilter ? { billDate: billDateFilter } : undefined,
        orderBy: { billDate: "asc" },
      }),
    ]);

    const safeFileTag = period.key.replace(/[^a-zA-Z0-9_-]/g, "_");
    let buffer: Buffer;
    let filename: string;

    if (type === "gstr3b") {
      buffer = generateGstr3bSummaryWorkbook(invoices, purchases, period.label);
      filename = `GARVIX_GSTR3B_${safeFileTag}.xlsx`;
    } else {
      buffer = generateGstr1Workbook(invoices, period.label);
      filename = `GARVIX_GSTR1_${safeFileTag}.xlsx`;
    }

    // Record audit log
    await prisma.auditLog.create({
      data: {
        username: session?.email || "admin@garvix.in",
        action: "EXPORT_GST",
        entityType: "INVOICE",
        details: `Exported ${type.toUpperCase()} Excel Workbook (${period.label}) for CA tax filing. Tax Invoices: ${invoices.length}`,
      },
    });

    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err: any) {
    console.error("GST export error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
