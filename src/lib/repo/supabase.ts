import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdmin } from "../supabase/admin";
import { createSupabaseServer } from "../supabase/server";
import type { AssignedCapsule, Capsule, CapsuleInput, Company, Result } from "../types";
import { getPlaybackUrl, thumbnailPublicUrl } from "../video/server";
import type { Repo } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */

const toCompany = (r: any): Company => ({
  id: r.id,
  name: r.name,
  accessStart: r.access_start,
  accessEnd: r.access_end,
});

const toCapsule = (r: any): Capsule => ({
  id: r.id,
  title: r.title,
  category: r.category,
  durationMinutes: r.duration_minutes,
  description: r.description ?? "",
  steps: r.steps ?? [],
  videoPath: r.video_path,
  thumbnailPath: r.thumbnail_path,
  createdAt: r.created_at,
});

const capsuleRow = (i: CapsuleInput) => ({
  title: i.title,
  category: i.category,
  duration_minutes: i.durationMinutes,
  description: i.description,
  steps: i.steps,
  video_path: i.videoPath,
  thumbnail_path: i.thumbnailPath,
});

const fail = (error: string): Result => ({ ok: false, error });
const OK: Result = { ok: true };

/** Reemplaza las asignaciones conservando la fecha original de las que ya existían. */
async function syncAssignments(
  sb: SupabaseClient,
  key: "company_id" | "capsule_id",
  id: string,
  otherIds: string[],
): Promise<Result> {
  const other = key === "company_id" ? "capsule_id" : "company_id";
  let del = sb.from("company_capsules").delete().eq(key, id);
  if (otherIds.length) del = del.not(other, "in", `(${otherIds.join(",")})`);
  const { error: delErr } = await del;
  if (delErr) return fail(delErr.message);
  if (otherIds.length) {
    const rows = otherIds.map((o) => ({ [key]: id, [other]: o }));
    const { error } = await sb
      .from("company_capsules")
      .upsert(rows, { onConflict: "company_id,capsule_id", ignoreDuplicates: true });
    if (error) return fail(error.message);
  }
  return OK;
}

