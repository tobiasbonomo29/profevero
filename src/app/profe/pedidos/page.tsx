import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { SERVICES } from "@/lib/categories";
import { formatDate, formatDateTime } from "@/lib/dates";
import { repo } from "@/lib/repo";
import { waLink } from "@/lib/whatsapp";
import { RequestStatusButtons } from "./RequestStatusButtons";

const STATUS = {
  nuevo: { text: "Nuevo", className: "bg-sol/50" },
  contactado: { text: "Contactado", className: "bg-turquesa/20" },
  cerrado: { text: "Cerrado", className: "bg-tinta/10" },
} as const;

export default async function PedidosPage({ searchParams }: PageProps<"/profe/pedidos">) {
  await requireAdmin();
  const [requests, sp] = await Promise.all([repo.listServiceRequests(), searchParams]);
  const ver = typeof sp.ver === "string" ? sp.ver : "abiertos";
  const shown = requests.filter((r) => (ver === "abiertos" ? r.status !== "cerrado" : ver === "todos" ? true : r.status === ver));
  const chip = (active: boolean) => `whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${active ? "bg-brand text-white" : "bg-white text-brand shadow-suave"}`;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-extrabold text-brand">Pedidos presenciales</h1>
        <p className="text-lg text-tinta/75">Mindfulness, meditación y pausas en la oficina, por packs de días.</p>
      </div>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {[["abiertos", "Abiertos"], ["nuevo", "Nuevos"], ["contactado", "Contactados"], ["cerrado", "Cerrados"], ["todos", "Todos"]].map(([id, label]) => (
          <Link key={id} href={`/profe/pedidos?ver=${id}`} className={chip(ver === id)}>{label}</Link>
        ))}
      </div>
      {shown.length === 0 && <p className="card p-8 text-center text-lg">No hay pedidos acá.</p>}
      <ul className="flex flex-col gap-3">
        {shown.map((r) => {
          const svc = SERVICES[r.service];
          const text = `¡Hola ${r.name.split(" ")[0]}! Soy Veru, de Pausas Activas. Te escribo por tu consulta de ${svc.label.toLowerCase()} (${r.days} ${r.days === 1 ? "día" : "días"}).`;
          return (
            <li key={r.id} className="card flex flex-col gap-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-lg font-extrabold">{svc.icon} {svc.label} · {r.days} {r.days === 1 ? "día" : "días"}</p>
                  <p className="text-tinta/75">{r.name}{r.organization && ` · ${r.organization}`}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${STATUS[r.status].className}`}>{STATUS[r.status].text}</span>
              </div>
              {r.message && <p className="rounded-2xl bg-crema px-4 py-3">“{r.message}”</p>}
              <p className="text-sm text-tinta/65">
                {r.preferredDate && <>Fecha preferida: <strong>{formatDate(r.preferredDate)}</strong> · </>}
                Llegó el {formatDateTime(r.createdAt)}
                {r.companyId && <> · <Link href={`/profe/clientes/${r.companyId}`} className="font-bold text-turquesa underline">ya es cliente</Link></>}
              </p>
              <div className="flex flex-wrap gap-2">
                {r.phone && waLink(r.phone, text) && <a href={waLink(r.phone, text)!} target="_blank" rel="noopener" className="btn-whatsapp">WhatsApp</a>}
                {r.email && <a href={`mailto:${r.email}`} className="btn-outline">Mail</a>}
                <RequestStatusButtons id={r.id} status={r.status} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
