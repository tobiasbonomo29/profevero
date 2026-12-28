import "server-only";
import type { Alignment } from "./timing";

/*
 * ElevenLabs: voz clonada de la profe (con tiempos para subtítulos) y música de fondo.
 * Credencial: ELEVENLABS_API_KEY. Modelo de voz: ELEVENLABS_TTS_MODEL (por defecto eleven_multilingual_v2).
 */

const BASE = "https://api.elevenlabs.io/v1";
const key = () => process.env.ELEVENLABS_API_KEY ?? "";

export function elevenLabsAvailable(): boolean {
  return !!key();
}

async function check(res: Response, what: string) {
  if (res.ok) return;
  let detail = "";
  try {
    const body = (await res.json()) as { detail?: { message?: string } | string };
    detail = typeof body.detail === "string" ? body.detail : (body.detail?.message ?? "");
  } catch {}
  throw new Error(`ElevenLabs no pudo ${what} (${res.status})${detail ? `: ${detail}` : ""}.`);
}

/** Clona la voz a partir de grabaciones de la profe (1 a 3 audios limpios de 1–2 minutos). */
export async function cloneVoice(name: string, files: File[]): Promise<string> {
  const form = new FormData();
  form.set("name", name);
  form.set("description", "Voz de la Profe Veru para las cápsulas de pausas activas");
  form.set("remove_background_noise", "true");
  files.forEach((f) => form.append("files", f, f.name));
  const res = await fetch(`${BASE}/voices/add`, { method: "POST", headers: { "xi-api-key": key() }, body: form });
  await check(res, "clonar la voz");
  const data = (await res.json()) as { voice_id: string };
  return data.voice_id;
}

/** Locución con la voz clonada + tiempos de cada letra (para subtítulos y escenas). */
export async function speak(voiceId: string, text: string): Promise<{ audio: Uint8Array; alignment: Alignment }> {
  const res = await fetch(`${BASE}/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key(), "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      model_id: process.env.ELEVENLABS_TTS_MODEL || "eleven_multilingual_v2",
      voice_settings: { stability: 0.5, similarity_boost: 0.85, style: 0.2, use_speaker_boost: true, speed: 0.95 },
    }),
  });
  await check(res, "generar la voz");
  const data = (await res.json()) as { audio_base64: string; alignment: Alignment | null };
  if (!data.alignment) throw new Error("ElevenLabs no devolvió los tiempos de la voz.");
  return { audio: Uint8Array.from(Buffer.from(data.audio_base64, "base64")), alignment: data.alignment };
}

/** Música instrumental para el fondo. */
export async function composeMusic(prompt: string, seconds: number): Promise<Uint8Array> {
  const res = await fetch(`${BASE}/music?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key(), "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt,
      music_length_ms: Math.min(600_000, Math.max(10_000, Math.round(seconds * 1000))),
      force_instrumental: true,
    }),
  });
  await check(res, "componer la música");
  return new Uint8Array(await res.arrayBuffer());
}
