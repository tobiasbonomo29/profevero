import "server-only";
import { createFalClient } from "@fal-ai/client";

/*
 * Animación de la caricatura (imagen → video) con fal.ai. Por defecto Kling 2.5 Turbo
 * (~USD 0,35 por clip de 5 s). Se puede cambiar el modelo con FAL_VIDEO_MODEL sin tocar código.
 * Los clips quedan en una biblioteca y se reutilizan entre videos: no se paga dos veces la misma animación.
 * Credencial: FAL_KEY.
 */

const MODEL = () => process.env.FAL_VIDEO_MODEL || "fal-ai/kling-video/v2.5-turbo/pro/image-to-video";

export function animationAvailable(): boolean {
  return !!process.env.FAL_KEY;
}

const client = () => createFalClient({ credentials: process.env.FAL_KEY });

const STYLE =
  "Keep the exact cartoon character, outfit and flat illustration style from the image. Plain soft background. Smooth, slow, safe movement for an office active-break exercise.";

/** Pide la animación (asíncrono). Devuelve el id del pedido para consultarlo después. */
export async function requestAnimation(image: { bytes: Uint8Array; type: string }, prompt: string): Promise<string> {
  const fal = client();
  const imageUrl = await fal.storage.upload(new Blob([image.bytes as BlobPart], { type: image.type }));
  const { request_id } = await fal.queue.submit(MODEL(), {
    input: { prompt: `${prompt}. ${STYLE}`, image_url: imageUrl, duration: "5" },
  });
  return request_id;
}

export type AnimationState = { status: "generando" } | { status: "listo"; url: string } | { status: "error"; error: string };

export async function checkAnimation(requestId: string): Promise<AnimationState> {
  const fal = client();
  try {
    const status = await fal.queue.status(MODEL(), { requestId });
    if (status.status !== "COMPLETED") return { status: "generando" };
    const result = await fal.queue.result(MODEL(), { requestId });
    const url = (result.data as { video?: { url?: string } }).video?.url;
    return url ? { status: "listo", url } : { status: "error", error: "El proveedor no devolvió el video." };
  } catch (e) {
    return { status: "error", error: e instanceof Error ? e.message : "Falló la animación." };
  }
}
