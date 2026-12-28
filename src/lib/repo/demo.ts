import "server-only";
import { cookies } from "next/headers";
import { canViewCapsule } from "../access";
import { DEMO_COOKIE } from "../config";
import { accessInfo, extendedEnd, monthKey, previousMonthKey, todayAR } from "../dates";
import { publicUrl, putMedia, removeMedia } from "../media";
import { buildUsageReport } from "../reports";
import type { Capsule, Company, CompanyInput, Payment } from "../types";
import { buildDemoStore, type DemoStore } from "./demo-data";
import type { Repo } from "./types";

// Estado en memoria del servidor: se reinicia al reiniciar el servidor.
const g = globalThis as unknown as { __demoStore?: DemoStore };
function db(): DemoStore {
  g.__demoStore ??= buildDemoStore();
  return g.__demoStore;
}

/** Vuelve los datos de ejemplo a su estado original. */
export function resetDemoStore() {
  g.__demoStore = buildDemoStore();
}

const uid = () => Math.random().toString(36).slice(2, 10);
const fail = (error: string) => ({ ok: false as const, error });
const OK = { ok: true as const };

const findCompany = (id: string) => db().companies.find((c) => c.id === id);

function companyFields(input: CompanyInput): Partial<Company> {
  const plan = input.planId ? db().plans.find((p) => p.id === input.planId) : null;
  return {
    kind: input.kind,
    name: input.name,
    contactName: input.contactName,
    phone: input.phone,
    planId: input.planId,
    level: input.kind === "particular" ? (plan?.level ?? "inicial") : null,
    accessStart: input.accessStart,
    accessEnd: input.accessEnd,
  };
}

async function setSession(userId: string) {
  (await cookies()).set(DEMO_COOKIE, userId, { httpOnly: true, sameSite: "lax", path: "/" });
}

function visible(companyId: string): Capsule[] {
  const company = findCompany(companyId);
  if (!company) return [];
  return db()
    .capsules.filter((c) => canViewCapsule(company, c))
    .sort((a, b) => b.publishAt.localeCompare(a.publishAt));
}

