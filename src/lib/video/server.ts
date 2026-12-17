import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "../config";

/*
 * Capa de video (lado servidor). Es el ÚNICO lugar que sabe dónde viven los videos.
 * Para migrar a Bunny Stream: reemplazá getPlaybackUrl por un link firmado de Bunny
 * (token + expires) y upload.ts por la subida a Bunny. El resto de la app no cambia.
 */

export const VIDEO_BUCKET = "videos";
export const THUMB_BUCKET = "thumbnails";
export const SIGNED_URL_SECONDS = 60 * 60; // 60 minutos

export const isExternalUrl = (ref: string) => /^https?:\/\//i.test(ref);

/**
 * Devuelve un link de reproducción. Llamar solo después de comprobar el acceso.
 * Se usa el cliente con la sesión del usuario: la política de Storage vuelve a
 * verificar el vencimiento y la asignación antes de firmar.
 */
export async function getPlaybackUrl(supabase: SupabaseClient, ref: string | null): Promise<string | null> {
  if (!ref) return null;
  if (isExternalUrl(ref)) return ref;
  const { data, error } = await supabase.storage.from(VIDEO_BUCKET).createSignedUrl(ref, SIGNED_URL_SECONDS);
  if (error) return null;
  return data.signedUrl;
}

export function thumbnailPublicUrl(ref: string | null): string | null {
  if (!ref) return null;
  if (isExternalUrl(ref)) return ref;
  return `${SUPABASE_URL}/storage/v1/object/public/${THUMB_BUCKET}/${ref.split("/").map(encodeURIComponent).join("/")}`;
}
