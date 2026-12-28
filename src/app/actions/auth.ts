"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { homeFor } from "@/lib/auth";
import { IS_DEMO } from "@/lib/config";
import { repo } from "@/lib/repo";
import { demoSwitchUser, resetDemoStore } from "@/lib/repo/demo";

export interface AuthState {
  error?: string;
  message?: string;
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const safeNext = (v: string) => (v.startsWith("/") && !v.startsWith("//") ? v : null);

export async function origin(): Promise<string> {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}

export async function login(_prev: AuthState | null, form: FormData): Promise<AuthState> {
  const email = str(form, "email");
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Completá tu email y contraseña." };
  const res = await repo.signIn(email, password);
  if (!res.ok) return { error: res.error };
  const user = await repo.getSessionUser();
  if (!user) {
    await repo.signOut();
    return { error: "Tu usuario no está vinculado a ninguna cuenta. Escribile a la profe." };
  }
  const next = safeNext(str(form, "volver"));
  redirect(next && (user.role === "admin" || !next.startsWith("/profe")) ? next : homeFor(user));
}

export async function logout() {
  await repo.signOut();
  redirect("/login");
}

export async function requestReset(_prev: AuthState | null, form: FormData): Promise<AuthState> {
  const email = str(form, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Revisá el email." };
  if (IS_DEMO) return { message: "En la demo no se mandan mails. Con la versión final te llega un link para elegir una contraseña nueva." };
  await repo.requestPasswordReset(email, `${await origin()}/auth/confirmar?siguiente=/cuenta/clave`);
  return { message: "Si hay una cuenta con ese email, te mandamos un link para elegir una contraseña nueva. Revisá también el spam." };
}

export async function switchDemoUser(form: FormData) {
  if (!IS_DEMO) return;
  await demoSwitchUser(String(form.get("userId")));
  const user = await repo.getSessionUser();
  redirect(user ? homeFor(user) : "/login");
}

export async function resetDemo() {
  if (!IS_DEMO) return;
  resetDemoStore();
  redirect("/");
}
