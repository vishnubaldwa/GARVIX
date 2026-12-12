import { prisma } from "@/lib/prisma";
import { getTermsTemplates } from "@/lib/terms-templates";
import { InvoiceCreateForm } from "@/components/admin/InvoiceCreateForm";

export const dynamic = "force-dynamic";

export default async function AdminCreateInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; clientId?: string }>;
}) {
  const params = await searchParams;
  const rawType = (params.type || "").toUpperCase();
  const initialCustomerId = params.clientId?.trim() || undefined;
  const initialType =
    rawType === "PROFORMA_INVOICE" || rawType === "PI"
      ? "PROFORMA_INVOICE"
      : "TAX_INVOICE";

  const [customers, products, templates] = await Promise.all([
    prisma.customer.findMany({
      orderBy: { companyName: "asc" },
      select: {
        id: true,
        companyName: true,
        state: true,
        stateCode: true,
        gstin: true,
      },
    }),
    prisma.product.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        hsnCode: true,
        sellingPrice: true,
      },
    }),
    getTermsTemplates(),
  ]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1d1d1f] tracking-tight">
          {initialType === "PROFORMA_INVOICE"
            ? "Create Proforma Invoice (PI)"
            : "Create GST Tax Invoice"}
        </h1>
        <p className="text-xs text-[#6e6e73] mt-1">
          Auto-calculates Haryana CGST+SGST vs IGST with Dynamic NPCI UPI QR code.
        </p>
      </div>

      <InvoiceCreateForm
        customers={customers}
        products={products}
        initialType={initialType}
        initialCustomerId={initialCustomerId}
        templates={templates.map((t) => ({
          id: t.id,
          title: t.title,
          category: t.category,
          content: t.content,
          isDefault: t.isDefault,
        }))}
      />
    </div>
  );
}
