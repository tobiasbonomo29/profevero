import Link from "next/link";
import { StatusBadge } from "@/components/AccessChip";
import { ExtendButton } from "@/components/admin/ExtendButton";
import { requireAdmin } from "@/lib/auth";
import { accessInfo, daysLeftLabel, formatDate } from "@/lib/dates";
import { repo } from "@/lib/repo";

export default async function EmpresasPage() {
  await requireAdmin();
  const companies = await repo.listCompanies();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-brand">Empresas</h1>
        <Link href="/profe/empresas/nueva" className="btn-primary text-lg">+ Nueva empresa</Link>
      </div>

      {companies.length === 0 && (
        <p className="card p-8 text-center text-lg">Todavía no cargaste empresas. Tocá “Nueva empresa” para empezar.</p>
      )}

      <ul className="flex flex-col gap-4">
        {companies.map((c) => {
          const info = accessInfo(c);
          return (
            <li key={c.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold">{c.name}</h2>
                  <StatusBadge company={c} />
                </div>
                <p className="mt-1 text-lg">
                  {info.status === "vencida" ? "Venció el " : "Vence el "}
                  <strong>{formatDate(c.accessEnd, { year: true })}</strong>
                  {info.hasAccess && <span className="text-tinta/70"> · {daysLeftLabel(info.daysLeft)}</span>}
                </p>
                <p className="mt-1 text-tinta/75">
                  👀 Su equipo vio <strong>{c.viewedCount}</strong> de {c.assignedCount} cápsulas
                </p>
                {c.email && <p className="mt-0.5 text-sm text-tinta/60">{c.email}</p>}
              </div>
              <div className="grid gap-2 sm:w-52">
                <ExtendButton companyId={c.id} />
                <Link href={`/profe/empresas/${c.id}`} className="btn-soft text-lg">Editar</Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
