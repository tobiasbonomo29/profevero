"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Notice } from "@/components/admin/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import type { FormState } from "../actions";
import {
  characterImageAction,
  cloneVoiceAction,
  deleteClipAction,
  newClipAction,
  newFreeAction,
  refreshClipsAction,
} from "./actions";

export function VoiceForm({ hasVoice, connected }: { hasVoice: boolean; connected: boolean }) {
  const [state, action] = useActionState(cloneVoiceAction, null);
  const [manual, setManual] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-tinta/80">
        {hasVoice ? "✓ Tu voz ya está cargada. Si querés, podés reemplazarla." : "Grabá 1 o 2 minutos hablando tranquila, como en una pausa, en un lugar sin ruido. Subí ese audio y la IA aprende tu voz."}
      </p>
      {!manual ? (
        <>
          <label className="label" htmlFor="samples">Audios de tu voz (mp3, m4a o wav)</label>
          <input id="samples" name="samples" type="file" accept="audio/*" multiple className="input" disabled={!connected} />
          <label className="flex items-start gap-3 text-tinta/80">
            <input type="checkbox" name="consent" className="mt-1 size-5 accent-brand" />
            <span>Es mi voz y autorizo usarla para crear los videos de Profe Veru.</span>
          </label>
          {!connected && <p className="text-sm font-bold text-[#8a3a22]">Falta conectar ElevenLabs para clonar la voz. Mientras tanto, los videos usan una voz de prueba.</p>}
        </>
      ) : (
        <>
          <label className="label" htmlFor="voiceId">ID de la voz en ElevenLabs</label>
          <input id="voiceId" name="voiceId" className="input" placeholder="Ej.: 21m00Tcm4TlvDq8ikWAM" />
        </>
      )}
      <Notice state={state} />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingText="Aprendiendo tu voz…">{manual ? "Guardar ID" : "Cargar mi voz"}</SubmitButton>
        <button type="button" className="text-sm font-bold text-turquesa underline" onClick={() => setManual(!manual)}>
          {manual ? "Prefiero subir audios" : "Ya tengo la voz en ElevenLabs"}
        </button>
      </div>
    </form>
  );
}

export function CharacterForm({ custom }: { custom: boolean }) {
  const [state, action] = useActionState(characterImageAction, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="label" htmlFor="image">Imagen del personaje que se anima</label>
      <input id="image" name="image" type="file" accept="image/png,image/jpeg,image/webp" className="input" />
      <Notice state={state} />
      <div className="flex flex-wrap gap-3">
        <SubmitButton pendingText="Subiendo…">Usar esta imagen</SubmitButton>
        {custom && (
          <button name="reset" value="1" className="btn-soft">Volver a la caricatura original</button>
        )}
      </div>
    </form>
  );
}

export function FreeProjectForm({ holiday }: { holiday: { title: string; idea: string } }) {
  const [state, action] = useActionState(newFreeAction, null);
  const [title, setTitle] = useState("");
  const [idea, setIdea] = useState("");
  return (
    <form action={action} className="flex flex-col gap-3">
      <button
        type="button"
        className="self-start rounded-full bg-sol/40 px-4 py-2 text-sm font-bold"
        onClick={() => {
          setTitle(holiday.title);
          setIdea(holiday.idea);
        }}
      >
        🎄 Usar la idea del saludo de fiestas
      </button>
      <label className="label" htmlFor="title">Título</label>
      <input id="title" name="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej.: Pausa para empezar la semana" />
      <label className="label" htmlFor="idea">¿Qué querés contar?</label>
      <textarea id="idea" name="idea" rows={4} className="input" value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Contalo como se lo dirías a alguien. La IA escribe el guion con tu estilo." />
      <Notice state={state} />
      <SubmitButton pendingText="Escribiendo el guion…">✨ Crear video</SubmitButton>
    </form>
  );
}

export function ClipForm({ projectId, sceneId, defaults, onDone }: {
  projectId?: string;
  sceneId?: string;
  defaults?: { label?: string; prompt?: string };
  onDone?: () => void;
}) {
  const [state, action] = useActionState(newClipAction, null);
  useEffect(() => {
    if (state?.ok) onDone?.();
  }, [state, onDone]);
  return (
    <form action={action} className="flex flex-col gap-3">
      {projectId && <input type="hidden" name="projectId" value={projectId} />}
      {sceneId && <input type="hidden" name="sceneId" value={sceneId} />}
      <label className="label">Nombre corto
        <input name="label" className="input mt-1" defaultValue={defaults?.label} placeholder="Ej.: Gira los hombros" />
      </label>
      <label className="label">¿Qué hace la profe en la animación?
        <textarea name="prompt" rows={3} className="input mt-1" defaultValue={defaults?.prompt} placeholder="Ej.: The cartoon teacher slowly rolls her shoulders backwards, smiling, in an office." />
      </label>
      <p className="text-sm text-tinta/60">Cada animación dura 5 segundos y se repite mientras habla. Cuesta unos USD 0,35; se guarda en la biblioteca para reusarla.</p>
      <Notice state={state} />
      <SubmitButton pendingText="Pidiendo la animación…">🎬 Generar animación</SubmitButton>
    </form>
  );
}

/** Revisa cada 15 s si terminaron las animaciones que se están generando. */
export function ClipPoller({ pending }: { pending: number }) {
  const router = useRouter();
  const [msg, setMsg] = useState<FormState | null>(null);
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(async () => {
      const res = await refreshClipsAction();
      if (res.message || res.error) setMsg(res);
      router.refresh();
    }, 15_000);
    return () => clearInterval(t);
  }, [pending, router]);
  if (!pending && !msg) return null;
  return (
    <div className="flex flex-col gap-2">
      {pending > 0 && <p className="rounded-2xl bg-sol/30 px-4 py-3 font-bold">⏳ Generando {pending} animación(es). Esto se actualiza solo.</p>}
      <Notice state={msg} />
    </div>
  );
}

export function DeleteClipButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="text-sm font-bold text-[#8a3a22] underline"
      onClick={() => confirm("¿Borrar esta animación? Los videos que la usan quedan sin imagen en esa parte.") && start(() => deleteClipAction(id))}
    >
      {pending ? "Borrando…" : "Borrar"}
    </button>
  );
}
