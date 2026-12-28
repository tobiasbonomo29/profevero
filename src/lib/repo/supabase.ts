import "server-only";
import { accessInfo, extendedEnd, monthKey, previousMonthKey, todayAR } from "../dates";
import { publicUrl, putMedia, removeMedia } from "../media";
import { buildUsageReport } from "../reports";
import { createSupabaseAdmin } from "../supabase/admin";
import { createSupabaseServer } from "../supabase/server";
import type {
  AiProject,
  AnimationClip,
  Capsule,
  CapsuleInput,
  Company,
  CompanyInput,
  Payment,
  Plan,
  PlanInput,
  Result,
  ServiceRequest,
} from "../types";
import { DEFAULT_DISCLAIMER } from "./demo-data";
import type { Repo } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */

// ───────────── Mapeos fila ⇄ modelo ─────────────

const toCompany = (r: any): Company => ({
  id: r.id,
  kind: r.kind,
  name: r.name,
  contactName: r.contact_name ?? "",
  phone: r.phone ?? "",
  planId: r.plan_id,
  level: r.level,
  logoPath: r.logo_path,
  accessStart: r.access_start,
  accessEnd: r.access_end,
  createdAt: r.created_at,
});

const companyRow = (i: CompanyInput, level: string | null) => ({
  kind: i.kind,
  name: i.name,
  contact_name: i.contactName,
  phone: i.phone,
  plan_id: i.planId,
  level: i.kind === "particular" ? (level ?? "inicial") : null,
  access_start: i.accessStart,
  access_end: i.accessEnd,
});

const toCapsule = (r: any): Capsule => ({
  id: r.id,
  title: r.title,
  category: r.category,
  level: r.level,
  audience: r.audience,
  durationMinutes: r.duration_minutes,
  description: r.description ?? "",
  steps: r.steps ?? [],
  videoPath: r.video_path,
  aiProjectId: r.ai_project_id,
  thumbnailPath: r.thumbnail_path,
  publishAt: r.publish_at,
  createdAt: r.created_at,
});

const capsuleRow = (i: CapsuleInput) => ({
  title: i.title,
  category: i.category,
  level: i.level,
  audience: i.audience,
  duration_minutes: i.durationMinutes,
  description: i.description,
  steps: i.steps,
  video_path: i.videoPath,
  ai_project_id: i.aiProjectId,
  thumbnail_path: i.thumbnailPath,
  publish_at: i.publishAt,
});

const toPlan = (r: any): Plan => ({
  id: r.id,
  audience: r.audience,
  name: r.name,
  level: r.level,
  priceArs: Number(r.price_ars),
  description: r.description ?? "",
  features: r.features ?? [],
  active: r.active,
  sortOrder: r.sort_order,
});

const planRow = (i: PlanInput) => ({
  audience: i.audience,
  name: i.name,
  level: i.level,
  price_ars: i.priceArs,
  description: i.description,
  features: i.features,
  active: i.active,
  sort_order: i.sortOrder,
});

const toPayment = (r: any): Payment => ({
  id: r.id,
  companyId: r.company_id,
  planId: r.plan_id,
  amountArs: Number(r.amount_ars),
  months: r.months,
  status: r.status,
  provider: r.provider,
  providerRef: r.provider_ref,
  note: r.note ?? "",
  createdAt: r.created_at,
  paidAt: r.paid_at,
});

const toRequest = (r: any): ServiceRequest => ({
  id: r.id,
  companyId: r.company_id,
  service: r.service,
  name: r.name,
  organization: r.organization ?? "",
  email: r.email,
  phone: r.phone ?? "",
  days: r.days,
  preferredDate: r.preferred_date,
  message: r.message ?? "",
  status: r.status,
  createdAt: r.created_at,
});

