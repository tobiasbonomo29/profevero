"use client";
import { useActionState, useState, useTransition } from "react";
import { Notice } from "@/components/admin/Notice";
import { ScenePlayer } from "@/components/ScenePlayer";
import { SubmitButton } from "@/components/SubmitButton";
import type { AiPlayback, AiProject, AiScene } from "@/lib/types";
import type { FormState } from "../../actions";
import {
  attachAction,
  deleteProjectAction,
  musicAction,
  musicVolumeAction,
  removeMusicAction,
  rewriteAction,
  saveScenesAction,
  voiceAction,
} from "../actions";
import { ClipForm, ClipPoller } from "../forms";

type ClipOption = { id: string; label: string; url: string | null };

export function StudioEditor({ project, playback, clips, pendingClips, capsules, inPromo, tools }: {
  project: AiProject;
  playback: AiPlayback | null;
  clips: ClipOption[];
  pendingClips: number;
  capsules: { id: string; title: string; linked: boolean }[];
  inPromo: boolean;
  tools: { script: boolean; voice: boolean; music: boolean; animation: boolean };
}) {
  const [title, setTitle] = useState(project.title);
  const [scenes, setScenes] = useState<AiScene[]>(project.scenes);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<FormState | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const [volume, setVolume] = useState(project.musicVolume);
  const [clipFor, setClipFor] = useState<string | null>(null);
  const [musicState, musicFormAction] = useActionState(musicAction.bind(null, project.id), null);
  const [attachState, attachFormAction] = useActionState(attachAction.bind(null, project.id), null);

  const words = scenes.reduce((n, s) => n + s.text.split(/\s+/).filter(Boolean).length, 0);
  const seconds = Math.round(words / 2.4);

  const run = (key: string, fn: () => Promise<FormState>) => {
    setBusy(key);
    setMsg(null);
    start(async () => {
      const res = await fn();
      setMsg(res);
      if (res.ok && key === "save") setDirty(false);
      setBusy(null);
    });
  };
  const edit = (i: number, patch: Partial<AiScene>) => {
    setScenes((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setDirty(true);
  };
  const move = (i: number, d: number) => {
    setScenes((s) => {
      const next = [...s];
      const [x] = next.splice(i, 1);
      next.splice(i + d, 0, x);
      return next;
    });
    setDirty(true);
  };
  const save = () => saveScenesAction(project.id, JSON.stringify(scenes), title);

  const clipName = (id: string | null) => clips.find((c) => c.id === id)?.label;

  return (
    <div className="flex flex-col gap-6">
      <input
        aria-label="Título del video"
        value={title}
        onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
        className="w-full rounded-2xl bg-transparent text-3xl font-extrabold text-brand outline-none focus:bg-white/60 focus:px-3"
      />

      {/* 1. Vista previa */}
      <section className="flex flex-col gap-3" aria-label="Vista previa">
        {playback ? (
          <>
            <ScenePlayer playback={{ ...playback, musicVolume: volume }} title={title} />
            {playback.simulatedVoice && (
              <p className="rounded-2xl bg-sol/30 px-4 py-3 text-sm font-bold">
                🔈 Vista previa con voz de prueba del navegador. {tools.voice ? "Tocá “Grabar voz” para usar la tuya." : "Con ElevenLabs conectado y tu voz cargada, se escucha tu voz."}
              </p>
            )}
            {dirty && <p className="rounded-2xl bg-durazno/30 px-4 py-3 text-sm font-bold">Tenés cambios sin guardar: la vista previa todavía muestra la versión anterior.</p>}
          </>
        ) : (
          <div className="card grid aspect-video place-items-center p-6 text-center">
            <p className="text-lg font-bold text-tinta/70">Revisá el guion y tocá <strong>“Grabar voz”</strong> para ver el video.</p>
          </div>
        )}
      </section>

      <Notice state={msg} />

      <div className="sticky top-2 z-10 flex flex-wrap gap-2 rounded-3xl bg-crema/95 p-2 shadow-suave backdrop-blur">
        <button type="button" className="btn-soft" disabled={!!busy || !dirty} onClick={() => run("save", save)}>
          {busy === "save" ? "Guardando…" : dirty ? "💾 Guardar" : "✓ Guardado"}
        </button>
        <button
          type="button"
          className="btn-primary"
          disabled={!!busy}
          onClick={() => run("voice", async () => {
            if (dirty) {
              const r = await save();
              if (r.error) return r;
              setDirty(false);
            }
            return voiceAction(project.id);
          })}
        >
          {busy === "voice" ? "Grabando la voz…" : project.status === "listo" && !dirty ? "🎙️ Volver a grabar voz" : "🎙️ Grabar voz"}
        </button>
        <button
          type="button"
          className="btn-outline"
          disabled={!!busy}
          onClick={() => confirm("La IA va a escribir un guion nuevo y se pierde el actual. ¿Seguimos?") && run("rewrite", async () => {
            const r = await rewriteAction(project.id);
            location.reload();
            return r;
          })}
        >
          {busy === "rewrite" ? "Escribiendo…" : "✨ Reescribir con IA"}
        </button>
      </div>

      {/* 2. Guion */}
      <section className="flex flex-col gap-3" aria-labelledby="h-guion">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="h-guion" className="text-2xl font-extrabold">Guion y escenas</h2>
          <span className={`text-sm font-bold ${seconds > 150 ? "text-[#8a3a22]" : "text-tinta/60"}`}>
            ≈ {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} min {seconds > 150 && "· un poco largo"}
          </span>
        </div>
        {!tools.script && <p className="text-sm text-tinta/60">Guion de plantilla: con Claude conectado, la IA lo escribe a partir de la cápsula.</p>}
        <ol className="flex flex-col gap-3">
          {scenes.map((s, i) => (
            <li key={s.id} className="card flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-brand">Escena {i + 1}</span>
                <span className="flex gap-1">
                  <button type="button" aria-label="Subir escena" className="rounded-full px-3 py-1 font-bold hover:bg-brand/10 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" aria-label="Bajar escena" className="rounded-full px-3 py-1 font-bold hover:bg-brand/10 disabled:opacity-30" disabled={i === scenes.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button type="button" aria-label="Borrar escena" className="rounded-full px-3 py-1 font-bold text-[#8a3a22] hover:bg-durazno/30" onClick={() => { setScenes((x) => x.filter((_, j) => j !== i)); setDirty(true); }}>✕</button>
                </span>
              </div>
              <label className="sr-only" htmlFor={`t-${s.id}`}>Lo que dice la profe en la escena {i + 1}</label>
              <textarea id={`t-${s.id}`} rows={3} className="input" value={s.text} onChange={(e) => edit(i, { text: e.target.value })} />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="label shrink-0" htmlFor={`c-${s.id}`}>Animación</label>
                <select id={`c-${s.id}`} className="input" value={s.clipId ?? ""} onChange={(e) => edit(i, { clipId: e.target.value || null })}>
                  <option value="">— Caricatura quieta —</option>
                  {clips.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </div>
              {s.clipId && clipName(s.clipId) === undefined && <p className="text-sm text-tinta/60">⏳ La animación de esta escena se está generando.</p>}
              {s.suggestion && !s.clipId && (
                <p className="text-sm text-tinta/70">💡 La IA sugiere una animación: <em>{s.suggestion}</em></p>
              )}
              {clipFor === s.id ? (
                <div className="rounded-2xl bg-crema p-4">
                  <ClipForm projectId={project.id} sceneId={s.id} defaults={{ label: s.suggestion.slice(0, 40), prompt: s.suggestion }} onDone={() => location.reload()} />
                  <button type="button" className="mt-2 text-sm font-bold underline" onClick={() => setClipFor(null)}>Cancelar</button>
                </div>
              ) : (
                <button type="button" className="self-start text-sm font-bold text-turquesa underline" onClick={() => setClipFor(s.id)}>
                  🎬 Generar una animación nueva para esta escena{!tools.animation && " (ejemplo)"}
                </button>
              )}
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="btn-soft self-start"
          onClick={() => { setScenes((x) => [...x, { id: crypto.randomUUID(), text: "", clipId: null, suggestion: "", start: 0, end: 0 }]); setDirty(true); }}
        >
          + Agregar escena
        </button>
        <ClipPoller pending={pendingClips} />
      </section>

      {/* 3. Música */}
      <section className="card flex flex-col gap-3 p-5" aria-labelledby="h-musica">
        <h2 id="h-musica" className="text-2xl font-extrabold">🎵 Música de fondo</h2>
        <label className="label" htmlFor="vol">Volumen de la música: {Math.round(volume * 100)}%</label>
        <input
          id="vol"
          type="range"
          min={0}
          max={0.4}
          step={0.02}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          onPointerUp={() => musicVolumeAction(project.id, volume)}
          onKeyUp={() => musicVolumeAction(project.id, volume)}
          className="accent-brand"
        />
        <form action={musicFormAction} className="flex flex-col gap-3">
          <label className="label" htmlFor="musicPrompt">Estilo de la música (en inglés funciona mejor)</label>
          <textarea id="musicPrompt" name="musicPrompt" rows={2} className="input" defaultValue={project.musicPrompt} />
          <Notice state={musicState} />
          <div className="flex flex-wrap gap-3">
            <SubmitButton pendingText="Componiendo… (hasta 1 minuto)">{project.musicPath ? "Crear otra música" : "Crear música"}</SubmitButton>
            {project.musicPath && (
              <button type="button" className="btn-outline" onClick={() => run("music-off", () => removeMusicAction(project.id))}>Sacar la música</button>
            )}
          </div>
          {!tools.music && <p className="text-sm text-tinta/60">Para crear música hay que conectar ElevenLabs.</p>}
        </form>
      </section>

      {/* 4. Publicar */}
      <section className="card flex flex-col gap-3 p-5" aria-labelledby="h-usar">
        <h2 id="h-usar" className="text-2xl font-extrabold">¿Dónde se ve este video?</h2>
        {capsules.filter((c) => c.linked).map((c) => <p key={c.id} className="font-bold text-brand">✓ En la cápsula “{c.title}”</p>)}
        {inPromo && <p className="font-bold text-brand">✓ En la portada de la web</p>}
        <form action={attachFormAction} className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="target">Usar en</label>
          <select id="target" name="target" className="input" defaultValue="">
            <option value="" disabled>Elegí dónde usarlo…</option>
            <option value="portada">🌐 Portada de la web (saludo o promo)</option>
            {capsules.map((c) => <option key={c.id} value={c.id}>Cápsula: {c.title}</option>)}
          </select>
          <SubmitButton pendingText="Guardando…" className="btn-primary shrink-0">Usar acá</SubmitButton>
        </form>
        <Notice state={attachState} />
        {project.status !== "listo" && <p className="text-sm text-tinta/60">Primero grabá la voz.</p>}
      </section>

      <form action={deleteProjectAction.bind(null, project.id)} onSubmit={(e) => { if (!confirm("¿Borrar este video? Las cápsulas que lo usan quedan sin video.")) e.preventDefault(); }}>
        <button className="text-sm font-bold text-[#8a3a22] underline">Borrar este video</button>
      </form>
    </div>
  );
}
