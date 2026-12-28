import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { repo } from "./repo";
import type { SessionUser } from "./types";

/** Usuario actual (una sola lectura por request). */
export const getUser = cache(() => repo.getSessionUser());

export const homeFor = (user: SessionUser) => (user.role === "admin" ? "/profe" : "/pausas");

export async function requireCompanyUser(): Promise<SessionUser & { companyId: string }> {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/profe");
  if (!user.companyId) redirect("/login");
  return user as SessionUser & { companyId: string };
}

/** Usar al inicio de CADA página y server action del panel: son endpoints públicos. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/pausas");
  return user;
}
