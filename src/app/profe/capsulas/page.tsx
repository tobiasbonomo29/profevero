import Link from "next/link";
import { CapsuleThumb } from "@/components/CapsuleThumb";
import { requireAdmin } from "@/lib/auth";
import { CATEGORIES, categoryById, levelLabel } from "@/lib/categories";
import { formatDateTime } from "@/lib/dates";
import { repo } from "@/lib/repo";

export default async function CapsulasPage({ searchParams }: PageProps<"/profe/capsulas">) {
  await requireAdmin();
  const [capsules, sp] = await Promise.all([repo.listCapsules(), searchParams]);
  const ver = typeof sp.ver === "string" ? sp.ver : "";
  const cat = typeof sp.categoria === "string" ? sp.categoria : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const now = new Date();
  const scheduled = (c: (typeof capsules)[number]) => new Date(c.publishAt) > now;

  const shown = capsules
    .filter((c) => (ver === "programadas" ? scheduled(c) : ver === "publicadas" ? !scheduled(c) : ver === "sin-video" ? !c.videoPath && !c.aiProjectId : true))
    .filter((c) => !cat || c.category === cat)
    .filter((c) => !q || c.title.toLowerCase().includes(q));

  const link = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(ver && { ver }), ...(cat && { categoria: cat }), ...(q && { q }), ...patch });
    [...p.entries()].forEach(([k, v]) => !v && p.delete(k));
    return `/profe/capsulas${p.size ? `?${p}` : ""}`;
  };
  const chip = (active: boolean) => `whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${active ? "bg-brand text-white" : "bg-white text-brand shadow-suave"}`;
  const nextWeek = capsules.filter((c) => scheduled(c) && new Date(c.publishAt).getTime() - now.getTime() < 7 * 86_400_000).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-brand">Cápsulas <span className="text-xl text-tinta/50">({capsules.length})</span></h1>
        <Link href="/profe/capsulas/nueva" className="btn-primary text-lg">+ Nueva cápsula</Link>
      </div>
      {sp.guardada && <p role="status" className="rounded-2xl bg-brand/10 px-4 py-3 text-lg font-bold text-brand">✓ ¡Cápsula guardada!</p>}
      <p className="rounded-2xl bg-turquesa/10 px-4 py-3 font-semibold text-tinta/80">
        🗓️ Programadas para los próximos 7 días: <strong>{nextWeek}</strong> de 10 (meta semanal).
      </p>

      <form action="/profe/capsulas" className="flex gap-2" role="search">
        {ver && <input type="hidden" name="ver" value={ver} />}
        <input name="q" defaultValue={q} placeholder="Buscar por título" className="input" aria-label="Buscar cápsulas" />
        <button className="btn-primary shrink-0">Buscar</button>
      </form>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {[["", "Todas"], ["publicadas", "Publicadas"], ["programadas", "Programadas"], ["sin-video", "Sin video"]].map(([id, label]) => (
          <Link key={id} href={link({ ver: id })} className={chip(ver === id)}>{label}</Link>
        ))}
      </div>
      <div className="-mx-5 -mt-2 flex gap-2 overflow-x-auto px-5 pb-1">
        <Link href={link({ categoria: "" })} className={chip(!cat)}>Todas las categorías</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={link({ categoria: c.id })} className={chip(cat === c.id)}>{c.icon} {c.label}</Link>
        ))}
      </div>

      {shown.length === 0 && <p className="card p-8 text-center text-lg">No hay cápsulas con este filtro.</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {shown.map((c) => (
          <li key={c.id}>
            <Link href={`/profe/capsulas/${c.id}`} className="card flex items-center gap-4 overflow-hidden p-3 pr-5 hover:bg-white/70">
              <div className="w-24 shrink-0 overflow-hidden rounded-2xl sm:w-28">
                <CapsuleThumb category={c.category} title={c.title} url={repo.thumbnailUrl(c.thumbnailPath)} className="[&>span:last-child]:text-3xl" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-extrabold">{c.title}</p>
                <p className="text-sm text-tinta/70">{categoryById(c.category)?.label} · {levelLabel(c.level)}</p>
                <p className="text-sm font-bold">
                  {scheduled(c) ? (
                    <span className="text-turquesa">🗓️ Sale el {formatDateTime(c.publishAt)}</span>
                  ) : (
                    <span className="text-brand">● Publicada</span>
                  )}
                  {c.aiProjectId ? <span className="text-tinta/60"> · ✨ IA</span> : !c.videoPath && <span className="text-[#c25b3a]"> · ⚠️ sin video</span>}
                  {c.audience !== "todos" && <span className="text-tinta/60"> · {c.audience === "empresas" ? "solo empresas" : "solo particulares"}</span>}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
