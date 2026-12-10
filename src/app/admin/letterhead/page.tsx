import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCompanySettings } from "@/lib/settings";
import {
  generateNextLetterRefNumber,
  serializeOfficialLetter,
} from "@/lib/official-letters";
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

  const [company, letterRows, nextRefNumber] = await Promise.all([
    getCompanySettings(),
    prisma.officialLetter.findMany({
      orderBy: [{ letterDate: "desc" }, { createdAt: "desc" }],
    }),
    generateNextLetterRefNumber(),
  ]);

  return (
    <LetterheadComposer
      company={company}
      defaultSignatoryName={session.name || "Vishnu Baldwa"}
      initialLetters={letterRows.map(serializeOfficialLetter)}
      initialNextRefNumber={nextRefNumber}
      isSuperAdmin={session.role.toUpperCase() === "SUPER_ADMIN"}
    />
  );
}
