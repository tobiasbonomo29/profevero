import { ScenePlayer } from "@/components/ScenePlayer";
import { buildPlayback } from "@/lib/ai/studio";
import { repo } from "@/lib/repo";
import type { Settings } from "@/lib/types";

/** Banner de la portada (ej.: saludo de fiestas con un video del Estudio IA). */
export async function Promo({ settings }: { settings: Settings }) {
  if (!settings.promoEnabled || !settings.promoTitle) return null;
  const promo = settings.promoVideo.startsWith("ai:") ? await repo.getPromoProject() : null;
  const playback = promo ? await buildPlayback(promo.project, { system: true, clips: promo.clips }) : null;
  const mp4 = !promo && /^https?:\/\//.test(settings.promoVideo) ? settings.promoVideo : null;
  return (
    <section className="mx-auto max-w-6xl px-5 pt-6">
      <div className="grid items-center gap-6 rounded-[2rem] bg-linear-to-br from-durazno/60 via-manteca/40 to-crema p-6 shadow-suave sm:p-8 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-extrabold text-brand">{settings.promoTitle}</h2>
          <p className="mt-2 text-lg text-tinta/85">{settings.promoText}</p>
        </div>
        {playback && <ScenePlayer playback={playback} title={settings.promoTitle} />}
        {mp4 && <video src={mp4} controls playsInline className="aspect-video w-full rounded-3xl bg-tinta" />}
      </div>
    </section>
  );
}
