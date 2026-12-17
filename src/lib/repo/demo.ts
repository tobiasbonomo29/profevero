import "server-only";
import { cookies } from "next/headers";
import { DEMO_COOKIE } from "../config";
import { accessInfo } from "../dates";
import type { AssignedCapsule, Capsule, CapsuleWithCompanies } from "../types";
import { buildDemoStore, type DemoStore } from "./demo-data";
import type { Repo } from "./types";

// Estado en memoria del servidor: se reinicia al reiniciar `next dev`.
const g = globalThis as unknown as { __demoStore?: DemoStore };
function db(): DemoStore {
  g.__demoStore ??= buildDemoStore();
  return g.__demoStore;
}

const uid = () => Math.random().toString(36).slice(2, 10);

/** Simula RLS: solo empresas con acceso vigente pueden leer cápsulas. */
function companyHasAccess(companyId: string): boolean {
  const c = db().companies.find((x) => x.id === companyId);
  return !!c && accessInfo(c).hasAccess;
}

function withCompanies(capsule: Capsule): CapsuleWithCompanies {
  return {
    ...capsule,
    companyIds: db().assignments.filter((a) => a.capsuleId === capsule.id).map((a) => a.companyId),
  };
}

function setAssignmentsForCompany(companyId: string, capsuleIds: string[]) {
  const s = db();
  const keep = s.assignments.filter((a) => a.companyId !== companyId || capsuleIds.includes(a.capsuleId));
  const existing = new Set(keep.filter((a) => a.companyId === companyId).map((a) => a.capsuleId));
  const now = new Date().toISOString();
  s.assignments = [
    ...keep,
    ...capsuleIds.filter((id) => !existing.has(id)).map((capsuleId) => ({ companyId, capsuleId, assignedAt: now })),
  ];
}

function setAssignmentsForCapsule(capsuleId: string, companyIds: string[]) {
  const s = db();
  const keep = s.assignments.filter((a) => a.capsuleId !== capsuleId || companyIds.includes(a.companyId));
  const existing = new Set(keep.filter((a) => a.capsuleId === capsuleId).map((a) => a.companyId));
  const now = new Date().toISOString();
  s.assignments = [
    ...keep,
    ...companyIds.filter((id) => !existing.has(id)).map((companyId) => ({ companyId, capsuleId, assignedAt: now })),
  ];
}

