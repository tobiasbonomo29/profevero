import Link from "next/link";
import { StatusBadge } from "@/components/AccessChip";
import { ExtendButtons } from "@/components/admin/ExtendButton";
import { requireAdmin } from "@/lib/auth";
import { accessInfo, daysLeftLabel, formatDate, type AccessStatus } from "@/lib/dates";
import { repo } from "@/lib/repo";

const ESTADOS: { id: AccessStatus | ""; label: string }[] = [
  { id: "", label: "Todos" },
  { id: "activa", label: "Activos" },
  { id: "por_vencer", label: "Por vencer" },
  { id: "vencida", label: "Vencidos" },
  { id: "sin_activar", label: "Sin pagar" },
];

export default async function ClientesPage({ searchParams }: PageProps<"/profe/clientes">) {
  await requireAdmin();
  const [companies, sp] = await Promise.all([repo.listCompanies(), searchParams]);
  const tipo = typeof sp.tipo === "string" ? sp.tipo : "";
  const estado = typeof sp.estado === "string" ? sp.estado : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const order: Record<AccessStatus, number> = { por_vencer: 0, vencida: 1, sin_activar: 2, pendiente: 3, activa: 4 };

  const shown = companies
    .filter((c) => !tipo || c.kind === tipo)
    .filter((c) => !estado || accessInfo(c).status === estado)
    .filter((c) => !q || `${c.name} ${c.email ?? ""} ${c.contactName}`.toLowerCase().includes(q))
    .sort((a, b) => order[accessInfo(a).status] - order[accessInfo(b).status] || (a.accessEnd ?? "").localeCompare(b.accessEnd ?? ""));

  const link = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(tipo && { tipo }), ...(estado && { estado }), ...(q && { q }), ...patch });
    [...p.entries()].forEach(([k, v]) => !v && p.delete(k));
    return `/profe/clientes${p.size ? `?${p}` : ""}`;
  };
  const chip = (active: boolean) => `whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${active ? "bg-brand text-white" : "bg-white text-brand shadow-suave"}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-brand">Clientes</h1>
        <Link href="/profe/clientes/nuevo" className="btn-primary text-lg">+ Nuevo cliente</Link>
      </div>

      <form action="/profe/clientes" className="flex gap-2" role="search">
        {tipo && <input type="hidden" name="tipo" value={tipo} />}
        {estado && <input type="hidden" name="estado" value={estado} />}
        <input name="q" defaultValue={q} placeholder="Buscar por nombre o email" className="input" aria-label="Buscar clientes" />
        <button className="btn-primary shrink-0">Buscar</button>
      </form>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {[["", "Todos"], ["empresa", "🏢 Empresas"], ["particular", "🙋 Particulares"]].map(([id, label]) => (
          <Link key={id} href={link({ tipo: id })} className={chip(tipo === id)}>{label}</Link>
        ))}
      </div>
      <div className="-mx-5 -mt-2 flex gap-2 overflow-x-auto px-5 pb-1">
        {ESTADOS.map((e) => (
          <Link key={e.id} href={link({ estado: e.id })} className={chip(estado === e.id)}>{e.label}</Link>
        ))}
      </div>

      {shown.length === 0 && <p className="card p-8 text-center text-lg">No hay clientes con este filtro.</p>}

      <ul className="flex flex-col gap-3">
        {shown.map((c) => {
          const info = accessInfo(c);
          return (
            <li key={c.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <Link href={`/profe/clientes/${c.id}`} className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span aria-hidden>{c.kind === "empresa" ? "🏢" : "🙋"}</span>
                  <h2 className="text-xl font-extrabold">{c.name}</h2>
                  <StatusBadge company={c} />
                </div>
                <p className="mt-1">
                  {c.accessEnd ? (
                    <>
                      {info.status === "vencida" ? "Venció el " : "Vence el "}
                      <strong>{formatDate(c.accessEnd, { year: true })}</strong>
                      {info.hasAccess && <span className="text-tinta/70"> · {daysLeftLabel(info.daysLeft)}</span>}
                    </>
                  ) : (
                    <span className="text-tinta/70">Todavía no pagó el primer mes</span>
                  )}
                </p>
                <p className="text-sm text-tinta/65">
                  {c.planName ?? "Sin plan"} · 👀 {c.viewsThisMonth} pausas este mes{c.email && ` · ${c.email}`}
                </p>
              </Link>
              <div className="sm:w-56">
                <ExtendButtons companyId={c.id} compact />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
