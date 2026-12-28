import Link from "next/link";
import { AccessChip } from "@/components/AccessChip";
import { CapsuleCard } from "@/components/CapsuleCard";
import { ExpiredScreen } from "@/components/ExpiredScreen";
import { ExpiryWarning } from "@/components/ExpiryWarning";
import { ProfeAvatar } from "@/components/ProfeAvatar";
import { requireCompanyUser } from "@/lib/auth";
import { CATEGORIES, LEVELS, levelLabel } from "@/lib/categories";
import { accessInfo } from "@/lib/dates";
import { getGateway } from "@/lib/payments";
import { repo } from "@/lib/repo";
import { whatsappHref } from "@/lib/whatsapp";

const PAGE = 24;

export default async function PausasPage({ searchParams }: PageProps<"/pausas">) {
  const user = await requireCompanyUser();
  const [company, settings] = await Promise.all([repo.getOwnCompany(user.companyId), repo.getSettings()]);
  if (!company) return <p className="text-center">No encontramos tu cuenta. Escribile a la profe.</p>;

  const wa = whatsappHref(settings.whatsappNumber, company.name);
  const canPay = !!getGateway();
  if (!accessInfo(company).hasAccess) return <ExpiredScreen company={company} whatsappHref={wa} canPayOnline={canPay} />;

  const [capsules, viewedIds, usage] = await Promise.all([
    repo.listVisibleCapsules(user.companyId),
    repo.listViewedCapsuleIds(user.companyId),
    repo.getUsageReport(user.companyId),
  ]);
  const viewed = new Set(viewedIds);
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
  const categoria = one(sp.categoria);
  const nivel = one(sp.nivel);
  const q = one(sp.q).trim().toLowerCase();
  const limit = Math.max(PAGE, Number(one(sp.n)) || PAGE);

  const shown = capsules.filter(
    (c) =>
      (!categoria || c.category === categoria) &&
      (!nivel || c.level === nivel) &&
      (!q || `${c.title} ${c.description}`.toLowerCase().includes(q)),
  );
  const available = new Set(capsules.map((c) => c.category));
  const isEmpresa = company.kind === "empresa";
  const levels = LEVELS.filter((l) => capsules.some((c) => c.level === l.id));

  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(categoria && { categoria }), ...(nivel && { nivel }), ...(q && { q }), ...patch });
    [...p.entries()].forEach(([k, v]) => !v && p.delete(k));
    const s = p.toString();
    return s ? `/pausas?${s}` : "/pausas";
  };

  return (
    <div className="flex flex-col gap-7">
      <section className="flex flex-col gap-5 rounded-[2rem] bg-brand p-6 text-white shadow-suave sm:flex-row sm:items-center sm:p-8">
        <ProfeAvatar size={88} className="ring-manteca" />
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold sm:text-3xl">
            {isEmpresa ? `¡Hola, equipo de ${company.name}!` : `¡Hola, ${company.name.split(" ")[0]}!`}
          </h1>
          <p className="mt-1 text-white/85">
            Elegí una cápsula, pausá unos minutos y volvé con más energía.
            {usage.thisMonth > 0 &&
              ` Este mes ${isEmpresa ? "hicieron" : "hiciste"} ${usage.thisMonth} ${usage.thisMonth === 1 ? "pausa" : "pausas"}. ¡Bien ahí!`}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 [&>span]:bg-white [&>span]:text-brand">
            <AccessChip company={company} />
            {!isEmpresa && company.level && (
              <span className="rounded-2xl px-4 py-1.5 text-sm font-bold">Nivel {levelLabel(company.level).toLowerCase()}</span>
            )}
          </div>
        </div>
      </section>

      <ExpiryWarning company={company} whatsappHref={wa} canPayOnline={canPay} />

      <form action="/pausas" className="flex gap-2" role="search">
        {categoria && <input type="hidden" name="categoria" value={categoria} />}
        {nivel && <input type="hidden" name="nivel" value={nivel} />}
        <label htmlFor="q" className="sr-only">Buscar cápsulas</label>
        <input id="q" name="q" defaultValue={q} placeholder="Buscar: cuello, espalda, respiración…" className="input" />
        <button className="btn-primary shrink-0">Buscar</button>
      </form>

      <nav aria-label="Filtrar por categoría" className="-mx-5 overflow-x-auto px-5">
        <ul className="flex w-max gap-2 pb-1">
          <li><FilterChip href={href({ categoria: "", n: "" })} active={!categoria} label="Todas" /></li>
          {CATEGORIES.filter((c) => available.has(c.id)).map((c) => (
            <li key={c.id}>
              <FilterChip href={href({ categoria: c.id, n: "" })} active={categoria === c.id} label={`${c.icon} ${c.label}`} />
            </li>
          ))}
        </ul>
      </nav>

      {levels.length > 1 && (
        <nav aria-label="Filtrar por nivel" className="-mt-4 flex flex-wrap gap-2">
          <FilterChip small href={href({ nivel: "", n: "" })} active={!nivel} label="Todos los niveles" />
          {levels.map((l) => (
            <FilterChip small key={l.id} href={href({ nivel: l.id, n: "" })} active={nivel === l.id} label={l.label} />
          ))}
        </nav>
      )}

      {shown.length === 0 ? (
        <p className="card p-8 text-center text-lg text-tinta/75">
          {capsules.length === 0
            ? "Todavía no hay cápsulas. ¡Pronto vas a tener novedades!"
            : q
              ? `No encontramos cápsulas con “${q}”.`
              : "No hay cápsulas con este filtro."}
        </p>
      ) : (
        <>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.slice(0, limit).map((c) => (
              <li key={c.id} className="flex">
                <CapsuleCard capsule={c} thumbUrl={repo.thumbnailUrl(c.thumbnailPath)} viewed={viewed.has(c.id)} showLevel={!isEmpresa} />
              </li>
            ))}
          </ul>
          {shown.length > limit && (
            <Link href={href({ n: String(limit + PAGE) })} scroll={false} className="btn-soft mx-auto text-lg">
              Ver más cápsulas ({shown.length - limit})
            </Link>
          )}
        </>
      )}
    </div>
  );
}

function FilterChip({ href, active, label, small = false }: { href: string; active: boolean; label: string; small?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`block whitespace-nowrap rounded-full font-bold transition ${small ? "px-3 py-1.5 text-sm" : "px-4 py-2"} ${
        active ? "bg-brand text-white" : "bg-white text-brand shadow-suave hover:bg-brand/10"
      }`}
    >
      {label}
    </Link>
  );
}
