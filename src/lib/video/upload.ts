"use client";
import { createSupabaseBrowser } from "../supabase/browser";

/*
 * Capa de video (lado navegador): la profe sube el archivo directo al bucket
 * privado, sin pasar por el servidor de Next (evita el límite de tamaño de Vercel).
 * La política de Storage solo permite subir a quien tiene rol admin.
 */

function safeName(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  return `${crypto.randomUUID()}.${ext}`;
}

async function upload(bucket: string, file: File): Promise<string> {
  const supabase = createSupabaseBrowser();
  const path = safeName(file);
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  });
  if (error) throw new Error(`No se pudo subir el archivo: ${error.message}`);
  return path;
}

export const uploadVideo = (file: File) => upload("videos", file);
export const uploadThumbnail = (file: File) => upload("thumbnails", file);
