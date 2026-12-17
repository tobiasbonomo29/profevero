import Link from "next/link";
import { AccessChip } from "@/components/AccessChip";
import { CapsuleCard } from "@/components/CapsuleCard";
import { ExpiredScreen } from "@/components/ExpiredScreen";
import { ExpiryWarning } from "@/components/ExpiryWarning";
import { ProfeAvatar } from "@/components/ProfeAvatar";
import { requireCompanyUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import { accessInfo } from "@/lib/dates";
import { repo } from "@/lib/repo";
import { whatsappHref } from "@/lib/whatsapp";

export default async function InicioPage({ searchParams }: PageProps<"/">) {
  const user = await requireCompanyUser();
  const [company, settings] = await Promise.all([repo.getOwnCompany(user.companyId), repo.getSettings()]);
  if (!company) return <p className="text-center">No encontramos tu empresa. Escribile a la profe.</p>;

  const wa = whatsappHref(settings.whatsappNumber, company.name);
  if (!accessInfo(company).hasAccess) return <ExpiredScreen company={company} whatsappHref={wa} />;

  const [capsules, viewedIds] = await Promise.all([
    repo.listCompanyCapsules(user.companyId),
    repo.listViewedCapsuleIds(user.userId),
  ]);
  const viewed = new Set(viewedIds);
  const { categoria } = await searchParams;
  const selected = typeof categoria === "string" ? categoria : null;
  const shown = selected ? capsules.filter((c) => c.category === selected) : capsules;
  const available = new Set(capsules.map((c) => c.category));
  const viewedCount = capsules.filter((c) => viewed.has(c.id)).length;

  return (
    <div className="flex flex-col gap-7">
      <section className="flex flex-col gap-5 rounded-[2rem] bg-brand p-6 text-white shadow-suave sm:flex-row sm:items-center sm:p-8">
        <ProfeAvatar size={88} className="ring-manteca" />
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold sm:text-3xl">¡Hola, equipo de {company.name}!</h1>
          <p className="mt-1 text-white/85">
            Elegí una cápsula, pausá unos minutos y volvé con más energía.
            {capsules.length > 0 && ` Ya vieron ${viewedCount} de ${capsules.length}.`}
          </p>
          <div className="mt-4 [&>span]:bg-white [&>span]:text-brand">
            <AccessChip company={company} />
          </div>
        </div>
      </section>

      <ExpiryWarning company={company} whatsappHref={wa} />

      <nav aria-label="Filtrar por categoría" className="-mx-5 overflow-x-auto px-5">
        <ul className="flex w-max gap-2 pb-1">
          <li><FilterChip href="/" active={!selected} label="Todas" /></li>
          {CATEGORIES.filter((c) => available.has(c.id)).map((c) => (
            <li key={c.id}>
              <FilterChip href={`/?categoria=${c.id}`} active={selected === c.id} label={c.label} />
            </li>
          ))}
        </ul>
      </nav>

      {shown.length === 0 ? (
        <p className="card p-8 text-center text-lg text-tinta/75">
          {capsules.length === 0
            ? "Todavía no hay cápsulas asignadas. ¡Pronto vas a tener novedades!"
            : "No hay cápsulas en esta categoría."}
        </p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c) => (
            <li key={c.id} className="flex">
              <CapsuleCard capsule={c} thumbUrl={repo.thumbnailUrl(c.thumbnailPath)} viewed={viewed.has(c.id)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`block whitespace-nowrap rounded-full px-4 py-2 font-bold transition ${
        active ? "bg-brand text-white" : "bg-white text-brand shadow-suave hover:bg-brand/10"
      }`}
    >
      {label}
    </Link>
  );
}
