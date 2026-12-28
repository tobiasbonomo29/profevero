import "server-only";
import { headers } from "next/headers";
import { readMedia, putMedia, signedUrls } from "../media";
import { repo } from "../repo";
import { SAMPLE_VIDEO } from "../repo/demo-data";
import type { AiPlayback, AiProject, AiScene, AnimationClip, Capsule } from "../types";
import { animationAvailable, checkAnimation, requestAnimation } from "./animation";
import { composeMusic, elevenLabsAvailable, speak } from "./elevenlabs";
import { writeScript } from "./script";
import { buildSubtitles, estimatedAlignment, narrationText, timeScenes } from "./timing";

/*
 * Estudio IA: arma un video a partir de una cápsula.
 *   guion (Claude) → voz clonada de la profe con tiempos (ElevenLabs) → subtítulos
 *   → música instrumental bajita (ElevenLabs) → animaciones de la caricatura (fal.ai).
 * El video no se "renderiza" a un MP4: el reproductor sincroniza voz, música, clips
 * y subtítulos en vivo. Así no hace falta un servidor de edición y cualquier cambio
 * (un texto, la música, un clip) se aplica al instante.
 */

const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

export const DEFAULT_MUSIC_PROMPT =
  "Soft, calm and warm instrumental background music for a short office stretching break. Gentle acoustic guitar and light piano, slow tempo, relaxing, no vocals, no drums.";

export function aiStatus() {
  return { voice: elevenLabsAvailable(), music: elevenLabsAvailable(), animation: animationAvailable() };
}

function blankProject(title: string, brief: string): AiProject {
  return {
    id: uid(),
    title,
    brief,
    scenes: [],
    voicePath: null,
    voiceDuration: 0,
    subtitles: [],
    musicPath: null,
    musicPrompt: DEFAULT_MUSIC_PROMPT,
    musicVolume: 0.12,
    simulatedVoice: false,
    status: "borrador",
    error: null,
    createdAt: now(),
    updatedAt: now(),
  };
}

async function scenesFromScript(input: Parameters<typeof writeScript>[0]): Promise<AiScene[]> {
  const draft = await writeScript(input);
  const ids = new Set(input.clips.map((c) => c.id));
  return draft.map((d) => ({
    id: uid(),
    text: d.text.trim(),
    clipId: ids.has(d.clip) ? d.clip : null,
    suggestion: ids.has(d.clip) ? "" : d.clip,
    start: 0,
    end: 0,
  }));
}

async function readyClips() {
  return (await repo.listClips()).filter((c) => c.status === "listo");
}

export async function createProjectFromCapsule(capsule: Capsule): Promise<AiProject> {
  const clips = await readyClips();
  const project = blankProject(capsule.title, `${capsule.description}\n\n${capsule.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`);
  project.scenes = await scenesFromScript({
    title: capsule.title,
    description: capsule.description,
    steps: capsule.steps,
    durationMinutes: capsule.durationMinutes,
    clips: clips.map((c) => ({ id: c.id, label: c.label })),
  });
  await repo.saveAiProject(project);
  const res = await repo.updateCapsule(capsule.id, { ...capsule, aiProjectId: project.id });
  if (!res.ok) throw new Error(res.error);
  return project;
}

export async function createFreeProject(title: string, idea: string): Promise<AiProject> {
  const clips = await readyClips();
  const project = blankProject(title, idea);
  const lines = idea
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  project.scenes = await scenesFromScript({
    title,
    description: lines[0] ?? title,
    steps: lines.slice(1),
    durationMinutes: 1,
    clips: clips.map((c) => ({ id: c.id, label: c.label })),
  });
  await repo.saveAiProject(project);
  return project;
}

export async function rewriteScript(project: AiProject): Promise<AiProject> {
  const clips = await readyClips();
  const [first, ...rest] = project.brief.split("\n").filter((l) => l.trim());
  const scenes = await scenesFromScript({
    title: project.title,
    description: first ?? project.title,
    steps: rest.map((l) => l.replace(/^\d+\.\s*/, "")),
    durationMinutes: 2,
    clips: clips.map((c) => ({ id: c.id, label: c.label })),
  });
  return invalidateVoice({ ...project, scenes });
}

/** Cambiar el texto obliga a volver a grabar la voz. */
export function invalidateVoice(project: AiProject): AiProject {
  return { ...project, voicePath: null, voiceDuration: 0, subtitles: [], simulatedVoice: false, status: "borrador", error: null };
}

