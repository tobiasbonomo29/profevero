"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isAudience, isCategoryId, isLevel } from "@/lib/categories";
import { extendedEnd, formatDate } from "@/lib/dates";
import { repo } from "@/lib/repo";
import type { CapsuleInput, CompanyInput, PlanInput, RequestStatus, Settings } from "@/lib/types";

export interface FormState {
  ok?: boolean;
  error?: string;
  message?: string;
  credentials?: { email: string; password: string; name: string };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const optDate = (v: string) => (DATE_RE.test(v) ? v : null);

function parseCompany(form: FormData): CompanyInput | string {
  const kind = str(form, "kind") === "particular" ? "particular" : "empresa";
  const name = str(form, "name");
  const accessStart = optDate(str(form, "accessStart"));
  const accessEnd = optDate(str(form, "accessEnd"));
  if (!name) return kind === "empresa" ? "Escribí el nombre de la empresa." : "Escribí el nombre de la persona.";
  if (!!accessStart !== !!accessEnd) return "Completá las dos fechas, o dejá las dos vacías si todavía no pagó.";
  if (accessStart && accessEnd && accessEnd < accessStart) return "La fecha de fin tiene que ser después de la de inicio.";
  return {
    kind,
    name,
    contactName: str(form, "contactName"),
    phone: str(form, "phone").replace(/[^\d+]/g, ""),
    planId: str(form, "planId") || null,
    accessStart,
    accessEnd,
  };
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
  revalidatePath("/profe", "layout");
  return { ok: true, message: `¡Listo! ${data.name} ya puede entrar.`, credentials: { email, password, name: data.name } };
}

export async function updateCompanyAction(id: string, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const data = parseCompany(form);
  if (typeof data === "string") return { error: data };
  const res = await repo.updateCompany(id, data);
  if (!res.ok) return { error: res.error };
  revalidatePath("/profe", "layout");
  return { ok: true, message: "¡Cambios guardados!" };
}

export async function deleteCompanyAction(id: string) {
  await requireAdmin();
  await repo.deleteCompany(id);
  revalidatePath("/profe", "layout");
  redirect("/profe/clientes");
}

export async function resetPasswordAction(id: string, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const password = str(form, "password");
  if (password.length < 8) return { error: "La contraseña tiene que tener al menos 8 caracteres." };
  const res = await repo.resetCompanyPassword(id, password);
  if (!res.ok) return { error: res.error };
  return { ok: true, message: "Contraseña cambiada. Mandásela al cliente." };
}

/** Extender a mano (cortesía o arreglo). Para cobros, usar "Registrar pago". */
export async function extendCompanyAction(id: string, months: number): Promise<FormState> {
  await requireAdmin();
  const company = await repo.getCompanyDetail(id);
  if (!company) return { error: "No encontramos el cliente." };
  const newEnd = extendedEnd(company.accessEnd, Math.min(24, Math.max(1, months)));
  const res = await repo.setCompanyEnd(id, newEnd);
  if (!res.ok) return { error: res.error };
  revalidatePath("/profe", "layout");
  return { ok: true, message: `Extendido hasta el ${formatDate(newEnd, { year: true })}` };
}

/** Pago por transferencia/efectivo: queda registrado y extiende el acceso. */
export async function manualPaymentAction(companyId: string, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const months = Number(str(form, "months"));
  const amount = Number(str(form, "amount").replace(/[^\d.]/g, ""));
  const planId = str(form, "planId") || null;
  if (!Number.isInteger(months) || months < 1 || months > 24) return { error: "Elegí cuántos meses paga." };
  if (!Number.isFinite(amount) || amount < 0) return { error: "Escribí el monto." };
  const created = await repo.createPayment({ companyId, planId, amountArs: amount, months, provider: "manual", note: str(form, "note") || "Transferencia" });
  if (!created.ok) return { error: created.error };
  const res = await repo.approvePayment(created.data.id);
  if (!res.ok) return { error: res.error };
  revalidatePath("/profe", "layout");
  const c = await repo.getCompanyDetail(companyId);
  return { ok: true, message: `Pago registrado. Acceso hasta el ${c?.accessEnd ? formatDate(c.accessEnd, { year: true }) : "—"}.` };
}

export async function setLogoAction(companyId: string, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (form.get("remove")) {
    const r = await repo.setCompanyLogo(companyId, null);
    revalidatePath("/profe", "layout");
    return r.ok ? { message: "Logo eliminado." } : { error: r.error };
  }
  const file = form.get("logo");
  if (!(file instanceof File) || !file.size) return { error: "Elegí una imagen." };
  if (!file.type.startsWith("image/") || file.size > 700_000) return { error: "Usá una imagen de menos de 700 KB." };
  const res = await repo.setCompanyLogo(companyId, { bytes: new Uint8Array(await file.arrayBuffer()), type: file.type });
  revalidatePath("/profe", "layout");
  return res.ok ? { message: "¡Logo guardado!" } : { error: res.error };
}

function parseCapsule(form: FormData): CapsuleInput | string {
  const title = str(form, "title");
  const category = str(form, "category");
  const level = str(form, "level");
  const audience = str(form, "audience") || "todos";
  const durationMinutes = Number(str(form, "durationMinutes"));
  const publishDate = str(form, "publishDate");
  const publishTime = str(form, "publishTime") || "08:00";
  if (!title) return "Escribí el título de la cápsula.";
  if (!isCategoryId(category)) return "Elegí una categoría.";
  if (level && !isLevel(level)) return "Elegí un nivel.";
  if (!isAudience(audience)) return "Elegí para quién es.";
  if (!Number.isFinite(durationMinutes) || durationMinutes < 1) return "Poné la duración en minutos.";
  const videoPath = str(form, "videoPath") || null;
  if (videoPath && /\s/.test(videoPath)) return "El link del video no puede tener espacios.";
  const publishAt = DATE_RE.test(publishDate)
    ? new Date(`${publishDate}T${/^\d{2}:\d{2}$/.test(publishTime) ? publishTime : "08:00"}:00-03:00`).toISOString()
    : new Date().toISOString();
  return {
    title,
    category,
    level: (level || null) as CapsuleInput["level"],
    audience,
    durationMinutes: Math.round(durationMinutes),
    description: str(form, "description"),
    steps: str(form, "steps")
      .split("\n")
      .map((s) => s.replace(/^\s*(\d+[.)-]|[-•*])\s*/, "").trim())
      .filter(Boolean),
    videoPath,
    aiProjectId: str(form, "aiProjectId") || null,
    thumbnailPath: str(form, "thumbnailPath") || null,
    publishAt,
  };
}

