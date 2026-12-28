import Link from "next/link";
import { CompanyForm } from "@/components/admin/CompanyForm";
import { requireAdmin } from "@/lib/auth";
import { todayAR } from "@/lib/dates";
import { generatePassword } from "@/lib/password";
import { repo } from "@/lib/repo";
import { createCompanyAction } from "../../actions";

export default async function NuevoClientePage() {
  await requireAdmin();
  const plans = await repo.listPlans();
  return (
    <div className="flex flex-col gap-6">
      <Link href="/profe/clientes" className="w-fit font-bold text-brand hover:underline">← Clientes</Link>
      <h1 className="text-3xl font-extrabold text-brand">Nuevo cliente</h1>
      <CompanyForm mode="new" action={createCompanyAction} plans={plans} today={todayAR()} initialPassword={generatePassword()} />
    </div>
  );
}