/** Graba la voz (o la simula) y calcula escenas y subtítulos. */
export async function generateVoice(project: AiProject): Promise<AiProject> {
  const text = narrationText(project.scenes);
  if (!text.trim()) throw new Error("El guion está vacío.");
  const settings = await repo.getSettings();
  if (elevenLabsAvailable() && settings.voiceId) {
    const { audio, alignment } = await speak(settings.voiceId, text);
    const voicePath = await putMedia("videos", `ai/projects/${project.id}/voz-${Date.now()}.mp3`, audio, "audio/mpeg");
    const scenes = timeScenes(project.scenes, alignment);
    return {
      ...project,
      scenes,
      voicePath,
      voiceDuration: alignment.character_end_times_seconds.at(-1) ?? 0,
      subtitles: buildSubtitles(alignment),
      simulatedVoice: false,
      status: "listo",
      error: null,
    };
  }
  // Simulación: tiempos estimados y voz del navegador, para probar el armado sin gastar.
  const alignment = estimatedAlignment(text);
  return {
    ...project,
    scenes: timeScenes(project.scenes, alignment),
    voicePath: null,
    voiceDuration: alignment.character_end_times_seconds.at(-1) ?? 0,
    subtitles: buildSubtitles(alignment),
    simulatedVoice: true,
    status: "listo",
    error: null,
  };
}

export async function generateMusic(project: AiProject, prompt: string): Promise<AiProject> {
  if (!elevenLabsAvailable()) throw new Error("Para crear música conectá ElevenLabs (ELEVENLABS_API_KEY).");
  const seconds = Math.max(30, Math.ceil(project.voiceDuration || 120) + 4);
  const audio = await composeMusic(prompt || DEFAULT_MUSIC_PROMPT, seconds);
  const musicPath = await putMedia("videos", `ai/projects/${project.id}/musica-${Date.now()}.mp3`, audio, "audio/mpeg");
  return { ...project, musicPath, musicPrompt: prompt || DEFAULT_MUSIC_PROMPT };
}

async function characterImage(): Promise<{ bytes: Uint8Array; type: string }> {
  const settings = await repo.getSettings();
  if (settings.characterImage) {
    const img = await readMedia("thumbnails", settings.characterImage);
    if (img) return img;
  }
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const res = await fetch(`${origin}/img/profe-hero.jpg`);
  return { bytes: new Uint8Array(await res.arrayBuffer()), type: "image/jpeg" };
}

/** Pide una animación nueva para la biblioteca. Sin fal.ai, queda un clip de ejemplo. */
export async function requestClip(label: string, prompt: string): Promise<AnimationClip> {
  const clip: AnimationClip = {
    id: `clip-${uid().slice(0, 8)}`,
    label,
    prompt,
    videoPath: null,
    status: "generando",
    requestId: null,
    error: null,
    createdAt: now(),
  };
  if (!animationAvailable()) {
    Object.assign(clip, { videoPath: SAMPLE_VIDEO, status: "listo", label: `${label} (ejemplo: conectá fal.ai para animar de verdad)` });
  } else {
    clip.requestId = await requestAnimation(await characterImage(), prompt);
  }
  await repo.saveClip(clip);
  return clip;
}

/** Revisa los clips que se están generando y guarda los terminados. */
export async function refreshClips(): Promise<number> {
  const pending = (await repo.listClips()).filter((c) => c.status === "generando" && c.requestId);
  let done = 0;
  for (const clip of pending) {
    const state = await checkAnimation(clip.requestId!);
    if (state.status === "generando") continue;
    if (state.status === "error") {
      await repo.saveClip({ ...clip, status: "error", error: state.error });
      continue;
    }
    const res = await fetch(state.url);
    const bytes = new Uint8Array(await res.arrayBuffer());
    const videoPath = await putMedia("videos", `ai/clips/${clip.id}.mp4`, bytes, "video/mp4");
    await repo.saveClip({ ...clip, videoPath, status: "listo", error: null });
    done++;
  }
  return done;
}

/** Arma los links firmados para reproducir (solo llamar con acceso ya verificado). */
export async function buildPlayback(
  project: AiProject,
  opts: { system?: boolean; clips?: AnimationClip[] } = {},
): Promise<AiPlayback> {
  const clipIds = [...new Set(project.scenes.map((s) => s.clipId).filter((x): x is string => !!x))];
  const clips = opts.clips ?? (await repo.getClipsByIds(clipIds));
  const refs = [project.voicePath, project.musicPath, ...clips.map((c) => c.videoPath)].filter((x): x is string => !!x);
  const urls = await signedUrls(refs, { system: opts.system });
  const clipUrl = (id: string | null) => {
    const path = clips.find((c) => c.id === id)?.videoPath;
    return path ? (urls.get(path) ?? null) : null;
  };
  return {
    voiceUrl: project.voicePath ? (urls.get(project.voicePath) ?? null) : null,
    musicUrl: project.musicPath ? (urls.get(project.musicPath) ?? null) : null,
    musicVolume: project.musicVolume,
    duration: project.voiceDuration,
    scenes: project.scenes.map((s) => ({ start: s.start, end: s.end, text: s.text, clipUrl: clipUrl(s.clipId) })),
    subtitles: project.subtitles,
    simulatedVoice: project.simulatedVoice,
  };
}