const toProject = (r: any): AiProject => ({
  id: r.id,
  title: r.title,
  brief: r.brief ?? "",
  scenes: r.scenes ?? [],
  voicePath: r.voice_path,
  voiceDuration: Number(r.voice_duration ?? 0),
  subtitles: r.subtitles ?? [],
  musicPath: r.music_path,
  musicPrompt: r.music_prompt ?? "",
  musicVolume: Number(r.music_volume ?? 0.12),
  simulatedVoice: !!r.simulated_voice,
  status: r.status,
  error: r.error,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const projectRow = (p: AiProject) => ({
  id: p.id,
  title: p.title,
  brief: p.brief,
  scenes: p.scenes,
  voice_path: p.voicePath,
  voice_duration: p.voiceDuration,
  subtitles: p.subtitles,
  music_path: p.musicPath,
  music_prompt: p.musicPrompt,
  music_volume: p.musicVolume,
  simulated_voice: p.simulatedVoice,
  status: p.status,
  error: p.error,
  updated_at: new Date().toISOString(),
});

const toClip = (r: any): AnimationClip => ({
  id: r.id,
  label: r.label,
  prompt: r.prompt ?? "",
  videoPath: r.video_path,
  status: r.status,
  requestId: r.request_id,
  error: r.error,
  createdAt: r.created_at,
});

const clipRow = (c: AnimationClip) => ({
  id: c.id,
  label: c.label,
  prompt: c.prompt,
  video_path: c.videoPath,
  status: c.status,
  request_id: c.requestId,
  error: c.error,
});

const fail = (error: string) => ({ ok: false as const, error });
const OK: Result = { ok: true };
const server = () => createSupabaseServer();

async function planLevel(planId: string | null): Promise<string | null> {
  if (!planId) return null;
  const { data } = await createSupabaseAdmin().from("plans").select("level").eq("id", planId).maybeSingle();
  return data?.level ?? null;
}

/** Crea usuario de Auth + cliente + perfil, con la clave de servicio (solo en el servidor). */
async function createAccount(input: Parameters<Repo["createCompany"]>[0]) {
  const admin = createSupabaseAdmin();
  const email = input.email.trim().toLowerCase();

  const { data: company, error: cErr } = await admin
    .from("companies")
    .insert(companyRow(input, await planLevel(input.planId)))
    .select("id")
    .single();
  if (cErr || !company) return fail("No pudimos crear la cuenta.");

  const { data: created, error: uErr } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
  });
  if (uErr || !created.user) {
    await admin.from("companies").delete().eq("id", company.id);
    const taken = uErr?.message.toLowerCase().includes("already");
    return fail(taken ? "Ya existe una cuenta con ese email." : "No pudimos crear el usuario.");
  }

  const { error: pErr } = await admin
    .from("profiles")
    .insert({ user_id: created.user.id, company_id: company.id, role: "company", email });
  if (pErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    await admin.from("companies").delete().eq("id", company.id);
    return fail("No pudimos vincular el usuario con la cuenta.");
  }
  return { ok: true as const, data: { companyId: company.id as string } };
}

