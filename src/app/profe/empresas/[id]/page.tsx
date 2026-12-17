import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/AccessChip";
import { CompanyForm } from "@/components/admin/CompanyForm";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { requireAdmin } from "@/lib/auth";
import { capsuleChecklistItems } from "@/lib/categories";
import { todayAR } from "@/lib/dates";
import { repo } from "@/lib/repo";
import { resetPasswordAction, updateCompanyAction } from "../../actions";

export default async function EditarEmpresaPage({ params }: PageProps<"/profe/empresas/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [company, capsules] = await Promise.all([repo.getCompanyDetail(id), repo.listCapsules()]);
  if (!company) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Link href="/profe" className="w-fit font-bold text-brand hover:underline">← Empresas</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold text-brand">{company.name}</h1>
        <StatusBadge company={company} />
      </div>
      <CompanyForm
        mode="edit"
        action={updateCompanyAction.bind(null, id)}
        capsules={capsuleChecklistItems(capsules)}
        today={todayAR()}
        initial={company}
      />
      <PasswordForm action={resetPasswordAction.bind(null, id)} />
    </div>
  );
}
