import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { hasPermission, isFullAdminRole } from "@/lib/permissions";
import { getTermsTemplates } from "@/lib/terms-templates";
import { TermsTemplatesManager } from "@/components/admin/TermsTemplatesManager";

export const dynamic = "force-dynamic";

export default async function AdminTermsTemplatesPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  const isSuperAdmin = isFullAdminRole(session.role);
  const allowed =
    isSuperAdmin ||
    (await hasPermission(session.role, "CAN_CREATE_QUOTATION")) ||
    (await hasPermission(session.role, "CAN_MANAGE_INVOICES")) ||
    (await hasPermission(session.role, "CAN_MANAGE_SETTINGS"));

  if (!allowed) redirect("/admin");

  const templates = await getTermsTemplates();

  return (
    <TermsTemplatesManager
      initialTemplates={templates}
      isSuperAdmin={isSuperAdmin}
    />
  );
}
