"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cloneVoice, elevenLabsAvailable } from "@/lib/ai/elevenlabs";
import {
  createFreeProject,
  createProjectFromCapsule,
  generateMusic,
  generateVoice,
  invalidateVoice,
  refreshClips,
  requestClip,
  rewriteScript,
} from "@/lib/ai/studio";
import { requireAdmin } from "@/lib/auth";
import { putMedia } from "@/lib/media";
import { repo } from "@/lib/repo";
import type { AiProject, AiScene } from "@/lib/types";
import type { FormState } from "../actions";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Algo salió mal. Probá de nuevo.");

async function load(id: string): Promise<AiProject> {
  const p = await repo.getAiProject(id);
  if (!p) throw new Error("No encontramos el proyecto.");
  return p;
}

async function save(p: AiProject) {
  const res = await repo.saveAiProject(p);
  if (!res.ok) throw new Error(res.error);
  revalidatePath(`/profe/estudio/${p.id}`);
}

export async function newFromCapsuleAction(capsuleId: string): Promise<FormState> {
  await requireAdmin();
  const capsule = await repo.getCapsule(capsuleId);
  if (!capsule) return { error: "No encontramos la cápsula." };
  let id: string;
  try {
    id = (await createProjectFromCapsule(capsule)).id;
  } catch (e) {
    return { error: errMsg(e) };
  }
  redirect(`/profe/estudio/${id}`);
}

export async function newFreeAction(_prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const title = str(form, "title");
  const idea = str(form, "idea");
  if (!title || !idea) return { error: "Poné un título y contá la idea del video." };
  let id: string;
  try {
    id = (await createFreeProject(title, idea)).id;
  } catch (e) {
    return { error: errMsg(e) };
  }
  redirect(`/profe/estudio/${id}`);
}

/** Guarda el guion editado. Si cambió el texto, hay que volver a grabar la voz. */
export async function saveScenesAction(id: string, scenesJson: string, title: string): Promise<FormState> {
  await requireAdmin();
  try {
    const p = await load(id);
    const incoming = (JSON.parse(scenesJson) as AiScene[])
      .map((s) => ({
        id: String(s.id || crypto.randomUUID()),
        text: String(s.text ?? "").trim().slice(0, 1200),
        clipId: s.clipId ? String(s.clipId) : null,
        suggestion: String(s.suggestion ?? ""),
        start: Number(s.start) || 0,
        end: Number(s.end) || 0,
      }))
      .filter((s) => s.text);
    const textChanged = incoming.map((s) => s.text).join("|") !== p.scenes.map((s) => s.text).join("|");
    const next = { ...p, title: title.trim() || p.title, scenes: textChanged ? incoming : incoming.map((s, i) => ({ ...s, start: p.scenes[i]?.start ?? 0, end: p.scenes[i]?.end ?? 0 })) };
    await save(textChanged ? invalidateVoice(next) : next);
    return { ok: true, message: textChanged ? "Guion guardado. Volvé a grabar la voz para escuchar los cambios." : "¡Guardado!" };
  } catch (e) {
    return { error: errMsg(e) };
  }
}

export async function rewriteAction(id: string): Promise<FormState> {
  await requireAdmin();
  try {
    await save(await rewriteScript(await load(id)));
    return { ok: true, message: "La IA escribió un guion nuevo." };
  } catch (e) {
    return { error: errMsg(e) };
  }
}

export async function voiceAction(id: string): Promise<FormState> {
  await requireAdmin();
  try {
    const p = await generateVoice(await load(id));
    await save(p);
    return { ok: true, message: p.simulatedVoice ? "Listo con voz de prueba. Conectá ElevenLabs para usar tu voz." : "¡Voz grabada con subtítulos!" };
  } catch (e) {
    return { error: errMsg(e) };
  }
}

export async function musicAction(id: string, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  try {
    await save(await generateMusic(await load(id), str(form, "musicPrompt")));
    return { ok: true, message: "¡Música lista!" };
  } catch (e) {
    return { error: errMsg(e) };
  }
}

export async function musicVolumeAction(id: string, volume: number): Promise<FormState> {
  await requireAdmin();
  try {
    const p = await load(id);
    await save({ ...p, musicVolume: Math.min(0.6, Math.max(0, volume)) });
    return { ok: true };
  } catch (e) {
    return { error: errMsg(e) };
  }
}

export async function removeMusicAction(id: string): Promise<FormState> {
  await requireAdmin();
  try {
    const p = await load(id);
    await save({ ...p, musicPath: null });
    return { ok: true, message: "Sacamos la música." };
  } catch (e) {
    return { error: errMsg(e) };
  }
}

