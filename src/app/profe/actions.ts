"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isCategoryId } from "@/lib/categories";
import { extendedEnd, formatDate } from "@/lib/dates";
import { repo } from "@/lib/repo";
import type { CapsuleInput, CompanyInput } from "@/lib/types";

export interface FormState {
  ok?: boolean;
  error?: string;
  message?: string;
  credentials?: { email: string; password: string };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function parseCompany(form: FormData): CompanyInput | string {
  const name = str(form, "name");
  const accessStart = str(form, "accessStart");
  const accessEnd = str(form, "accessEnd");
  if (!name) return "Escribí el nombre de la empresa.";
  if (!DATE_RE.test(accessStart) || !DATE_RE.test(accessEnd)) return "Elegí las fechas de inicio y de fin.";
  if (accessEnd < accessStart) return "La fecha de fin tiene que ser después de la de inicio.";
  return { name, accessStart, accessEnd, capsuleIds: form.getAll("capsuleIds").map(String) };
}

export async function createCompanyAction(_prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const data = parseCompany(form);
  if (typeof data === "string") return { error: data };
  const email = str(form, "email").toLowerCase();
  const password = str(form, "password");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Revisá el email: parece que no está bien escrito." };
  if (password.length < 8) return { error: "La contraseña tiene que tener al menos 8 caracteres." };

  const res = await repo.createCompany({ ...data, email, password });
  if (!res.ok) return { error: res.error };
  revalidatePath("/profe");
  return { ok: true, message: `¡Listo! ${data.name} ya puede entrar.`, credentials: { email, password } };
}

export async function updateCompanyAction(id: string, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const data = parseCompany(form);
  if (typeof data === "string") return { error: data };
  const res = await repo.updateCompany(id, data);
  if (!res.ok) return { error: res.error };
  revalidatePath("/profe");
  return { ok: true, message: "¡Cambios guardados!" };
}

export async function resetPasswordAction(id: string, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const password = str(form, "password");
  if (password.length < 8) return { error: "La contraseña tiene que tener al menos 8 caracteres." };
  const res = await repo.resetCompanyPassword(id, password);
  if (!res.ok) return { error: res.error };
  return { ok: true, message: "Contraseña cambiada. Mandásela a la empresa." };
}

export async function extendCompanyAction(id: string): Promise<FormState> {
  await requireAdmin();
  const company = await repo.getCompanyDetail(id);
  if (!company) return { error: "No encontramos la empresa." };
  const newEnd = extendedEnd(company.accessEnd, 3);
  const res = await repo.setCompanyEnd(id, newEnd);
  if (!res.ok) return { error: res.error };
  revalidatePath("/profe");
  return { ok: true, message: `Extendida hasta el ${formatDate(newEnd, { year: true })}` };
}

function parseCapsule(form: FormData): CapsuleInput | string {
  const title = str(form, "title");
  const category = str(form, "category");
  const durationMinutes = Number(str(form, "durationMinutes"));
  if (!title) return "Escribí el título de la cápsula.";
  if (!isCategoryId(category)) return "Elegí una categoría.";
  if (!Number.isFinite(durationMinutes) || durationMinutes < 1) return "Poné la duración en minutos.";
  const videoPath = str(form, "videoPath") || null;
  if (videoPath && /\s/.test(videoPath)) return "El link del video no puede tener espacios.";
  return {
    title,
    category,
    durationMinutes: Math.round(durationMinutes),
    description: str(form, "description"),
    steps: str(form, "steps")
      .split("\n")
      .map((s) => s.replace(/^\s*(\d+[.)-]|[-•*])\s*/, "").trim())
      .filter(Boolean),
    videoPath,
    thumbnailPath: str(form, "thumbnailPath") || null,
    companyIds: form.getAll("companyIds").map(String),
  };
}

export async function saveCapsuleAction(id: string | null, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const data = parseCapsule(form);
  if (typeof data === "string") return { error: data };
  const res = id ? await repo.updateCapsule(id, data) : await repo.createCapsule(data);
  if (!res.ok) return { error: res.error };
  revalidatePath("/profe/capsulas");
  redirect("/profe/capsulas?guardada=1");
}

export async function deleteCapsuleAction(id: string) {
  await requireAdmin();
  await repo.deleteCapsule(id);
  revalidatePath("/profe/capsulas");
  redirect("/profe/capsulas");
}

export async function saveSettingsAction(_prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const whatsappNumber = str(form, "whatsappNumber").replace(/\D/g, "");
  if (whatsappNumber.length < 8) return { error: "Escribí el número con código de país, por ejemplo 5491122334455." };
  const res = await repo.saveSettings({ whatsappNumber });
  if (!res.ok) return { error: res.error };
  return { ok: true, message: "¡Guardado!" };
}
