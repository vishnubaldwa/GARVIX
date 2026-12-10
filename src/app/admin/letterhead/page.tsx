import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getCompanySettings } from "@/lib/settings";
import { LetterheadComposer } from "@/components/admin/LetterheadComposer";

export const dynamic = "force-dynamic";

export default async function AdminLetterheadPage() {
  const session = await getSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (session.role.toUpperCase() === "DOCUMENT_VIEWER") {
    redirect("/admin/documents");
  }

  const company = await getCompanySettings();

  return (
    <LetterheadComposer
      company={company}
      defaultSignatoryName={session.name || "Vishnu Baldwa"}
    />
  );
}
