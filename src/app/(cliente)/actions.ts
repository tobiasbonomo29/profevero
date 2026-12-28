"use server";
import { revalidatePath } from "next/cache";
import { requireCompanyUser } from "@/lib/auth";
import { repo } from "@/lib/repo";
import type { AuthState } from "../actions/auth";

export async function markViewed(capsuleId: string) {
  const user = await requireCompanyUser();
  await repo.markViewed(user.userId, user.companyId, capsuleId);
  revalidatePath(`/pausas/${capsuleId}`);
  revalidatePath("/pausas");
}

const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];

export async function uploadLogo(_prev: AuthState | null, form: FormData): Promise<AuthState> {
  const user = await requireCompanyUser();
  const company = await repo.getOwnCompany(user.companyId);
  if (company?.kind !== "empresa") return { error: "El logo es solo para cuentas de empresa." };
  if (form.get("remove")) {
    const res = await repo.setCompanyLogo(user.companyId, null);
    revalidatePath("/", "layout");
    return res.ok ? { message: "Sacamos el logo." } : { error: res.error };
  }
  const file = form.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "Elegí una imagen." };
  if (!LOGO_TYPES.includes(file.type)) return { error: "Usá una imagen PNG, JPG, WEBP o SVG." };
  if (file.size > 700_000) return { error: "La imagen pesa mucho. Probá con una de menos de 700 KB." };
  const res = await repo.setCompanyLogo(user.companyId, { bytes: new Uint8Array(await file.arrayBuffer()), type: file.type });
  revalidatePath("/", "layout");
  return res.ok ? { message: "¡Listo! Tu logo ya aparece en el portal." } : { error: res.error };
}

export async function changePassword(_prev: AuthState | null, form: FormData): Promise<AuthState> {
  await requireCompanyUser();
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 8) return { error: "La contraseña tiene que tener al menos 8 caracteres." };
  if (password !== confirm) return { error: "Las contraseñas no coinciden." };
  const res = await repo.changeOwnPassword(password);
  return res.ok ? { message: "¡Contraseña cambiada!" } : { error: res.error };
}