export const supabaseRepo: Repo = {
  // ───────────── Sesión ─────────────

  async getSessionUser() {
    const sb = await server();
    const { data } = await sb.auth.getUser();
    if (!data.user) return null;
    const { data: p } = await sb.from("profiles").select("role, company_id").eq("user_id", data.user.id).maybeSingle();
    if (!p) return null;
    return { userId: data.user.id, email: data.user.email ?? "", role: p.role, companyId: p.company_id };
  },

  async signIn(email, password) {
    const sb = await server();
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    return error ? fail("El email o la contraseña no coinciden.") : OK;
  },

  async signOut() {
    await (await server()).auth.signOut();
  },

  async signUp(input) {
    const res = await createAccount(input);
    if (!res.ok) return res;
    const login = await this.signIn(input.email, input.password);
    return login.ok ? res : fail("Creamos tu cuenta, pero no pudimos iniciar sesión. Entrá desde “Ingresar”.");
  },

  async changeOwnPassword(password) {
    const { error } = await (await server()).auth.updateUser({ password });
    return error ? fail("No pudimos cambiar la contraseña.") : OK;
  },

  async requestPasswordReset(email, redirectTo) {
    // Por seguridad siempre respondemos OK (no revelamos si el email existe).
    await (await server()).auth.resetPasswordForEmail(email.trim(), { redirectTo });
    return OK;
  },

  // ───────────── Público ─────────────

  async listPlans(activeOnly = false) {
    let q = (await server()).from("plans").select("*").order("sort_order");
    if (activeOnly) q = q.eq("active", true);
    const { data } = await q;
    return (data ?? []).map(toPlan);
  },

  async getPlan(id) {
    const { data } = await (await server()).from("plans").select("*").eq("id", id).maybeSingle();
    return data ? toPlan(data) : null;
  },

  async getSettings() {
    const sb = await server();
    const [{ data: s }, { data: studio }] = await Promise.all([
      sb.from("app_settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("studio_settings").select("*").eq("id", 1).maybeSingle(), // vacío salvo para la profe (RLS)
    ]);
    return {
      whatsappNumber: s?.whatsapp_number ?? "",
      salesOpenFrom: s?.sales_open_from ?? "2027-01-01",
      promoEnabled: !!s?.promo_enabled,
      promoTitle: s?.promo_title ?? "",
      promoText: s?.promo_text ?? "",
      promoVideo: s?.promo_video ?? "",
      disclaimer: s?.disclaimer || DEFAULT_DISCLAIMER,
      voiceId: studio?.voice_id ?? "",
      characterImage: studio?.character_image ?? "",
    };
  },

  async createServiceRequest(input) {
    // Se guarda con la clave de servicio: el formulario es público y ya fue validado en el servidor.
    const { error } = await createSupabaseAdmin().from("service_requests").insert({
      company_id: input.companyId,
      service: input.service,
      name: input.name,
      organization: input.organization,
      email: input.email,
      phone: input.phone,
      days: input.days,
      preferred_date: input.preferredDate,
      message: input.message,
    });
    return error ? fail("No pudimos enviar el pedido. Probá de nuevo.") : OK;
  },

  // ───────────── Portal (RLS filtra por acceso, publicación, público y nivel) ─────────────

  async getOwnCompany(companyId) {
    const { data } = await (await server()).from("companies").select("*").eq("id", companyId).maybeSingle();
    return data ? toCompany(data) : null;
  },

  async listVisibleCapsules() {
    const { data } = await (await server()).from("capsules").select("*").order("publish_at", { ascending: false });
    return (data ?? []).map(toCapsule);
  },

  async getVisibleCapsule(_companyId, capsuleId) {
    const { data } = await (await server()).from("capsules").select("*").eq("id", capsuleId).maybeSingle();
    return data ? toCapsule(data) : null;
  },

  async listViewedCapsuleIds(companyId) {
    const { data } = await (await server()).from("capsule_views").select("capsule_id").eq("company_id", companyId);
    return [...new Set((data ?? []).map((r) => r.capsule_id as string))];
  },

  async markViewed(userId, companyId, capsuleId) {
    const { error } = await (await server())
      .from("capsule_views")
      .insert({ user_id: userId, company_id: companyId, capsule_id: capsuleId });
    return error ? fail("No pudimos guardar. Probá de nuevo.") : OK;
  },

  async getUsageReport(companyId) {
    const sb = await server();
    const since = new Date(Date.now() - 70 * 86_400_000).toISOString();
    const [{ data: views }, { count }] = await Promise.all([
      sb.from("capsule_views").select("capsule_id, viewed_at").eq("company_id", companyId).gte("viewed_at", since),
      sb.from("capsule_views").select("id", { count: "exact", head: true }).eq("company_id", companyId),
    ]);
    const ids = [...new Set((views ?? []).map((v) => v.capsule_id))];
    const { data: caps } = ids.length
      ? await createSupabaseAdmin().from("capsules").select("id, title").in("id", ids)
      : { data: [] as { id: string; title: string }[] };
    const report = buildUsageReport(
      (views ?? []).map((v) => ({ capsuleId: v.capsule_id, viewedAt: v.viewed_at })),
      new Map((caps ?? []).map((c) => [c.id, c.title])),
    );
    return { ...report, total: count ?? report.total };
  },

  async listCompanyPayments(companyId) {
    const { data } = await (await server())
      .from("payments")
      .select("*")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false });
    return (data ?? []).map(toPayment);
  },

  async setCompanyLogo(companyId, logo) {
    // Llamar solo después de verificar que el usuario es dueño de la cuenta o la profe.
    const admin = createSupabaseAdmin();
    const { data: current } = await admin.from("companies").select("logo_path").eq("id", companyId).maybeSingle();
    await removeMedia("logos", [current?.logo_path]);
    const ext = logo?.type.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
    const logoPath = logo ? await putMedia("logos", `${companyId}/${crypto.randomUUID()}.${ext}`, logo.bytes, logo.type) : null;
    const { error } = await admin.from("companies").update({ logo_path: logoPath }).eq("id", companyId);
    return error ? fail("No pudimos guardar el logo.") : OK;
  },

  thumbnailUrl: (path) => publicUrl("thumbnails", path),
  logoUrl: (path) => publicUrl("logos", path),

  // ───────────── Pagos (los crea y aprueba el servidor con la clave de servicio) ─────────────

  async createPayment(input) {
    const { data, error } = await createSupabaseAdmin()
      .from("payments")
      .insert({
        company_id: input.companyId,
        plan_id: input.planId,
        amount_ars: input.amountArs,
        months: input.months,
        provider: input.provider,
        note: input.note ?? "",
      })
      .select("*")
      .single();
    return error || !data ? fail("No pudimos registrar el pago.") : { ok: true, data: toPayment(data) };
  },

  async getPayment(id) {
    // Con la sesión del usuario: RLS solo deja ver los pagos propios (o todos a la profe).
    const { data } = await (await server()).from("payments").select("*").eq("id", id).maybeSingle();
    return data ? toPayment(data) : null;
  },

  async setPaymentProviderRef(id, ref) {
    const { error } = await createSupabaseAdmin().from("payments").update({ provider_ref: ref }).eq("id", id);
    return error ? fail("No pudimos guardar la referencia del pago.") : OK;
  },

  async findPaymentByRef(provider, ref) {
    const { data } = await createSupabaseAdmin()
      .from("payments")
      .select("*")
      .eq("provider", provider)
      .eq("provider_ref", ref)
      .maybeSingle();
    return data ? toPayment(data) : null;
  },

  async approvePayment(id) {
    const admin = createSupabaseAdmin();
    // Marca aprobado solo si seguía pendiente: si el webhook llega dos veces, no se extiende dos veces.
    const { data: payment } = await admin
      .from("payments")
      .update({ status: "aprobado", paid_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "pendiente")
      .select("*")
      .maybeSingle();
    if (!payment) return OK;
    const { data: c } = await admin.from("companies").select("*").eq("id", payment.company_id).single();
    const company = toCompany(c);
    const today = todayAR();
    const update: Record<string, unknown> = { access_end: extendedEnd(company.accessEnd, payment.months, today) };
    if (!accessInfo(company).hasAccess) update.access_start = today;
    if (payment.plan_id) {
      update.plan_id = payment.plan_id;
      if (company.kind === "particular") update.level = (await planLevel(payment.plan_id)) ?? company.level;
    }
    const { error } = await admin.from("companies").update(update).eq("id", company.id);
    return error ? fail("El pago se aprobó pero no pudimos extender el acceso. Revisalo en el panel.") : OK;
  },

  async rejectPayment(id) {
    await createSupabaseAdmin().from("payments").update({ status: "rechazado" }).eq("id", id).eq("status", "pendiente");
    return OK;
  },

  // ───────────── Panel de la profe (RLS: solo rol admin) ─────────────

  async getDashboard() {
    const sb = await server();
    const thisKey = monthKey();
    const lastKey = previousMonthKey(thisKey);
    const since = `${lastKey}-01T00:00:00-03:00`;
    const [companies, payments, views, requests, scheduled] = await Promise.all([
      sb.from("companies").select("access_start, access_end"),
      sb.from("payments").select("amount_ars, paid_at").eq("status", "aprobado").gte("paid_at", since),
      sb.from("capsule_views").select("id", { count: "exact", head: true }).gte("viewed_at", `${thisKey}-01T00:00:00-03:00`),
      sb.from("service_requests").select("id", { count: "exact", head: true }).eq("status", "nuevo"),
      sb.from("capsules").select("id", { count: "exact", head: true }).gt("publish_at", new Date().toISOString()),
    ]);
    const statuses = (companies.data ?? []).map((c) => accessInfo({ accessStart: c.access_start, accessEnd: c.access_end }).status);
    const revenue = (key: string) =>
      (payments.data ?? []).filter((p) => p.paid_at && monthKey(p.paid_at) === key).reduce((t, p) => t + Number(p.amount_ars), 0);
    return {
      activeClients: statuses.filter((x) => x === "activa" || x === "por_vencer").length,
      expiringSoon: statuses.filter((x) => x === "por_vencer").length,
      expired: statuses.filter((x) => x === "vencida").length,
      pendingActivation: statuses.filter((x) => x === "sin_activar" || x === "pendiente").length,
      revenueThisMonth: revenue(thisKey),
      revenueLastMonth: revenue(lastKey),
      pausesThisMonth: views.count ?? 0,
      newRequests: requests.count ?? 0,
      scheduledCapsules: scheduled.count ?? 0,
    };
  },

  async listCompanies() {
    const sb = await server();
    const thisKey = monthKey();
    const [companies, profiles, plans, views, payments] = await Promise.all([
      sb.from("companies").select("*").order("access_end", { nullsFirst: true }),
      sb.from("profiles").select("company_id, email").eq("role", "company"),
      sb.from("plans").select("id, name"),
      sb.from("capsule_views").select("company_id").gte("viewed_at", `${thisKey}-01T00:00:00-03:00`),
      sb.from("payments").select("company_id, paid_at").eq("status", "aprobado").order("paid_at", { ascending: false }),
    ]);
    return (companies.data ?? []).map((r) => {
      const c = toCompany(r);
      return {
        ...c,
        email: (profiles.data ?? []).find((p) => p.company_id === c.id)?.email ?? null,
        planName: (plans.data ?? []).find((p) => p.id === c.planId)?.name ?? null,
        viewsThisMonth: (views.data ?? []).filter((v) => v.company_id === c.id).length,
        lastPaymentAt: (payments.data ?? []).find((p) => p.company_id === c.id)?.paid_at ?? null,
      };
    });
  },

  async getCompanyDetail(id) {
    const sb = await server();
    const [company, profile] = await Promise.all([
      sb.from("companies").select("*").eq("id", id).maybeSingle(),
      sb.from("profiles").select("email").eq("company_id", id).limit(1).maybeSingle(),
    ]);
    if (!company.data) return null;
    return { ...toCompany(company.data), email: profile.data?.email ?? null };
  },

  createCompany: createAccount,

  async updateCompany(id, input) {
    const { error } = await (await server())
      .from("companies")
      .update(companyRow(input, await planLevel(input.planId)))
      .eq("id", id);
    return error ? fail("No pudimos guardar los cambios.") : OK;
  },

  async setCompanyEnd(id, accessEnd) {
    const sb = await server();
    const { data } = await sb.from("companies").select("access_start, access_end").eq("id", id).maybeSingle();
    const update: Record<string, string> = { access_end: accessEnd };
    if (!data || !accessInfo({ accessStart: data.access_start, accessEnd: data.access_end }).hasAccess) update.access_start = todayAR();
    const { error } = await sb.from("companies").update(update).eq("id", id);
    return error ? fail("No pudimos extender el acceso.") : OK;
  },

  async resetCompanyPassword(companyId, password) {
    const { data: profiles } = await (await server()).from("profiles").select("user_id").eq("company_id", companyId);
    if (!profiles?.length) return fail("Este cliente no tiene usuario.");
    const admin = createSupabaseAdmin();
    for (const p of profiles) {
      const { error } = await admin.auth.admin.updateUserById(p.user_id, { password });
      if (error) return fail("No pudimos cambiar la contraseña.");
    }
    return OK;
  },

  async deleteCompany(id) {
    const sb = await server();
    const { data: profiles } = await sb.from("profiles").select("user_id").eq("company_id", id);
    const { data: company } = await sb.from("companies").select("logo_path").eq("id", id).maybeSingle();
    const admin = createSupabaseAdmin();
    for (const p of profiles ?? []) await admin.auth.admin.deleteUser(p.user_id);
    const { error } = await sb.from("companies").delete().eq("id", id);
    if (error) return fail("No pudimos borrar el cliente.");
    await removeMedia("logos", [company?.logo_path]);
    return OK;
  },

  async listPayments() {
    const sb = await server();
    const [payments, companies, plans] = await Promise.all([
      sb.from("payments").select("*").order("created_at", { ascending: false }).limit(500),
      sb.from("companies").select("id, name"),
      sb.from("plans").select("id, name"),
    ]);
    return (payments.data ?? []).map((r) => {
      const p = toPayment(r);
      return {
        ...p,
        companyName: (companies.data ?? []).find((c) => c.id === p.companyId)?.name ?? "Cliente borrado",
        planName: (plans.data ?? []).find((x) => x.id === p.planId)?.name ?? null,
      };
    });
  },

  async listCapsules() {
    const { data } = await (await server()).from("capsules").select("*").order("publish_at", { ascending: false });
    return (data ?? []).map(toCapsule);
  },

  async getCapsule(id) {
    const { data } = await (await server()).from("capsules").select("*").eq("id", id).maybeSingle();
    return data ? toCapsule(data) : null;
  },

  async createCapsule(input) {
    const { data, error } = await (await server()).from("capsules").insert(capsuleRow(input)).select("id").single();
    return error || !data ? fail("No pudimos crear la cápsula.") : { ok: true, data: { id: data.id } };
  },

  async updateCapsule(id, input) {
    const { error } = await (await server()).from("capsules").update(capsuleRow(input)).eq("id", id);
    return error ? fail("No pudimos guardar la cápsula.") : OK;
  },

  async deleteCapsule(id) {
    const sb = await server();
    const { data } = await sb.from("capsules").select("video_path, thumbnail_path").eq("id", id).maybeSingle();
    const { error } = await sb.from("capsules").delete().eq("id", id);
    if (error) return fail("No pudimos borrar la cápsula.");
    await removeMedia("videos", [data?.video_path]);
    await removeMedia("thumbnails", [data?.thumbnail_path]);
    return OK;
  },

  async savePlan(id, input) {
    const sb = await server();
    const { error } = id ? await sb.from("plans").update(planRow(input)).eq("id", id) : await sb.from("plans").insert(planRow(input));
    return error ? fail("No pudimos guardar el plan.") : OK;
  },

  async listServiceRequests() {
    const { data } = await (await server()).from("service_requests").select("*").order("created_at", { ascending: false });
    return (data ?? []).map(toRequest);
  },

  async setServiceRequestStatus(id, status) {
    const { error } = await (await server()).from("service_requests").update({ status }).eq("id", id);
    return error ? fail("No pudimos actualizar el pedido.") : OK;
  },

  async saveSettings(s) {
    const sb = await server();
    const [a, b] = await Promise.all([
      sb
        .from("app_settings")
        .update({
          whatsapp_number: s.whatsappNumber,
          sales_open_from: s.salesOpenFrom,
          promo_enabled: s.promoEnabled,
          promo_title: s.promoTitle,
          promo_text: s.promoText,
          promo_video: s.promoVideo,
          disclaimer: s.disclaimer,
        })
        .eq("id", 1),
      sb.from("studio_settings").update({ voice_id: s.voiceId, character_image: s.characterImage }).eq("id", 1),
    ]);
    return a.error || b.error ? fail("No pudimos guardar los ajustes.") : OK;
  },

  // ───────────── Estudio IA ─────────────

  async listAiProjects() {
    const { data } = await (await server()).from("ai_projects").select("*").order("updated_at", { ascending: false });
    return (data ?? []).map(toProject);
  },

  async getAiProject(id) {
    const { data } = await (await server()).from("ai_projects").select("*").eq("id", id).maybeSingle();
    return data ? toProject(data) : null;
  },

  async saveAiProject(project) {
    const { error } = await (await server()).from("ai_projects").upsert(projectRow(project));
    return error ? fail("No pudimos guardar el proyecto.") : OK;
  },

  async deleteAiProject(id) {
    const sb = await server();
    const { data } = await sb.from("ai_projects").select("voice_path, music_path").eq("id", id).maybeSingle();
    const { error } = await sb.from("ai_projects").delete().eq("id", id);
    if (error) return fail("No pudimos borrar el proyecto.");
    await removeMedia("videos", [data?.voice_path, data?.music_path]);
    return OK;
  },

  async listClips() {
    const { data } = await (await server()).from("animation_clips").select("*").order("created_at", { ascending: false });
    return (data ?? []).map(toClip);
  },

  async saveClip(clip) {
    const { error } = await (await server()).from("animation_clips").upsert(clipRow(clip));
    return error ? fail("No pudimos guardar la animación.") : OK;
  },

  async deleteClip(id) {
    const sb = await server();
    const { data } = await sb.from("animation_clips").select("video_path").eq("id", id).maybeSingle();
    const { error } = await sb.from("animation_clips").delete().eq("id", id);
    if (error) return fail("No pudimos borrar la animación.");
    await removeMedia("videos", [data?.video_path]);
    return OK;
  },

  async getClipsByIds(ids) {
    if (!ids.length) return [];
    const { data } = await (await server()).from("animation_clips").select("*").in("id", ids);
    return (data ?? []).map(toClip);
  },

  async getPromoProject() {
    // Con la clave de servicio, pero solo el proyecto que la profe eligió para la portada.
    const admin = createSupabaseAdmin();
    const { data: s } = await admin.from("app_settings").select("promo_enabled, promo_video").eq("id", 1).maybeSingle();
    if (!s?.promo_enabled || !String(s.promo_video).startsWith("ai:")) return null;
    const { data } = await admin.from("ai_projects").select("*").eq("id", String(s.promo_video).slice(3)).maybeSingle();
    if (!data) return null;
    const project = toProject(data);
    const ids = project.scenes.map((x) => x.clipId).filter((x): x is string => !!x);
    const { data: clips } = ids.length ? await admin.from("animation_clips").select("*").in("id", ids) : { data: [] };
    return { project, clips: (clips ?? []).map(toClip) };
  },

  async getVisibleAiProject(_companyId, capsule) {
    if (!capsule.aiProjectId) return null;
    return this.getAiProject(capsule.aiProjectId); // RLS: solo si puede ver la cápsula
  },
};
