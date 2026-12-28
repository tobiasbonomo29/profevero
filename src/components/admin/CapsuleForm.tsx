"use client";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { deleteCapsuleAction, type FormState } from "@/app/profe/actions";
import { AUDIENCES, CATEGORIES, LEVELS } from "@/lib/categories";
import { addDays } from "@/lib/dates";
import type { Capsule } from "@/lib/types";
import { uploadThumbnail, uploadVideo } from "@/lib/video/upload";
import { Notice } from "./Notice";

type Action = (prev: FormState | null, form: FormData) => Promise<FormState>;
type Mode = "ai" | "file" | "url";

const TZ = "America/Argentina/Buenos_Aires";
function arParts(iso: string) {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  return { date, time };
}

export function CapsuleForm({
  action,
  initial,
  canUpload,
  today,
  projects,
}: {
  action: Action;
  initial?: Capsule;
  canUpload: boolean;
  today: string;
  projects: { id: string; title: string; ready: boolean }[];
}) {
  const hasStoredVideo = !!initial?.videoPath && !/^https?:/.test(initial.videoPath);
  const [mode, setMode] = useState<Mode>(
    initial?.aiProjectId ? "ai" : initial?.videoPath ? (hasStoredVideo ? "file" : "url") : "ai",
  );
  const [uploading, setUploading] = useState<string | null>(null);
  const start = initial ? arParts(initial.publishAt) : { date: today, time: "08:00" };
  const [pubDate, setPubDate] = useState(start.date);
  const [pubTime, setPubTime] = useState(start.time);

  const [state, formAction, pending] = useActionState(async (prev: FormState | null, form: FormData) => {
    try {
      if (mode !== "ai") form.set("aiProjectId", "");
      if (mode === "ai") form.set("videoPath", "");
      const video = form.get("videoFile");
      if (mode === "file" && video instanceof File && video.size > 0) {
        setUploading("Subiendo el video… puede tardar unos minutos, no cierres esta página.");
        form.set("videoPath", await uploadVideo(video));
      } else if (mode === "file") {
        form.set("videoPath", hasStoredVideo ? initial!.videoPath! : "");
      }
      const thumb = form.get("thumbFile");
      if (thumb instanceof File && thumb.size > 0) {
        setUploading("Subiendo la imagen…");
        form.set("thumbnailPath", await uploadThumbnail(thumb));
      }
    } catch (e) {
      setUploading(null);
      return { error: e instanceof Error ? e.message : "No se pudo subir el archivo." };
    }
    form.delete("videoFile");
    form.delete("thumbFile");
    setUploading(null);
    return action(prev, form);
  }, null);

  const busy = pending || !!uploading;
  const nextMonday = addDays(today, ((8 - new Date(`${today}T12:00:00Z`).getUTCDay()) % 7) || 7);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">1. Datos de la cápsula</h2>
        <div>
          <label htmlFor="title" className="label text-base">Título</label>
          <input id="title" name="title" required defaultValue={initial?.title} className="input text-lg" placeholder="Ej.: Cuello liviano en 2 minutos" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="label text-base">Categoría</label>
            <select id="category" name="category" required defaultValue={initial?.category ?? ""} className="input text-lg">
              <option value="" disabled>Elegí una…</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="durationMinutes" className="label text-base">Duración (min)</label>
            <input id="durationMinutes" name="durationMinutes" type="number" min={1} max={60} required defaultValue={initial?.durationMinutes ?? 2} className="input text-lg" />
          </div>
          <div>
            <label htmlFor="level" className="label text-base">Nivel</label>
            <select id="level" name="level" defaultValue={initial?.level ?? ""} className="input text-lg">
              <option value="">Todos los niveles</option>
              {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </select>
            <p className="mt-1 text-sm text-tinta/60">Los particulares ven su nivel y los anteriores. Las empresas ven todo.</p>
          </div>
          <div>
            <label htmlFor="audience" className="label text-base">¿Para quién?</label>
            <select id="audience" name="audience" defaultValue={initial?.audience ?? "todos"} className="input text-lg">
              {AUDIENCES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="description" className="label text-base">¿Para qué sirve?</label>
          <textarea id="description" name="description" rows={3} defaultValue={initial?.description} className="input text-lg" placeholder="Para soltar la tensión del cuello después de muchas horas frente a la compu." />
        </div>
        <div>
          <label htmlFor="steps" className="label text-base">Pasos (uno por renglón)</label>
          <textarea id="steps" name="steps" rows={6} defaultValue={initial?.steps.join("\n")} className="input text-lg" placeholder={"Sentate derecho.\nLlevá la oreja hacia el hombro.\nRespirá 3 veces."} />
          <p className="mt-1 text-sm text-tinta/60">Con estos pasos la IA escribe el guion del video.</p>
        </div>
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">2. El video</h2>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["ai", "✨ Con IA"],
              ["file", "Subir archivo"],
              ["url", "Pegar link"],
            ] as const
          ).map(([m, label]) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={`btn px-2 text-base ${mode === m ? "bg-brand text-white" : "bg-brand/10 text-brand"}`}>
              {label}
            </button>
          ))}
        </div>
        {mode === "ai" && (
          <div className="flex flex-col gap-3">
            <p className="text-tinta/75">
              El Estudio IA arma el video con tu voz, subtítulos, música suave y tu caricatura animada.
            </p>
            {projects.length > 0 && (
              <div>
                <label htmlFor="aiProjectId" className="label text-base">Usar un video ya hecho</label>
                <select id="aiProjectId" name="aiProjectId" defaultValue={initial?.aiProjectId ?? ""} className="input text-lg">
                  <option value="">— Crear uno nuevo al guardar —</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}{p.ready ? "" : " (borrador)"}</option>
                  ))}
                </select>
              </div>
            )}
            {initial?.aiProjectId && (
              <Link href={`/profe/estudio/${initial.aiProjectId}`} className="btn-soft w-fit">Abrir en el Estudio IA →</Link>
            )}
          </div>
        )}
        {mode === "file" && (
          <div>
            <label htmlFor="videoFile" className="label text-base">
              {hasStoredVideo ? "Ya tiene un video. Elegí otro solo si querés cambiarlo." : "Elegí el video (MP4)"}
            </label>
            <input id="videoFile" name="videoFile" type="file" accept="video/mp4,video/*" disabled={!canUpload} className="input text-base file:mr-3 file:rounded-xl file:border-0 file:bg-brand/10 file:px-3 file:py-2 file:font-bold file:text-brand" />
            {!canUpload && <p className="mt-1 text-sm text-tinta/60">En la demo no se suben archivos: usá “Con IA” o “Pegar link”.</p>}
          </div>
        )}
        {mode === "url" && (
          <div>
            <label htmlFor="videoPath" className="label text-base">Link del video (MP4)</label>
            <input id="videoPath" name="videoPath" type="url" defaultValue={initial?.videoPath && !hasStoredVideo ? initial.videoPath : ""} placeholder="https://…/mi-video.mp4" className="input text-lg" />
          </div>
        )}
        <div>
          <label htmlFor="thumbFile" className="label text-base">Imagen de portada (opcional)</label>
          <input id="thumbFile" name="thumbFile" type="file" accept="image/*" disabled={!canUpload} className="input text-base file:mr-3 file:rounded-xl file:border-0 file:bg-brand/10 file:px-3 file:py-2 file:font-bold file:text-brand" />
          <input type="hidden" name="thumbnailPath" defaultValue={initial?.thumbnailPath ?? ""} />
          <p className="mt-1 text-sm text-tinta/60">Si no subís una, se usa un dibujo de colores según la categoría.</p>
        </div>
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">3. ¿Cuándo sale?</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="publishDate" className="label text-base">Día</label>
            <input id="publishDate" name="publishDate" type="date" value={pubDate} onChange={(e) => setPubDate(e.target.value)} className="input text-lg" />
          </div>
          <div>
            <label htmlFor="publishTime" className="label text-base">Hora</label>
            <input id="publishTime" name="publishTime" type="time" value={pubTime} onChange={(e) => setPubTime(e.target.value)} className="input text-lg" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { setPubDate(today); setPubTime(arParts(new Date().toISOString()).time); }} className="btn-soft py-2">Ahora</button>
          <button type="button" onClick={() => { setPubDate(addDays(today, 1)); setPubTime("08:00"); }} className="btn-soft py-2">Mañana 8 h</button>
          <button type="button" onClick={() => { setPubDate(nextMonday); setPubTime("08:00"); }} className="btn-soft py-2">Lunes 8 h</button>
        </div>
        <p className="text-sm text-tinta/60">Hasta ese momento nadie la ve. Ideal para dejar programadas las 10 de la semana.</p>
      </section>

      {uploading && <p role="status" className="rounded-2xl bg-manteca/30 px-4 py-3 text-lg font-bold">⏳ {uploading}</p>}
      <Notice state={state} />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
        {initial && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm(`¿Seguro que querés borrar “${initial.title}”? Nadie la va a poder ver.`)) startTransition(() => deleteCapsuleAction(initial.id));
            }}
            className="btn text-[#8a3a22] hover:bg-durazno/20 sm:mr-auto"
          >
            Borrar cápsula
          </button>
        )}
        <Link href="/profe/capsulas" className="btn-soft text-lg sm:ml-auto">Cancelar</Link>
        {mode === "ai" && !initial?.aiProjectId && (
          <button name="then" value="estudio" disabled={busy} className="btn-primary text-lg">
            {busy ? "Guardando…" : "Guardar y crear el video ✨"}
          </button>
        )}
        <button disabled={busy} className={mode === "ai" && !initial?.aiProjectId ? "btn-soft text-lg" : "btn-primary text-lg"}>
          {busy ? "Guardando…" : initial ? "Guardar cambios" : "Crear cápsula"}
        </button>
      </div>
    </form>
  );
}