export async function attachAction(id: string, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const target = str(form, "target");
  const p = await repo.getAiProject(id);
  if (!p) return { error: "No encontramos el proyecto." };
  if (p.status !== "listo") return { error: "Primero grabá la voz." };
  if (target === "portada") {
    const s = await repo.getSettings();
    await repo.saveSettings({ ...s, promoEnabled: true, promoVideo: `ai:${id}` });
    revalidatePath("/", "layout");
    return { ok: true, message: "¡Listo! Ya se ve en la portada de la web." };
  }
  const capsule = await repo.getCapsule(target);
  if (!capsule) return { error: "Elegí una cápsula." };
  const res = await repo.updateCapsule(capsule.id, { ...capsule, aiProjectId: id, videoPath: null });
  if (!res.ok) return { error: res.error };
  revalidatePath("/profe", "layout");
  return { ok: true, message: `¡Listo! “${capsule.title}” ahora usa este video.` };
}

export async function deleteProjectAction(id: string) {
  await requireAdmin();
  await repo.deleteAiProject(id);
  revalidatePath("/profe", "layout");
  redirect("/profe/estudio");
}

export async function newClipAction(_prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const label = str(form, "label");
  const prompt = str(form, "prompt");
  if (!label || !prompt) return { error: "Poné un nombre y qué tiene que hacer la profe." };
  try {
    const clip = await requestClip(label, prompt);
    const projectId = str(form, "projectId");
    const sceneId = str(form, "sceneId");
    if (projectId && sceneId) {
      const p = await load(projectId);
      await save({ ...p, scenes: p.scenes.map((s) => (s.id === sceneId ? { ...s, clipId: clip.id, suggestion: "" } : s)) });
    }
    revalidatePath("/profe/estudio", "layout");
    return { ok: true, message: clip.status === "listo" ? "Animación agregada." : "Generando la animación (tarda 1–3 minutos)…" };
  } catch (e) {
    return { error: errMsg(e) };
  }
}

export async function refreshClipsAction(): Promise<FormState> {
  await requireAdmin();
  try {
    const n = await refreshClips();
    revalidatePath("/profe/estudio", "layout");
    return { ok: true, message: n ? `${n} animación(es) lista(s).` : "" };
  } catch (e) {
    return { error: errMsg(e) };
  }
}

export async function deleteClipAction(id: string) {
  await requireAdmin();
  await repo.deleteClip(id);
  revalidatePath("/profe/estudio", "layout");
}

/** Clona la voz de la profe en ElevenLabs a partir de grabaciones. */
export async function cloneVoiceAction(_prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const settings = await repo.getSettings();
  const pasted = str(form, "voiceId");
  if (pasted) {
    await repo.saveSettings({ ...settings, voiceId: pasted });
    revalidatePath("/profe/estudio");
    return { ok: true, message: "Voz guardada." };
  }
  if (!form.get("consent")) return { error: "Confirmá que es tu voz y que autorizás usarla." };
  if (!elevenLabsAvailable()) return { error: "Primero hay que conectar ElevenLabs (ELEVENLABS_API_KEY)." };
  const files = form.getAll("samples").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { error: "Subí al menos una grabación de tu voz (1 a 2 minutos, sin ruido)." };
  if (files.some((f) => f.size > 10_000_000)) return { error: "Cada audio tiene que pesar menos de 10 MB." };
  try {
    const voiceId = await cloneVoice("Profe Veru", files);
    await repo.saveSettings({ ...settings, voiceId });
    revalidatePath("/profe/estudio");
    return { ok: true, message: "¡Tu voz quedó lista! Ya podés grabar los videos con ella." };
  } catch (e) {
    return { error: errMsg(e) };
  }
}

export async function characterImageAction(_prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const settings = await repo.getSettings();
  if (form.get("reset")) {
    await repo.saveSettings({ ...settings, characterImage: "" });
    revalidatePath("/profe/estudio");
    return { ok: true, message: "Volvimos a la caricatura de siempre." };
  }
  const file = form.get("image");
  if (!(file instanceof File) || !file.size || !file.type.startsWith("image/")) return { error: "Elegí una imagen." };
  if (file.size > 4_000_000) return { error: "La imagen tiene que pesar menos de 4 MB." };
  const path = await putMedia("thumbnails", `personaje/${crypto.randomUUID()}.${file.type.split("/")[1] ?? "png"}`, new Uint8Array(await file.arrayBuffer()), file.type);
  await repo.saveSettings({ ...settings, characterImage: path });
  revalidatePath("/profe/estudio");
  return { ok: true, message: "¡Imagen guardada! Las animaciones nuevas van a usar esta." };
}
