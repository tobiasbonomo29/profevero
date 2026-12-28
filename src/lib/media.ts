import "server-only";
import { IS_DEMO, SUPABASE_URL } from "./config";
import { createSupabaseAdmin } from "./supabase/admin";
import { createSupabaseServer } from "./supabase/server";

/*
 * Capa de archivos (videos, audios, imágenes). Es el ÚNICO lugar que sabe dónde viven.
 *  - Demo: en memoria, servidos por /api/media/… (se pierden al reiniciar).
 *  - Supabase: Storage. "videos" es privado (links firmados de 60 min y política
 *    que vuelve a chequear el acceso); "thumbnails" y "logos" son públicos.
 * Para migrar a Bunny Stream: reemplazá putMedia/signedUrl por las llamadas a Bunny.
 */

export type Bucket = "videos" | "thumbnails" | "logos";
export const SIGNED_URL_SECONDS = 60 * 60; // 60 minutos

export const isExternalUrl = (ref: string) => /^https?:\/\//i.test(ref) || ref.startsWith("data:");

const g = globalThis as unknown as { __demoMedia?: Map<string, { bytes: Uint8Array; type: string }> };
export function demoMedia() {
  g.__demoMedia ??= new Map();
  return g.__demoMedia;
}

const demoUrl = (bucket: Bucket, path: string) => `/api/media/${bucket}/${path}`;

/** Guarda un archivo generado o subido por el servidor. Llamar solo desde código ya autorizado. */
export async function putMedia(bucket: Bucket, path: string, bytes: Uint8Array, type: string): Promise<string> {
  if (IS_DEMO) {
    demoMedia().set(`${bucket}/${path}`, { bytes, type });
    return path;
  }
  const admin = createSupabaseAdmin();
  const { error } = await admin.storage.from(bucket).upload(path, bytes, { contentType: type, upsert: true });
  if (error) throw new Error(`No se pudo guardar el archivo: ${error.message}`);
  return path;
}

export async function removeMedia(bucket: Bucket, paths: (string | null | undefined)[]) {
  const own = paths.filter((p): p is string => !!p && !isExternalUrl(p));
  if (!own.length) return;
  if (IS_DEMO) {
    own.forEach((p) => demoMedia().delete(`${bucket}/${p}`));
    return;
  }
  await createSupabaseAdmin().storage.from(bucket).remove(own);
}

/**
 * Link de reproducción de un archivo privado. Llamar solo después de comprobar el acceso.
 * Se firma con la sesión del usuario: la política de Storage vuelve a verificar el permiso.
 */
export async function signedUrl(ref: string | null, opts: { system?: boolean } = {}): Promise<string | null> {
  if (!ref) return null;
  if (isExternalUrl(ref)) return ref;
  if (IS_DEMO) return demoUrl("videos", ref);
  // system: contenido público a propósito (ej. el video de la portada), firmado por el servidor.
  const sb = opts.system ? createSupabaseAdmin() : await createSupabaseServer();
  const { data, error } = await sb.storage.from("videos").createSignedUrl(ref, SIGNED_URL_SECONDS);
  return error ? null : data.signedUrl;
}

export async function signedUrls(refs: string[], opts: { system?: boolean } = {}): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  await Promise.all(
    refs.map(async (r) => {
      const url = await signedUrl(r, opts);
      if (url) out.set(r, url);
    }),
  );
  return out;
}

export function publicUrl(bucket: "thumbnails" | "logos", ref: string | null): string | null {
  if (!ref) return null;
  if (isExternalUrl(ref)) return ref;
  if (IS_DEMO) return demoUrl(bucket, ref);
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${ref.split("/").map(encodeURIComponent).join("/")}`;
}

/** Lee un archivo (para mandarlo a un proveedor de IA). */
export async function readMedia(bucket: Bucket, ref: string): Promise<{ bytes: Uint8Array; type: string } | null> {
  if (isExternalUrl(ref)) {
    const res = await fetch(ref);
    if (!res.ok) return null;
    return { bytes: new Uint8Array(await res.arrayBuffer()), type: res.headers.get("content-type") ?? "application/octet-stream" };
  }
  if (IS_DEMO) return demoMedia().get(`${bucket}/${ref}`) ?? null;
  const { data, error } = await createSupabaseAdmin().storage.from(bucket).download(ref);
  if (error || !data) return null;
  return { bytes: new Uint8Array(await data.arrayBuffer()), type: data.type };
}
