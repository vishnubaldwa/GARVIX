import { prisma } from "@/lib/prisma";
import { getTermsTemplates } from "@/lib/terms-templates";
import { QuotationCreateForm } from "@/components/admin/QuotationCreateForm";

export const dynamic = "force-dynamic";

export default async function AdminCreateQuotationPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  const sp = await searchParams;
  const initialCustomerId = sp.clientId?.trim() || undefined;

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
          Create Quotation / Proposal
        </h1>
        <p className="text-xs text-[#6e6e73] mt-1">
          Auto-applies Haryana intra-state (CGST+SGST) vs inter-state (IGST) tax schedules.
        </p>
      </div>

      <QuotationCreateForm
        customers={customers}
        products={products}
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
