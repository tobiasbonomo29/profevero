import Link from "next/link";
import { notFound } from "next/navigation";
import { aiStatus, buildPlayback } from "@/lib/ai/studio";
import { scriptAiAvailable } from "@/lib/ai/script";
import { requireAdmin } from "@/lib/auth";
import { signedUrls } from "@/lib/media";
import { repo } from "@/lib/repo";
import { StudioEditor } from "./StudioEditor";

// Grabar la voz o la música puede tardar: damos hasta 5 minutos a las acciones de esta página.
export const maxDuration = 300;

export default async function EditorPage({ params }: PageProps<"/profe/estudio/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [project, clips, capsules, settings] = await Promise.all([
    repo.getAiProject(id),
    repo.listClips(),
    repo.listCapsules(),
    repo.getSettings(),
  ]);
  if (!project) notFound();
  const ready = clips.filter((c) => c.status === "listo");
  const [playback, urls] = await Promise.all([
    project.status === "listo" ? buildPlayback(project, { clips }) : null,
    signedUrls(ready.map((c) => c.videoPath).filter((x): x is string => !!x)),
  ]);
  const status = aiStatus();

  return (
    <div className="flex flex-col gap-5">
      <Link href="/profe/estudio" className="font-bold text-turquesa">← Estudio IA</Link>
      <StudioEditor
        project={project}
        playback={playback}
        clips={ready.map((c) => ({ id: c.id, label: c.label, url: c.videoPath ? (urls.get(c.videoPath) ?? null) : null }))}
        pendingClips={clips.filter((c) => c.status === "generando").length}
        capsules={capsules.map((c) => ({ id: c.id, title: c.title, linked: c.aiProjectId === project.id }))}
        inPromo={settings.promoVideo === `ai:${project.id}`}
        tools={{ script: scriptAiAvailable(), voice: status.voice && !!settings.voiceId, music: status.music, animation: status.animation }}
      />
    </div>
  );
}
