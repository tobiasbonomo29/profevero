"use client";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { deleteCapsuleAction, type FormState } from "@/app/profe/actions";
import { CATEGORIES } from "@/lib/categories";
import type { CapsuleWithCompanies } from "@/lib/types";
import { uploadThumbnail, uploadVideo } from "@/lib/video/upload";
import { Checklist } from "./CapsuleChecklist";
import { Notice } from "./Notice";

type Action = (prev: FormState | null, form: FormData) => Promise<FormState>;

export function CapsuleForm({
  action,
  companies,
  initial,
  canUpload,
}: {
  action: Action;
  companies: { id: string; label: string; hint?: string }[];
  initial?: CapsuleWithCompanies;
  canUpload: boolean;
}) {
  const hasStoredVideo = !!initial?.videoPath && !/^https?:/.test(initial.videoPath);
  const [videoMode, setVideoMode] = useState<"file" | "url">(
    canUpload && (!initial?.videoPath || hasStoredVideo) ? "file" : "url",
  );
  const [uploading, setUploading] = useState<string | null>(null);

  const [state, formAction, pending] = useActionState(async (prev: FormState | null, form: FormData) => {
    try {
      const video = form.get("videoFile");
      if (videoMode === "file" && video instanceof File && video.size > 0) {
        setUploading("Subiendo el video… puede tardar unos minutos, no cierres esta página.");
        form.set("videoPath", await uploadVideo(video));
      } else if (videoMode === "file") {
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

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">1. El video</h2>
        {canUpload && (
          <div className="grid grid-cols-2 gap-2">
            {(["file", "url"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setVideoMode(m)}
                className={`btn text-lg ${videoMode === m ? "bg-brand text-white" : "bg-brand/10 text-brand"}`}
              >
                {m === "file" ? "Subir archivo" : "Pegar un link"}
              </button>
            ))}
          </div>
        )}
        {videoMode === "file" ? (
          <div>
            <label htmlFor="videoFile" className="label text-base">
              {hasStoredVideo ? "Ya tiene un video. Elegí otro solo si querés cambiarlo." : "Elegí el video (MP4)"}
            </label>
            <input id="videoFile" name="videoFile" type="file" accept="video/mp4,video/*" className="input text-base file:mr-3 file:rounded-xl file:border-0 file:bg-brand/10 file:px-3 file:py-2 file:font-bold file:text-brand" />
          </div>
        ) : (
          <div>
            <label htmlFor="videoPath" className="label text-base">Link del video (MP4)</label>
            <input
              id="videoPath"
              name="videoPath"
              type="url"
              defaultValue={initial?.videoPath && !hasStoredVideo ? initial.videoPath : ""}
              placeholder="https://…/mi-video.mp4"
              className="input text-lg"
            />
            {!canUpload && <p className="mt-1 text-sm text-tinta/60">En la demo solo se pueden pegar links. Con Supabase conectado podés subir archivos.</p>}
          </div>
        )}
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">2. Datos de la cápsula</h2>
        <div>
          <label htmlFor="title" className="label text-base">Título</label>
          <input id="title" name="title" required defaultValue={initial?.title} className="input text-lg" placeholder="Ej.: Cuello liviano en 3 minutos" />
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
          <div>
            <label htmlFor="category" className="label text-base">Categoría</label>
            <select id="category" name="category" required defaultValue={initial?.category ?? ""} className="input text-lg">
              <option value="" disabled>Elegí una…</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="durationMinutes" className="label text-base">Duración (min)</label>
            <input id="durationMinutes" name="durationMinutes" type="number" min={1} max={60} required defaultValue={initial?.durationMinutes ?? 3} className="input text-lg" />
          </div>
        </div>
        <div>
          <label htmlFor="description" className="label text-base">¿Para qué sirve?</label>
          <textarea id="description" name="description" rows={3} defaultValue={initial?.description} className="input text-lg" placeholder="Para soltar la tensión del cuello después de muchas horas frente a la compu." />
        </div>
        <div>
          <label htmlFor="steps" className="label text-base">Pasos (uno por renglón)</label>
          <textarea id="steps" name="steps" rows={6} defaultValue={initial?.steps.join("\n")} className="input text-lg" placeholder={"Sentate derecho.\nLlevá la oreja hacia el hombro.\nRespirá 3 veces."} />
        </div>
        <div>
          <label htmlFor="thumbFile" className="label text-base">Imagen de portada (opcional)</label>
          <input id="thumbFile" name="thumbFile" type="file" accept="image/*" disabled={!canUpload} className="input text-base file:mr-3 file:rounded-xl file:border-0 file:bg-brand/10 file:px-3 file:py-2 file:font-bold file:text-brand" />
          <input type="hidden" name="thumbnailPath" defaultValue={initial?.thumbnailPath ?? ""} />
          <p className="mt-1 text-sm text-tinta/60">Si no subís una, se usa un dibujo de colores según la categoría.</p>
        </div>
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">3. ¿Qué empresas la ven?</h2>
        <Checklist name="companyIds" items={companies} initial={initial?.companyIds ?? []} emptyText="Todavía no hay empresas." />
      </section>

      {uploading && <p role="status" className="rounded-2xl bg-manteca/30 px-4 py-3 text-lg font-bold">⏳ {uploading}</p>}
      <Notice state={state} />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
        {initial && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm(`¿Seguro que querés borrar “${initial.title}”? Las empresas ya no la van a ver.`)) {
                startTransition(() => deleteCapsuleAction(initial.id));
              }
            }}
            className="btn text-[#8a3a22] hover:bg-durazno/20 sm:mr-auto"
          >
            Borrar cápsula
          </button>
        )}
        <Link href="/profe/capsulas" className="btn-soft text-lg sm:ml-auto">Cancelar</Link>
        <button disabled={busy} className="btn-primary text-lg">
          {busy ? "Guardando…" : initial ? "Guardar cambios" : "Crear cápsula"}
        </button>
      </div>
    </form>
  );
}
