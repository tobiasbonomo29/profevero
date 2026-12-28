import Link from "next/link";
import { StatusBadge } from "@/components/AccessChip";
import { ExtendButtons } from "@/components/admin/ExtendButton";
import { requireAdmin } from "@/lib/auth";
import { accessInfo, daysLeftLabel, formatDate, formatMoney } from "@/lib/dates";
import { repo } from "@/lib/repo";
import { waLink } from "@/lib/whatsapp";

export default async function ResumenPage() {
  await requireAdmin();
  const [stats, companies, requests] = await Promise.all([repo.getDashboard(), repo.listCompanies(), repo.listServiceRequests()]);
  const expiring = companies
    .filter((c) => accessInfo(c).status === "por_vencer")
    .sort((a, b) => (a.accessEnd ?? "").localeCompare(b.accessEnd ?? ""));
  const newReqs = requests.filter((r) => r.status === "nuevo");
  const diff = stats.revenueThisMonth - stats.revenueLastMonth;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold text-brand">Resumen</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Clientes activos" value={String(stats.activeClients)} href="/profe/clientes" />
        <Tile label="Cobrado este mes" value={formatMoney(stats.revenueThisMonth)} hint={stats.revenueLastMonth ? `${diff >= 0 ? "+" : ""}${formatMoney(diff)} vs. mes pasado` : undefined} href="/profe/pagos" />
        <Tile label="Pausas hechas este mes" value={String(stats.pausesThisMonth)} />
        <Tile label="Pedidos nuevos" value={String(stats.newRequests)} href="/profe/pedidos" warn={stats.newRequests > 0} />
      </div>

      <div className="flex flex-wrap gap-2 text-sm font-bold">
        <Link href="/profe/clientes?estado=por_vencer" className="chip bg-manteca/45 px-3 py-1.5 text-sm text-tinta">⏳ {stats.expiringSoon} por vencer</Link>
        <Link href="/profe/clientes?estado=vencida" className="chip bg-durazno/40 px-3 py-1.5 text-sm text-[#8a3a22]">⛔ {stats.expired} vencidos</Link>
        <Link href="/profe/clientes?estado=sin_activar" className="chip bg-tinta/10 px-3 py-1.5 text-sm text-tinta/70">💤 {stats.pendingActivation} sin pagar</Link>
        <Link href="/profe/capsulas?ver=programadas" className="chip bg-turquesa/15 px-3 py-1.5 text-sm text-turquesa">🗓️ {stats.scheduledCapsules} cápsulas programadas</Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/profe/clientes/nuevo" className="btn-primary text-lg">+ Nuevo cliente</Link>
        <Link href="/profe/capsulas/nueva" className="btn-soft text-lg">+ Nueva cápsula</Link>
        <Link href="/profe/estudio" className="btn-soft text-lg">✨ Crear video con IA</Link>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-extrabold">Vencen pronto</h2>
        {expiring.length === 0 ? (
          <p className="card p-5 text-tinta/70">Nadie vence en los próximos 15 días. 🎉</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {expiring.map((c) => {
              const info = accessInfo(c);
              const reminder = c.phone
                ? waLink(c.phone, `¡Hola${c.contactName ? ` ${c.contactName.split(" ")[0]}` : ""}! Te escribe Veru. Tu acceso a las pausas activas vence el ${formatDate(c.accessEnd!)}. Podés renovarlo desde profeveru.com → Mi cuenta, o avisame y te paso los datos. ¡Gracias!`)
                : null;
              return (
                <li key={c.id} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/profe/clientes/${c.id}`} className="text-lg font-extrabold hover:underline">{c.name}</Link>
                      <StatusBadge company={c} />
                    </div>
                    <p className="text-tinta/75">Vence el {formatDate(c.accessEnd!)} · {daysLeftLabel(info.daysLeft)}</p>
                  </div>
                  <div className="grid gap-2 sm:w-56">
                    {reminder && <a href={reminder} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">Recordarle por WhatsApp</a>}
                    <ExtendButtons companyId={c.id} compact />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {newReqs.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-extrabold">Pedidos presenciales nuevos</h2>
          <ul className="flex flex-col gap-3">
            {newReqs.slice(0, 3).map((r) => (
              <li key={r.id} className="card p-5">
                <p className="font-extrabold">{r.organization || r.name} · {r.days} {r.days === 1 ? "día" : "días"}</p>
                <p className="text-tinta/70">{r.message || "Sin mensaje"}</p>
              </li>
            ))}
          </ul>
          <Link href="/profe/pedidos" className="font-bold text-brand hover:underline">Ver todos los pedidos →</Link>
        </section>
      )}
    </div>
  );
}

function Tile({ label, value, hint, href, warn }: { label: string; value: string; hint?: string; href?: string; warn?: boolean }) {
  const body = (
    <>
      <p className="text-sm font-bold text-tinta/65">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold sm:text-3xl ${warn ? "text-[#c25b3a]" : "text-brand"}`}>{value}</p>
      {hint && <p className="mt-1 text-xs font-bold text-tinta/55">{hint}</p>}
    </>
  );
  return href ? <Link href={href} className="card p-4 hover:bg-white/70">{body}</Link> : <div className="card p-4">{body}</div>;
}