export const demoRepo: Repo = {
  // ───────────── Sesión ─────────────

  async getSessionUser() {
    const id = (await cookies()).get(DEMO_COOKIE)?.value;
    const u = db().users.find((x) => x.userId === id);
    return u ? { userId: u.userId, email: u.email, role: u.role, companyId: u.companyId } : null;
  },

  async signIn(email, password) {
    const u = db().users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || u.password !== password) return fail("El email o la contraseña no coinciden.");
    await setSession(u.userId);
    return OK;
  },

  async signOut() {
    (await cookies()).delete(DEMO_COOKIE);
  },

  async signUp(input) {
    const res = await this.createCompany(input);
    if (!res.ok) return res;
    const user = db().users.find((u) => u.companyId === res.data.companyId)!;
    await setSession(user.userId);
    return res;
  },

  async changeOwnPassword(password) {
    const me = await this.getSessionUser();
    const u = db().users.find((x) => x.userId === me?.userId);
    if (!u) return fail("Iniciá sesión de nuevo.");
    u.password = password;
    return OK;
  },

  async requestPasswordReset() {
    // En la demo no se mandan mails.
    return OK;
  },

  // ───────────── Público ─────────────

  async listPlans(activeOnly = false) {
    return db()
      .plans.filter((p) => !activeOnly || p.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getPlan(id) {
    return db().plans.find((p) => p.id === id) ?? null;
  },

  async getSettings() {
    return db().settings;
  },

  async createServiceRequest(input) {
    db().requests.unshift({ id: `r-${uid()}`, ...input, status: "nuevo", createdAt: new Date().toISOString() });
    return OK;
  },

  // ───────────── Portal ─────────────

  async getOwnCompany(companyId) {
    return findCompany(companyId) ?? null;
  },

  async listVisibleCapsules(companyId) {
    return visible(companyId);
  },

  async getVisibleCapsule(companyId, capsuleId) {
    return visible(companyId).find((c) => c.id === capsuleId) ?? null;
  },

  async listViewedCapsuleIds(companyId) {
    return [...new Set(db().views.filter((v) => v.companyId === companyId).map((v) => v.capsuleId))];
  },

  async markViewed(userId, companyId, capsuleId) {
    if (!(await this.getVisibleCapsule(companyId, capsuleId))) return fail("No tenés acceso a esta cápsula.");
    db().views.push({ userId, companyId, capsuleId, viewedAt: new Date().toISOString() });
    return OK;
  },

  async getUsageReport(companyId) {
    const titles = new Map(db().capsules.map((c) => [c.id, c.title]));
    return buildUsageReport(db().views.filter((v) => v.companyId === companyId), titles);
  },

  async listCompanyPayments(companyId) {
    return db()
      .payments.filter((p) => p.companyId === companyId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async setCompanyLogo(companyId, logo) {
    const c = findCompany(companyId);
    if (!c) return fail("No encontramos la cuenta.");
    await removeMedia("logos", [c.logoPath]);
    c.logoPath = logo ? await putMedia("logos", `${companyId}/${uid()}`, logo.bytes, logo.type) : null;
    return OK;
  },

  thumbnailUrl: (path) => publicUrl("thumbnails", path),
  logoUrl: (path) => publicUrl("logos", path),

  // ───────────── Pagos ─────────────

  async createPayment(input) {
    const payment: Payment = {
      id: `pay-${uid()}`,
      companyId: input.companyId,
      planId: input.planId,
      amountArs: input.amountArs,
      months: input.months,
      status: "pendiente",
      provider: input.provider,
      providerRef: null,
      note: input.note ?? "",
      createdAt: new Date().toISOString(),
      paidAt: null,
    };
    db().payments.push(payment);
    return { ok: true, data: payment };
  },

  async getPayment(id) {
    return db().payments.find((p) => p.id === id) ?? null;
  },

  async setPaymentProviderRef(id, ref) {
    const p = db().payments.find((x) => x.id === id);
    if (!p) return fail("No encontramos el pago.");
    p.providerRef = ref;
    return OK;
  },

  async findPaymentByRef(provider, ref) {
    return db().payments.find((p) => p.provider === provider && p.providerRef === ref) ?? null;
  },

  async approvePayment(id) {
    const p = db().payments.find((x) => x.id === id);
    if (!p) return fail("No encontramos el pago.");
    if (p.status === "aprobado") return OK; // idempotente: el webhook puede llegar dos veces
    const c = findCompany(p.companyId);
    if (!c) return fail("No encontramos la cuenta.");
    p.status = "aprobado";
    p.paidAt = new Date().toISOString();
    const today = todayAR();
    if (!accessInfo(c).hasAccess) c.accessStart = today;
    c.accessEnd = extendedEnd(c.accessEnd, p.months, today);
    if (p.planId) {
      c.planId = p.planId;
      const plan = db().plans.find((x) => x.id === p.planId);
      if (c.kind === "particular") c.level = plan?.level ?? c.level;
    }
    return OK;
  },

  async rejectPayment(id) {
    const p = db().payments.find((x) => x.id === id);
    if (!p) return fail("No encontramos el pago.");
    if (p.status === "pendiente") p.status = "rechazado";
    return OK;
  },

  // ───────────── Panel de la profe ─────────────

  async getDashboard() {
    const s = db();
    const thisKey = monthKey();
    const lastKey = previousMonthKey(thisKey);
    const statuses = s.companies.map((c) => accessInfo(c).status);
    const revenue = (key: string) =>
      s.payments.filter((p) => p.status === "aprobado" && p.paidAt && monthKey(p.paidAt) === key).reduce((t, p) => t + p.amountArs, 0);
    return {
      activeClients: statuses.filter((x) => x === "activa" || x === "por_vencer").length,
      expiringSoon: statuses.filter((x) => x === "por_vencer").length,
      expired: statuses.filter((x) => x === "vencida").length,
      pendingActivation: statuses.filter((x) => x === "sin_activar" || x === "pendiente").length,
      revenueThisMonth: revenue(thisKey),
      revenueLastMonth: revenue(lastKey),
      pausesThisMonth: s.views.filter((v) => monthKey(v.viewedAt) === thisKey).length,
      newRequests: s.requests.filter((r) => r.status === "nuevo").length,
      scheduledCapsules: s.capsules.filter((c) => new Date(c.publishAt) > new Date()).length,
    };
  },

  async listCompanies() {
    const s = db();
    const thisKey = monthKey();
    return s.companies.map((c) => {
      const paid = s.payments
        .filter((p) => p.companyId === c.id && p.status === "aprobado" && p.paidAt)
        .map((p) => p.paidAt!)
        .sort();
      return {
        ...c,
        email: s.users.find((u) => u.companyId === c.id)?.email ?? null,
        planName: s.plans.find((p) => p.id === c.planId)?.name ?? null,
        viewsThisMonth: s.views.filter((v) => v.companyId === c.id && monthKey(v.viewedAt) === thisKey).length,
        lastPaymentAt: paid.at(-1) ?? null,
      };
    });
  },

  async getCompanyDetail(id) {
    const c = findCompany(id);
    if (!c) return null;
    return { ...c, email: db().users.find((u) => u.companyId === id)?.email ?? null };
  },

  async createCompany(input) {
    const s = db();
    const email = input.email.trim().toLowerCase();
    if (s.users.some((u) => u.email === email)) return fail("Ya existe una cuenta con ese email.");
    const id = `${input.kind === "empresa" ? "c" : "p"}-${uid()}`;
    s.companies.push({
      id,
      logoPath: null,
      createdAt: new Date().toISOString(),
      ...(companyFields(input) as Omit<Company, "id" | "logoPath" | "createdAt">),
    });
    s.users.push({ userId: `u-${uid()}`, email, password: input.password, role: "company", companyId: id });
    return { ok: true, data: { companyId: id } };
  },

  async updateCompany(id, input) {
    const c = findCompany(id);
    if (!c) return fail("No encontramos el cliente.");
    Object.assign(c, companyFields(input));
    return OK;
  },

  async setCompanyEnd(id, accessEnd) {
    const c = findCompany(id);
    if (!c) return fail("No encontramos el cliente.");
    if (!c.accessStart || !accessInfo(c).hasAccess) c.accessStart = todayAR();
    c.accessEnd = accessEnd;
    return OK;
  },

  async resetCompanyPassword(companyId, password) {
    const u = db().users.find((x) => x.companyId === companyId);
    if (!u) return fail("Este cliente no tiene usuario.");
    u.password = password;
    return OK;
  },

  async deleteCompany(id) {
    const s = db();
    s.companies = s.companies.filter((c) => c.id !== id);
    s.users = s.users.filter((u) => u.companyId !== id);
    s.views = s.views.filter((v) => v.companyId !== id);
    return OK;
  },

  async listPayments() {
    const s = db();
    return s.payments
      .map((p) => ({
        ...p,
        companyName: findCompany(p.companyId)?.name ?? "Cliente borrado",
        planName: s.plans.find((x) => x.id === p.planId)?.name ?? null,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listCapsules() {
    return [...db().capsules].sort((a, b) => b.publishAt.localeCompare(a.publishAt));
  },

  async getCapsule(id) {
    return db().capsules.find((x) => x.id === id) ?? null;
  },

  async createCapsule(input) {
    const id = `k-${uid()}`;
    db().capsules.push({ id, ...input, createdAt: new Date().toISOString() });
    return { ok: true, data: { id } };
  },

  async updateCapsule(id, input) {
    const c = db().capsules.find((x) => x.id === id);
    if (!c) return fail("No encontramos la cápsula.");
    Object.assign(c, input);
    return OK;
  },

  async deleteCapsule(id) {
    const s = db();
    const c = s.capsules.find((x) => x.id === id);
    s.capsules = s.capsules.filter((x) => x.id !== id);
    await removeMedia("videos", [c?.videoPath]);
    await removeMedia("thumbnails", [c?.thumbnailPath]);
    return OK;
  },

  async savePlan(id, input) {
    const s = db();
    if (id) {
      const p = s.plans.find((x) => x.id === id);
      if (!p) return fail("No encontramos el plan.");
      Object.assign(p, input);
    } else {
      s.plans.push({ id: `plan-${uid()}`, ...input });
    }
    return OK;
  },

  async listServiceRequests() {
    return [...db().requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async setServiceRequestStatus(id, status) {
    const r = db().requests.find((x) => x.id === id);
    if (!r) return fail("No encontramos el pedido.");
    r.status = status;
    return OK;
  },

  async saveSettings(settings) {
    db().settings = settings;
    return OK;
  },

  // ───────────── Estudio IA ─────────────

  async listAiProjects() {
    return [...db().aiProjects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async getAiProject(id) {
    return db().aiProjects.find((p) => p.id === id) ?? null;
  },

  async saveAiProject(project) {
    const s = db();
    const i = s.aiProjects.findIndex((p) => p.id === project.id);
    const saved = { ...project, updatedAt: new Date().toISOString() };
    if (i >= 0) s.aiProjects[i] = saved;
    else s.aiProjects.push(saved);
    return OK;
  },

  async deleteAiProject(id) {
    const s = db();
    const p = s.aiProjects.find((x) => x.id === id);
    s.aiProjects = s.aiProjects.filter((x) => x.id !== id);
    s.capsules.forEach((c) => {
      if (c.aiProjectId === id) c.aiProjectId = null;
    });
    await removeMedia("videos", [p?.voicePath, p?.musicPath]);
    return OK;
  },

  async listClips() {
    return [...db().clips].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async saveClip(clip) {
    const s = db();
    const i = s.clips.findIndex((c) => c.id === clip.id);
    if (i >= 0) s.clips[i] = clip;
    else s.clips.push(clip);
    return OK;
  },

  async deleteClip(id) {
    const s = db();
    const c = s.clips.find((x) => x.id === id);
    s.clips = s.clips.filter((x) => x.id !== id);
    await removeMedia("videos", [c?.videoPath]);
    return OK;
  },

  async getClipsByIds(ids) {
    return db().clips.filter((c) => ids.includes(c.id));
  },

  async getPromoProject() {
    const ref = db().settings.promoVideo;
    if (!db().settings.promoEnabled || !ref.startsWith("ai:")) return null;
    const project = await this.getAiProject(ref.slice(3));
    if (!project) return null;
    const ids = project.scenes.map((s) => s.clipId).filter((x): x is string => !!x);
    return { project, clips: await this.getClipsByIds(ids) };
  },

  async getVisibleAiProject(companyId, capsule) {
    if (!capsule.aiProjectId || !(await this.getVisibleCapsule(companyId, capsule.id))) return null;
    return this.getAiProject(capsule.aiProjectId);
  },
};

/** Para el selector de demo: cambia de usuario sin contraseña. */
export async function demoSwitchUser(userId: string) {
  const u = db().users.find((x) => x.userId === userId);
  if (u) await setSession(u.userId);
}

export function demoUsersForSwitcher() {
  const s = db();
  return s.users.map((u) => {
    const company = s.companies.find((c) => c.id === u.companyId);
    return {
      userId: u.userId,
      label: company ? company.name : "Profe Veru (panel)",
      kind: company?.kind ?? null,
      status: company ? accessInfo(company).status : null,
    };
  });
}
