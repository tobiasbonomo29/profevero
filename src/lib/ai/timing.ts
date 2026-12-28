import type { AiScene, SubtitleCue } from "../types";

export interface Alignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

/** Separador entre escenas dentro del texto que se manda a la voz. */
export const SCENE_JOINER = " ";

export function narrationText(scenes: Pick<AiScene, "text">[]): string {
  return scenes.map((s) => s.text.trim()).join(SCENE_JOINER);
}

/** Tiempos estimados cuando no hay voz real (modo simulación): ~14 caracteres por segundo. */
export function estimatedAlignment(text: string): Alignment {
  const cps = 14;
  const chars = [...text];
  let t = 0.4;
  const starts: number[] = [];
  const ends: number[] = [];
  for (const ch of chars) {
    const d = /[.!?]/.test(ch) ? 0.45 : /[,;:]/.test(ch) ? 0.2 : 1 / cps;
    starts.push(t);
    t += d;
    ends.push(t);
  }
  return { characters: chars, character_start_times_seconds: starts, character_end_times_seconds: ends };
}

/** Ubica cada escena en la línea de tiempo de la voz. */
export function timeScenes<T extends AiScene>(scenes: T[], a: Alignment): T[] {
  let offset = 0;
  const total = a.character_end_times_seconds.at(-1) ?? 0;
  return scenes.map((s, i) => {
    const len = [...s.text.trim()].length;
    const first = Math.min(offset, a.characters.length - 1);
    const last = Math.min(offset + len - 1, a.characters.length - 1);
    offset += len + [...SCENE_JOINER].length;
    const start = i === 0 ? 0 : (a.character_start_times_seconds[first] ?? 0);
    const end = i === scenes.length - 1 ? total + 0.8 : (a.character_end_times_seconds[last] ?? total);
    return { ...s, start: round(start), end: round(end) };
  });
}

/** Subtítulos: frases cortas (máx. ~42 caracteres) cortando en palabras y puntuación. */
export function buildSubtitles(a: Alignment, maxChars = 42): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  let text = "";
  let start = -1;
  let lastEnd = 0;
  const flush = () => {
    const t = text.trim();
    if (t) cues.push({ start: round(start), end: round(lastEnd), text: t });
    text = "";
    start = -1;
  };
  a.characters.forEach((ch, i) => {
    if (start < 0 && ch.trim()) start = a.character_start_times_seconds[i];
    text += ch;
    lastEnd = a.character_end_times_seconds[i];
    const sentenceEnd = /[.!?]/.test(ch) && (a.characters[i + 1] ?? " ") === " ";
    const tooLong = ch === " " && text.trim().length >= maxChars - 8;
    if (sentenceEnd || tooLong) flush();
  });
  flush();
  return cues;
}

export function toVtt(cues: SubtitleCue[]): string {
  const ts = (s: number) => {
    const ms = Math.round(s * 1000);
    const h = String(Math.floor(ms / 3_600_000)).padStart(2, "0");
    const m = String(Math.floor((ms % 3_600_000) / 60_000)).padStart(2, "0");
    const sec = String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0");
    return `${h}:${m}:${sec}.${String(ms % 1000).padStart(3, "0")}`;
  };
  return `WEBVTT\n\n${cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}`).join("\n\n")}\n`;
}

const round = (n: number) => Math.round(n * 100) / 100;