export const demoRepo: Repo = {
  async getSessionUser() {
    const id = (await cookies()).get(DEMO_COOKIE)?.value;
    const u = db().users.find((x) => x.userId === id);
    return u ? { userId: u.userId, email: u.email, role: u.role, companyId: u.companyId } : null;
  },

  async signIn(email, password) {
    const u = db().users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || u.password !== password) return { ok: false, error: "El email o la contraseña no coinciden." };
    (await cookies()).set(DEMO_COOKIE, u.userId, { httpOnly: true, sameSite: "lax", path: "/" });
    return { ok: true };
  },

  async signOut() {
    (await cookies()).delete(DEMO_COOKIE);
  },

  async getOwnCompany(companyId) {
    return db().companies.find((c) => c.id === companyId) ?? null;
  },

  async listCompanyCapsules(companyId) {
    if (!companyHasAccess(companyId)) return [];
    const s = db();
    return s.assignments
      .filter((a) => a.companyId === companyId)
      .flatMap((a) => {
        const c = s.capsules.find((x) => x.id === a.capsuleId);
        return c ? [{ ...c, assignedAt: a.assignedAt }] : [];
      })
      .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt));
  },

  async getCompanyCapsule(companyId, capsuleId) {
    const list = await this.listCompanyCapsules(companyId);
    return list.find((c) => c.id === capsuleId) ?? null;
  },

  async listViewedCapsuleIds(userId) {
    return db().views.filter((v) => v.userId === userId).map((v) => v.capsuleId);
  },

  async markViewed(userId, capsuleId) {
    const s = db();
    const user = s.users.find((u) => u.userId === userId);
    if (!user?.companyId || !(await this.getCompanyCapsule(user.companyId, capsuleId))) {
      return { ok: false, error: "No tenés acceso a esta cápsula." };
    }
    if (!s.views.some((v) => v.userId === userId && v.capsuleId === capsuleId)) {
      s.views.push({ userId, capsuleId, viewedAt: new Date().toISOString() });
    }
    return { ok: true };
  },

  async getPlaybackUrl(capsule: AssignedCapsule) {
    // En demo los videos son URLs públicas de ejemplo.
    return capsule.videoPath;
  },

  thumbnailUrl(path) {
    return path && /^https?:\/\//.test(path) ? path : null;
  },

  async getSettings() {
    return db().settings;
  },

  // ───────────── Panel de la profe ─────────────

  async listCompanies() {
    const s = db();
    return s.companies
      .map((c) => {
        const user = s.users.find((u) => u.companyId === c.id);
        const assigned = s.assignments.filter((a) => a.companyId === c.id).map((a) => a.capsuleId);
        const viewed = new Set(
          s.views.filter((v) => v.userId === user?.userId && assigned.includes(v.capsuleId)).map((v) => v.capsuleId),
        );
        return { ...c, email: user?.email ?? null, assignedCount: assigned.length, viewedCount: viewed.size };
      })
      .sort((a, b) => a.accessEnd.localeCompare(b.accessEnd));
  },

  async getCompanyDetail(id) {
    const s = db();
    const c = s.companies.find((x) => x.id === id);
    if (!c) return null;
    return {
      ...c,
      email: s.users.find((u) => u.companyId === id)?.email ?? null,
      capsuleIds: s.assignments.filter((a) => a.companyId === id).map((a) => a.capsuleId),
    };
  },

  async createCompany(input) {
    const s = db();
    const email = input.email.trim().toLowerCase();
    if (s.users.some((u) => u.email === email)) return { ok: false, error: "Ya existe un usuario con ese email." };
    const id = `c-${uid()}`;
    s.companies.push({ id, name: input.name, accessStart: input.accessStart, accessEnd: input.accessEnd });
    s.users.push({ userId: `u-${uid()}`, email, password: input.password, role: "company", companyId: id });
    setAssignmentsForCompany(id, input.capsuleIds);
    return { ok: true };
  },

  async updateCompany(id, input) {
    const c = db().companies.find((x) => x.id === id);
    if (!c) return { ok: false, error: "No encontramos la empresa." };
    Object.assign(c, { name: input.name, accessStart: input.accessStart, accessEnd: input.accessEnd });
    setAssignmentsForCompany(id, input.capsuleIds);
    return { ok: true };
  },

  async setCompanyEnd(id, accessEnd) {
    const c = db().companies.find((x) => x.id === id);
    if (!c) return { ok: false, error: "No encontramos la empresa." };
    c.accessEnd = accessEnd;
    return { ok: true };
  },

  async resetCompanyPassword(companyId, password) {
    const u = db().users.find((x) => x.companyId === companyId);
    if (!u) return { ok: false, error: "Esta empresa no tiene usuario." };
    u.password = password;
    return { ok: true };
  },

  async listCapsules() {
    return [...db().capsules].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(withCompanies);
  },

  async getCapsule(id) {
    const c = db().capsules.find((x) => x.id === id);
    return c ? withCompanies(c) : null;
  },

  async createCapsule(input) {
    const { companyIds, ...data } = input;
    const id = `k-${uid()}`;
    db().capsules.push({ id, ...data, createdAt: new Date().toISOString() });
    setAssignmentsForCapsule(id, companyIds);
    return { ok: true };
  },

  async updateCapsule(id, input) {
    const c = db().capsules.find((x) => x.id === id);
    if (!c) return { ok: false, error: "No encontramos la cápsula." };
    const { companyIds, ...data } = input;
    Object.assign(c, data);
    setAssignmentsForCapsule(id, companyIds);
    return { ok: true };
  },

  async deleteCapsule(id) {
    const s = db();
    s.capsules = s.capsules.filter((c) => c.id !== id);
    s.assignments = s.assignments.filter((a) => a.capsuleId !== id);
    s.views = s.views.filter((v) => v.capsuleId !== id);
    return { ok: true };
  },

  async saveSettings(settings) {
    db().settings = settings;
    return { ok: true };
  },
};

/** Para el selector de demo: cambia de usuario sin contraseña. */
export async function demoSwitchUser(userId: string) {
  const u = db().users.find((x) => x.userId === userId);
  if (!u) return;
  (await cookies()).set(DEMO_COOKIE, u.userId, { httpOnly: true, sameSite: "lax", path: "/" });
}

export function demoUsersForSwitcher() {
  const s = db();
  return s.users.map((u) => {
    const company = s.companies.find((c) => c.id === u.companyId);
    return {
      userId: u.userId,
      label: company ? company.name : "Profe Veru (panel)",
      status: company ? accessInfo(company).status : null,
    };
  });
}
