import Link from "next/link";
import { aiStatus } from "@/lib/ai/studio";
import { scriptAiAvailable } from "@/lib/ai/script";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/dates";
import { publicUrl, signedUrls } from "@/lib/media";
import { repo } from "@/lib/repo";
import { CharacterForm, ClipForm, ClipPoller, DeleteClipButton, FreeProjectForm, VoiceForm } from "./forms";

const HOLIDAY = {
  title: "¡Felices fiestas!",
  idea:
    "Saludo de fin de año de Profe Veru para todas las empresas y alumnos: agradecer el año compartido, desear felices fiestas y contar que desde enero de 2027 se pueden contratar las pausas activas directamente desde la web, profeveru.com. Cálido, alegre y corto (menos de 40 segundos).",
};

const STATUS_LABEL = {
  borrador: { text: "Falta grabar la voz", className: "bg-sol/40" },
  generando: { text: "Generando…", className: "bg-turquesa/20" },
  listo: { text: "Listo", className: "bg-brand/15 text-brand" },
  error: { text: "Con error", className: "bg-durazno/40" },
} as const;

export default async function EstudioPage() {
  await requireAdmin();
  const [projects, clips, settings, capsules] = await Promise.all([
    repo.listAiProjects(),
    repo.listClips(),
    repo.getSettings(),
    repo.listCapsules(),
  ]);
  const status = aiStatus();
  const script = scriptAiAvailable();
  const clipUrls = await signedUrls(clips.map((c) => c.videoPath).filter((x): x is string => !!x));
  const usedBy = (id: string) => capsules.find((c) => c.aiProjectId === id);
  const pending = clips.filter((c) => c.status === "generando").length;
  const character = settings.characterImage ? publicUrl("thumbnails", settings.characterImage) : "/img/profe-hero.jpg";

  const tools = [
    { ok: script, label: "Guiones", by: "Claude", missing: "plantilla básica" },
    { ok: status.voice && !!settings.voiceId, label: "Tu voz", by: "ElevenLabs", missing: status.voice ? "falta cargar tu voz" : "voz de prueba del navegador" },
    { ok: status.music, label: "Música de fondo", by: "ElevenLabs", missing: "sin música" },
    { ok: status.animation, label: "Animaciones", by: "fal.ai", missing: "clips de ejemplo" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-extrabold text-brand">Estudio IA ✨</h1>
        <p className="mt-1 text-lg text-tinta/75">Creá videos animados con tu caricatura, tu voz, subtítulos y música suave.</p>
      </div>

      <section className="card flex flex-col gap-3 p-5" aria-labelledby="h-herr">
        <h2 id="h-herr" className="text-xl font-extrabold">Herramientas conectadas</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {tools.map((t) => (
            <li key={t.label} className={`rounded-2xl px-4 py-3 ${t.ok ? "bg-brand/10" : "bg-crema"}`}>
              <span className="font-extrabold">{t.ok ? "✓" : "○"} {t.label}</span>
              <span className="block text-sm text-tinta/70">{t.ok ? t.by : `Modo prueba: ${t.missing}`}</span>
            </li>
          ))}
        </ul>
        {!tools.every((t) => t.ok) && (
          <p className="text-sm text-tinta/60">Podés armar y previsualizar todo igual. Cuando se conecten las cuentas, los videos se rehacen con tu voz y animaciones reales.</p>
        )}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="h-videos">
        <h2 id="h-videos" className="text-2xl font-extrabold">Tus videos</h2>
        {projects.length === 0 && <p className="card p-6 text-center">Todavía no creaste videos. ¡Empezá abajo!</p>}
        <ul className="grid gap-3 sm:grid-cols-2">
          {projects.map((p) => {
            const s = STATUS_LABEL[p.status];
            const cap = usedBy(p.id);
            return (
              <li key={p.id}>
                <Link href={`/profe/estudio/${p.id}`} className="card flex flex-col gap-1 p-4 hover:bg-white/70">
                  <span className="text-lg font-extrabold">{p.title}</span>
                  <span className="flex flex-wrap gap-2 text-sm">
                    <span className={`rounded-full px-3 py-0.5 font-bold ${s.className}`}>{s.text}</span>
                    {p.musicPath && <span className="rounded-full bg-white px-3 py-0.5 font-bold">🎵 música</span>}
                    {settings.promoVideo === `ai:${p.id}` && <span className="rounded-full bg-sol/40 px-3 py-0.5 font-bold">🌐 en la portada</span>}
                  </span>
                  <span className="text-sm text-tinta/65">
                    {cap ? `En la cápsula “${cap.title}”` : "Sin cápsula"} · {formatDateTime(p.updatedAt)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card flex flex-col gap-4 p-5" aria-labelledby="h-nuevo">
        <h2 id="h-nuevo" className="text-2xl font-extrabold">Nuevo video</h2>
        <p className="text-tinta/75">
          Para una cápsula: entrá a la cápsula y elegí <strong>“Crear con IA”</strong>, o{" "}
          <Link href="/profe/capsulas/nueva" className="font-bold text-turquesa underline">creá una cápsula nueva</Link>.
          Para un saludo, una promo o algo libre, usá esto:
        </p>
        <FreeProjectForm holiday={HOLIDAY} />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="h-clips">
        <h2 id="h-clips" className="text-2xl font-extrabold">Biblioteca de animaciones</h2>
        <p className="text-tinta/75">Cada animación se genera una vez y se reusa en todos los videos, así no se paga dos veces.</p>
        <ClipPoller pending={pending} />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {clips.map((c) => {
            const url = c.videoPath ? clipUrls.get(c.videoPath) : null;
            return (
              <li key={c.id} className="card overflow-hidden">
                <div className="aspect-video bg-brand/10">
                  {url ? (
                    <video src={url} muted loop playsInline autoPlay className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-3xl">{c.status === "error" ? "⚠️" : "⏳"}</div>
                  )}
                </div>
                <div className="flex flex-col gap-1 p-3">
                  <span className="font-bold leading-tight">{c.label}</span>
                  {c.error && <span className="text-sm text-[#8a3a22]">{c.error}</span>}
                  <DeleteClipButton id={c.id} />
                </div>
              </li>
            );
          })}
        </ul>
        <details className="card p-5">
          <summary className="cursor-pointer text-lg font-extrabold">+ Nueva animación</summary>
          <div className="mt-4"><ClipForm /></div>
        </details>
      </section>

      <section className="card flex flex-col gap-4 p-5" aria-labelledby="h-voz">
        <h2 id="h-voz" className="text-2xl font-extrabold">Tu voz y tu personaje</h2>
        <VoiceForm hasVoice={!!settings.voiceId} connected={status.voice} />
        <hr className="border-tinta/10" />
        <div className="flex items-center gap-4">
          {character && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={character} alt="Personaje actual" className="size-20 rounded-2xl object-cover" />
          )}
          <p className="text-tinta/75">Esta imagen es la que la IA anima. Usá una caricatura de cuerpo entero, con fondo simple.</p>
        </div>
        <CharacterForm custom={!!settings.characterImage} />
      </section>
    </div>
  );
}