export const supabaseRepo: Repo = {
  async getSessionUser() {
    const sb = await createSupabaseServer();
    const { data } = await sb.auth.getUser();
    if (!data.user) return null;
    const { data: p } = await sb
      .from("profiles")
      .select("role, company_id")
      .eq("user_id", data.user.id)
      .maybeSingle();
    if (!p) return null;
    return { userId: data.user.id, email: data.user.email ?? "", role: p.role, companyId: p.company_id };
  },

  async signIn(email, password) {
    const sb = await createSupabaseServer();
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    return error ? fail("El email o la contraseña no coinciden.") : OK;
  },

  async signOut() {
    const sb = await createSupabaseServer();
    await sb.auth.signOut();
  },

  async getOwnCompany(companyId) {
    const sb = await createSupabaseServer();
    const { data } = await sb.from("companies").select("*").eq("id", companyId).maybeSingle();
    return data ? toCompany(data) : null;
  },

  // RLS devuelve vacío si la empresa no tiene acceso vigente.
  async listCompanyCapsules(companyId) {
    const sb = await createSupabaseServer();
    const { data } = await sb
      .from("company_capsules")
      .select("assigned_at, capsule:capsules(*)")
      .eq("company_id", companyId)
      .order("assigned_at", { ascending: false });
    return (data ?? [])
      .filter((r: any) => r.capsule)
      .map((r: any) => ({ ...toCapsule(r.capsule), assignedAt: r.assigned_at }));
  },

  async getCompanyCapsule(companyId, capsuleId) {
    const sb = await createSupabaseServer();
    const { data } = await sb
      .from("company_capsules")
      .select("assigned_at, capsule:capsules(*)")
      .eq("company_id", companyId)
      .eq("capsule_id", capsuleId)
      .maybeSingle();
    const row = data as any;
    return row?.capsule ? { ...toCapsule(row.capsule), assignedAt: row.assigned_at } : null;
  },

  async listViewedCapsuleIds(userId) {
    const sb = await createSupabaseServer();
    const { data } = await sb.from("capsule_views").select("capsule_id").eq("user_id", userId);
    return (data ?? []).map((r) => r.capsule_id);
  },

  async markViewed(userId, capsuleId) {
    const sb = await createSupabaseServer();
    const { error } = await sb
      .from("capsule_views")
      .upsert({ user_id: userId, capsule_id: capsuleId }, { onConflict: "user_id,capsule_id", ignoreDuplicates: true });
    return error ? fail("No pudimos guardar. Probá de nuevo.") : OK;
  },

  async getPlaybackUrl(capsule: AssignedCapsule) {
    const sb = await createSupabaseServer();
    return getPlaybackUrl(sb, capsule.videoPath);
  },

  thumbnailUrl: thumbnailPublicUrl,

  async getSettings() {
    const sb = await createSupabaseServer();
    const { data } = await sb.from("app_settings").select("whatsapp_number").eq("id", 1).maybeSingle();
    return { whatsappNumber: data?.whatsapp_number ?? "" };
  },

  // ───────────── Panel de la profe (RLS: solo rol admin) ─────────────

  async listCompanies() {
    const sb = await createSupabaseServer();
    const [companies, profiles, assigned, views] = await Promise.all([
      sb.from("companies").select("*").order("access_end"),
      sb.from("profiles").select("user_id, company_id, email").eq("role", "company"),
      sb.from("company_capsules").select("company_id, capsule_id"),
      sb.from("capsule_views").select("user_id, capsule_id"),
    ]);
    const companyOfUser = new Map((profiles.data ?? []).map((p) => [p.user_id, p.company_id]));
    return (companies.data ?? []).map((r) => {
      const c = toCompany(r);
      const caps = new Set((assigned.data ?? []).filter((a) => a.company_id === c.id).map((a) => a.capsule_id));
      const seen = new Set(
        (views.data ?? [])
          .filter((v) => companyOfUser.get(v.user_id) === c.id && caps.has(v.capsule_id))
          .map((v) => v.capsule_id),
      );
      return {
        ...c,
        email: (profiles.data ?? []).find((p) => p.company_id === c.id)?.email ?? null,
        assignedCount: caps.size,
        viewedCount: seen.size,
      };
    });
  },

  async getCompanyDetail(id) {
    const sb = await createSupabaseServer();
    const [company, profile, assigned] = await Promise.all([
      sb.from("companies").select("*").eq("id", id).maybeSingle(),
      sb.from("profiles").select("email").eq("company_id", id).limit(1).maybeSingle(),
      sb.from("company_capsules").select("capsule_id").eq("company_id", id),
    ]);
    if (!company.data) return null;
    return {
      ...toCompany(company.data),
      email: profile.data?.email ?? null,
      capsuleIds: (assigned.data ?? []).map((a) => a.capsule_id),
    };
  },

  async createCompany(input) {
    const sb = await createSupabaseServer();
    const admin = createSupabaseAdmin();
    const email = input.email.trim().toLowerCase();

    const { data: company, error: cErr } = await sb
      .from("companies")
      .insert({ name: input.name, access_start: input.accessStart, access_end: input.accessEnd })
      .select("id")
      .single();
    if (cErr || !company) return fail("No pudimos crear la empresa.");

    const { data: created, error: uErr } = await admin.auth.admin.createUser({
      email,
      password: input.password,
      email_confirm: true,
    });
    if (uErr || !created.user) {
      await sb.from("companies").delete().eq("id", company.id);
      const taken = uErr?.message.toLowerCase().includes("already");
      return fail(taken ? "Ya existe un usuario con ese email." : `No pudimos crear el usuario: ${uErr?.message}`);
    }

    const { error: pErr } = await admin
      .from("profiles")
      .insert({ user_id: created.user.id, company_id: company.id, role: "company", email });
    if (pErr) {
      await admin.auth.admin.deleteUser(created.user.id);
      await sb.from("companies").delete().eq("id", company.id);
      return fail("No pudimos vincular el usuario con la empresa.");
    }

    return syncAssignments(sb, "company_id", company.id, input.capsuleIds);
  },

  async updateCompany(id, input) {
    const sb = await createSupabaseServer();
    const { error } = await sb
      .from("companies")
      .update({ name: input.name, access_start: input.accessStart, access_end: input.accessEnd })
      .eq("id", id);
    if (error) return fail("No pudimos guardar los cambios.");
    return syncAssignments(sb, "company_id", id, input.capsuleIds);
  },

  async setCompanyEnd(id, accessEnd) {
    const sb = await createSupabaseServer();
    const { error } = await sb.from("companies").update({ access_end: accessEnd }).eq("id", id);
    return error ? fail("No pudimos extender el acceso.") : OK;
  },

  async resetCompanyPassword(companyId, password) {
    const sb = await createSupabaseServer();
    const { data: profiles } = await sb.from("profiles").select("user_id").eq("company_id", companyId);
    if (!profiles?.length) return fail("Esta empresa no tiene usuario.");
    const admin = createSupabaseAdmin();
    for (const p of profiles) {
      const { error } = await admin.auth.admin.updateUserById(p.user_id, { password });
      if (error) return fail("No pudimos cambiar la contraseña.");
    }
    return OK;
  },

  async listCapsules() {
    const sb = await createSupabaseServer();
    const [caps, assigned] = await Promise.all([
      sb.from("capsules").select("*").order("created_at", { ascending: false }),
      sb.from("company_capsules").select("company_id, capsule_id"),
    ]);
    return (caps.data ?? []).map((r) => ({
      ...toCapsule(r),
      companyIds: (assigned.data ?? []).filter((a) => a.capsule_id === r.id).map((a) => a.company_id),
    }));
  },

  async getCapsule(id) {
    const sb = await createSupabaseServer();
    const [cap, assigned] = await Promise.all([
      sb.from("capsules").select("*").eq("id", id).maybeSingle(),
      sb.from("company_capsules").select("company_id").eq("capsule_id", id),
    ]);
    if (!cap.data) return null;
    return { ...toCapsule(cap.data), companyIds: (assigned.data ?? []).map((a) => a.company_id) };
  },

  async createCapsule(input) {
    const sb = await createSupabaseServer();
    const { data, error } = await sb.from("capsules").insert(capsuleRow(input)).select("id").single();
    if (error || !data) return fail("No pudimos crear la cápsula.");
    return syncAssignments(sb, "capsule_id", data.id, input.companyIds);
  },

  async updateCapsule(id, input) {
    const sb = await createSupabaseServer();
    const { error } = await sb.from("capsules").update(capsuleRow(input)).eq("id", id);
    if (error) return fail("No pudimos guardar la cápsula.");
    return syncAssignments(sb, "capsule_id", id, input.companyIds);
  },

  async deleteCapsule(id) {
    const sb = await createSupabaseServer();
    const { data } = await sb.from("capsules").select("video_path, thumbnail_path").eq("id", id).maybeSingle();
    const { error } = await sb.from("capsules").delete().eq("id", id);
    if (error) return fail("No pudimos borrar la cápsula.");
    // Limpieza de archivos (si falla no es grave).
    if (data?.video_path && !/^https?:/.test(data.video_path)) await sb.storage.from("videos").remove([data.video_path]);
    if (data?.thumbnail_path && !/^https?:/.test(data.thumbnail_path))
      await sb.storage.from("thumbnails").remove([data.thumbnail_path]);
    return OK;
  },

  async saveSettings(settings) {
    const sb = await createSupabaseServer();
    const { error } = await sb.from("app_settings").upsert({ id: 1, whatsapp_number: settings.whatsappNumber });
    return error ? fail("No pudimos guardar los ajustes.") : OK;
  },
};