export async function saveCapsuleAction(id: string | null, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const data = parseCapsule(form);
  if (typeof data === "string") return { error: data };
  let capsuleId = id;
  if (id) {
    const res = await repo.updateCapsule(id, data);
    if (!res.ok) return { error: res.error };
  } else {
    const res = await repo.createCapsule(data);
    if (!res.ok) return { error: res.error };
    capsuleId = res.data.id;
  }
  revalidatePath("/profe", "layout");
  if (form.get("then") === "estudio") {
    redirect(`/profe/estudio/nuevo?capsula=${capsuleId}`);
  }
  redirect("/profe/capsulas?guardada=1");
}

export async function deleteCapsuleAction(id: string) {
  await requireAdmin();
  await repo.deleteCapsule(id);
  revalidatePath("/profe", "layout");
  redirect("/profe/capsulas");
}

export async function savePlanAction(id: string | null, _prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const audience = str(form, "audience") === "particular" ? "particular" : "empresa";
  const level = str(form, "level");
  const price = Number(str(form, "priceArs").replace(/[^\d.]/g, ""));
  const input: PlanInput = {
    audience,
    name: str(form, "name"),
    level: audience === "particular" && isLevel(level) ? level : null,
    priceArs: price,
    description: str(form, "description"),
    features: str(form, "features").split("\n").map((s) => s.trim()).filter(Boolean),
    active: form.get("active") === "on",
    sortOrder: Number(str(form, "sortOrder")) || 0,
  };
  if (!input.name) return { error: "Escribí el nombre del plan." };
  if (!Number.isFinite(price) || price <= 0) return { error: "Escribí el precio por mes." };
  const res = await repo.savePlan(id, input);
  if (!res.ok) return { error: res.error };
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "¡Plan actualizado! El precio nuevo rige desde el próximo pago." : "¡Plan creado!" };
}

export async function setRequestStatusAction(id: string, status: RequestStatus) {
  await requireAdmin();
  await repo.setServiceRequestStatus(id, status);
  revalidatePath("/profe", "layout");
}

export async function saveSettingsAction(_prev: FormState | null, form: FormData): Promise<FormState> {
  await requireAdmin();
  const current = await repo.getSettings();
  const whatsappNumber = str(form, "whatsappNumber").replace(/\D/g, "");
  if (whatsappNumber.length < 8) return { error: "Escribí el WhatsApp con código de país, por ejemplo 5491122334455." };
  const salesOpenFrom = str(form, "salesOpenFrom");
  if (!DATE_RE.test(salesOpenFrom)) return { error: "Elegí desde cuándo se puede contratar online." };
  const promoVideo = str(form, "promoVideo");
  const next: Settings = {
    ...current,
    whatsappNumber,
    salesOpenFrom,
    promoEnabled: form.get("promoEnabled") === "on",
    promoTitle: str(form, "promoTitle"),
    promoText: str(form, "promoText"),
    promoVideo: promoVideo.startsWith("ai:") || /^https?:\/\//.test(promoVideo) ? promoVideo : "",
    disclaimer: str(form, "disclaimer") || current.disclaimer,
  };
  const res = await repo.saveSettings(next);
  if (!res.ok) return { error: res.error };
  revalidatePath("/", "layout");
  return { ok: true, message: "¡Guardado!" };
}
