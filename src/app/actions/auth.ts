"use server";
import { redirect } from "next/navigation";
import { IS_DEMO } from "@/lib/config";
import { repo } from "@/lib/repo";
import { demoSwitchUser } from "@/lib/repo/demo";

export async function login(_prev: string | null, form: FormData): Promise<string | null> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!email || !password) return "Completá tu email y contraseña.";
  const res = await repo.signIn(email, password);
  if (!res.ok) return res.error;
  const user = await repo.getSessionUser();
  if (!user) {
    await repo.signOut();
    return "Tu usuario no está vinculado a ninguna empresa. Escribile a la profe.";
  }
  redirect(user.role === "admin" ? "/profe" : "/");
}

export async function logout() {
  await repo.signOut();
  redirect("/login");
}

export async function switchDemoUser(form: FormData) {
  if (!IS_DEMO) return;
  await demoSwitchUser(String(form.get("userId")));
  const user = await repo.getSessionUser();
  redirect(user?.role === "admin" ? "/profe" : "/");
}
