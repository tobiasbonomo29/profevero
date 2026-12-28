import Link from "next/link";
import { notFound } from "next/navigation";
import { CapsuleCard } from "@/components/CapsuleCard";
import { ExpiredScreen } from "@/components/ExpiredScreen";
import { ExpiryWarning } from "@/components/ExpiryWarning";
import { ProfeAvatar } from "@/components/ProfeAvatar";
import { ScenePlayer } from "@/components/ScenePlayer";
import { SubmitButton } from "@/components/SubmitButton";
import { buildPlayback } from "@/lib/ai/studio";
import { requireCompanyUser } from "@/lib/auth";
import { categoryById, levelLabel } from "@/lib/categories";
import { accessInfo } from "@/lib/dates";
import { signedUrl } from "@/lib/media";
import { getGateway } from "@/lib/payments";
import { repo } from "@/lib/repo";
import { whatsappHref } from "@/lib/whatsapp";
import { markViewed } from "../../actions";

export default async function CapsulaPage({ params }: PageProps<"/pausas/[id]">) {
  const { id } = await params;
  const user = await requireCompanyUser();
  const [company, settings] = await Promise.all([repo.getOwnCompany(user.companyId), repo.getSettings()]);
  if (!company) notFound();

  const wa = whatsappHref(settings.whatsappNumber, company.name);
  const canPay = !!getGateway();
  // Primero el vencimiento: si no hay acceso, no se lee la cápsula ni se genera ningún link.
  if (!accessInfo(company).hasAccess) return <ExpiredScreen company={company} whatsappHref={wa} canPayOnline={canPay} />;

  const capsule = await repo.getVisibleCapsule(user.companyId, id);
  if (!capsule) notFound();

  const [project, videoUrl, viewedIds, all] = await Promise.all([
    repo.getVisibleAiProject(user.companyId, capsule),
    capsule.aiProjectId ? null : signedUrl(capsule.videoPath),
    repo.listViewedCapsuleIds(user.companyId),
    repo.listVisibleCapsules(user.companyId),
  ]);
  const playback = project && project.status === "listo" ? await buildPlayback(project) : null;
  const viewed = new Set(viewedIds);
  const others = all.filter((c) => c.id !== capsule.id);
  const related = [...others.filter((c) => c.category === capsule.category), ...others.filter((c) => c.category !== capsule.category)].slice(0, 3);
  const isEmpresa = company.kind === "empresa";

  return (
    <div className="flex flex-col gap-7">
      <Link href="/pausas" className="w-fit font-bold text-brand hover:underline">← Volver a las cápsulas</Link>
      <ExpiryWarning company={company} whatsappHref={wa} canPayOnline={canPay} />

      <div className="grid gap-7 lg:grid-cols-[1fr_340px]">
        <article className="flex flex-col gap-6">
          {playback ? (
            <ScenePlayer playback={playback} title={capsule.title} />
          ) : (
            <div className="overflow-hidden rounded-3xl bg-tinta shadow-suave">
              {videoUrl ? (
                <video key={videoUrl} src={videoUrl} controls playsInline preload="metadata" controlsList="nodownload" className="aspect-video w-full" />
              ) : (
                <div className="flex aspect-video items-center justify-center p-6 text-center font-semibold text-white/80">
                  Este video todavía no está disponible.
                </div>
              )}
            </div>
          )}
          <div>
            <p className="font-bold text-turquesa">
              {categoryById(capsule.category)?.label} · {capsule.durationMinutes} min
              {capsule.level && <span className="text-tinta/55"> · {levelLabel(capsule.level)}</span>}
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-brand">{capsule.title}</h1>
          </div>
          <section className="card p-6">
            <h2 className="text-lg font-extrabold">¿Para qué sirve?</h2>
            <p className="mt-2 text-lg leading-relaxed text-tinta/85">{capsule.description}</p>
          </section>
          {capsule.steps.length > 0 && (
            <section className="card p-6">
              <h2 className="text-lg font-extrabold">Paso a paso</h2>
              <ol className="mt-4 flex flex-col gap-3">
                {capsule.steps.map((step, i) => (
                  <li key={i} className="flex gap-3 text-lg">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-durazno/40 font-extrabold text-brand">{i + 1}</span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <form action={markViewed.bind(null, capsule.id)} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SubmitButton className="btn-primary w-full text-lg sm:w-fit" pendingText="Guardando…">
              {viewed.has(capsule.id) ? "La hice otra vez ✓" : "Marcar como hecha"}
            </SubmitButton>
            {viewed.has(capsule.id) && <p className="font-bold text-brand">¡Ya la {isEmpresa ? "hicieron" : "hiciste"}! Bien ahí. 💪</p>}
          </form>
        </article>

        <aside className="flex flex-col gap-5">
          <div className="card flex items-center gap-4 p-5">
            <ProfeAvatar size={64} />
            <p className="font-semibold text-tinta/85">
              “Hacelo a tu ritmo. Lo importante es moverse un ratito cada día.”
              <span className="mt-1 block text-sm font-extrabold text-turquesa">Profe Veru</span>
            </p>
          </div>
          {related.length > 0 && (
            <>
              <h2 className="text-lg font-extrabold">También te puede servir</h2>
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
                {related.map((c) => (
                  <li key={c.id} className="flex">
                    <CapsuleCard capsule={c} thumbUrl={repo.thumbnailUrl(c.thumbnailPath)} viewed={viewed.has(c.id)} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
