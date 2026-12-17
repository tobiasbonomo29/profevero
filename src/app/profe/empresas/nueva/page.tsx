import Link from "next/link";
import { CompanyForm } from "@/components/admin/CompanyForm";
import { requireAdmin } from "@/lib/auth";
import { capsuleChecklistItems } from "@/lib/categories";
import { todayAR } from "@/lib/dates";
import { generatePassword } from "@/lib/password";
import { repo } from "@/lib/repo";
import { createCompanyAction } from "../../actions";

export default async function NuevaEmpresaPage() {
  await requireAdmin();
  const capsules = await repo.listCapsules();
  return (
    <div className="flex flex-col gap-6">
      <Link href="/profe" className="w-fit font-bold text-brand hover:underline">← Empresas</Link>
      <h1 className="text-3xl font-extrabold text-brand">Nueva empresa</h1>
      <CompanyForm mode="new" action={createCompanyAction} capsules={capsuleChecklistItems(capsules)} today={todayAR()} initialPassword={generatePassword()} />
    </div>
  );
}
