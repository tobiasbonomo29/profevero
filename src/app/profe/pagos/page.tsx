import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatMoney, monthKey } from "@/lib/dates";
import { getGateway } from "@/lib/payments";
import { repo } from "@/lib/repo";

const STATUS = {
  aprobado: { text: "Aprobado", className: "bg-brand/15 text-brand" },
  pendiente: { text: "Pendiente", className: "bg-sol/40" },
  rechazado: { text: "Rechazado", className: "bg-durazno/40 text-[#8a3a22]" },
} as const;
const PROVIDER = { nave: "Nave · Galicia", demo: "Online (demo)", manual: "Manual" } as const;

export default async function PagosPage({ searchParams }: PageProps<"/profe/pagos">) {
  await requireAdmin();
  const [payments, sp] = await Promise.all([repo.listPayments(), searchParams]);
  const ver = typeof sp.ver === "string" ? sp.ver : "";
  const shown = payments.filter((p) => !ver || p.status === ver);
  const now = new Date();
  const thisMonth = monthKey(now);
  const approved = payments.filter((p) => p.status === "aprobado");
  const monthTotal = approved.filter((p) => monthKey(new Date(p.paidAt ?? p.createdAt)) === thisMonth).reduce((n, p) => n + p.amountArs, 0);
  const gateway = getGateway();
  const chip = (active: boolean) => `whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${active ? "bg-brand text-white" : "bg-white text-brand shadow-suave"}`;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-extrabold text-brand">Pagos</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm font-bold text-tinta/60">Cobrado este mes</p>
          <p className="text-3xl font-extrabold text-brand">{formatMoney(monthTotal)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-bold text-tinta/60">Pagos pendientes</p>
          <p className="text-3xl font-extrabold">{payments.filter((p) => p.status === "pendiente").length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm font-bold text-tinta/60">Cobro online</p>
          <p className="text-lg font-extrabold">{gateway ? (gateway.id === "nave" ? "✓ Nave (Galicia)" : "Simulado (demo)") : "Sin conectar"}</p>
        </div>
      </div>
      <p className="text-tinta/70">¿Te pagaron por transferencia o en efectivo? Cargalo desde la ficha del <Link href="/profe/clientes" className="font-bold text-turquesa underline">cliente</Link> y el acceso se extiende solo.</p>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {[["", "Todos"], ["aprobado", "Aprobados"], ["pendiente", "Pendientes"], ["rechazado", "Rechazados"]].map(([id, label]) => (
          <Link key={id} href={id ? `/profe/pagos?ver=${id}` : "/profe/pagos"} className={chip(ver === id)}>{label}</Link>
        ))}
      </div>
      {shown.length === 0 && <p className="card p-8 text-center text-lg">No hay pagos con este filtro.</p>}
      <ul className="flex flex-col gap-2">
        {shown.map((p) => (
          <li key={p.id}>
            <Link href={`/profe/clientes/${p.companyId}`} className="card flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-white/70">
              <span className="min-w-0">
                <span className="block truncate text-lg font-extrabold">{p.companyName}</span>
                <span className="text-sm text-tinta/65">
                  {p.planName ?? "Sin plan"} · {p.months} {p.months === 1 ? "mes" : "meses"} · {PROVIDER[p.provider]} · {formatDateTime(p.paidAt ?? p.createdAt)}
                </span>
                {p.note && <span className="block text-sm text-tinta/60">“{p.note}”</span>}
              </span>
              <span className="flex items-center gap-3">
                <span className="text-lg font-extrabold">{formatMoney(p.amountArs)}</span>
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${STATUS[p.status].className}`}>{STATUS[p.status].text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
