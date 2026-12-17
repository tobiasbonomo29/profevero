import Link from "next/link";
import { CapsuleThumb } from "@/components/CapsuleThumb";
import { requireAdmin } from "@/lib/auth";
import { categoryById } from "@/lib/categories";
import { repo } from "@/lib/repo";

export default async function CapsulasPage({ searchParams }: PageProps<"/profe/capsulas">) {
  await requireAdmin();
  const [capsules, { guardada }] = await Promise.all([repo.listCapsules(), searchParams]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-brand">Cápsulas</h1>
        <Link href="/profe/capsulas/nueva" className="btn-primary text-lg">+ Nueva cápsula</Link>
      </div>
      {guardada && <p role="status" className="rounded-2xl bg-brand/10 px-4 py-3 text-lg font-bold text-brand">✓ ¡Cápsula guardada!</p>}
      {capsules.length === 0 && (
        <p className="card p-8 text-center text-lg">Todavía no cargaste cápsulas. Tocá “Nueva cápsula” para subir la primera.</p>
      )}
      <ul className="grid gap-4 sm:grid-cols-2">
        {capsules.map((c) => (
          <li key={c.id}>
            <Link href={`/profe/capsulas/${c.id}`} className="card flex items-center gap-4 overflow-hidden p-3 pr-5 hover:bg-white/70">
              <div className="w-28 shrink-0 overflow-hidden rounded-2xl">
                <CapsuleThumb category={c.category} title={c.title} url={repo.thumbnailUrl(c.thumbnailPath)} className="[&>span:last-child]:text-3xl" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-extrabold">{c.title}</p>
                <p className="text-sm text-tinta/70">{categoryById(c.category)?.label} · {c.durationMinutes} min</p>
                <p className="text-sm font-bold text-turquesa">
                  {c.companyIds.length === 0 ? "Sin asignar" : `La ven ${c.companyIds.length} ${c.companyIds.length === 1 ? "empresa" : "empresas"}`}
                  {!c.videoPath && " · ⚠️ falta el video"}
                </p>
              </div>
              <span className="font-bold text-brand">Editar</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
