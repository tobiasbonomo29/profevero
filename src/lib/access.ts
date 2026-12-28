import { LEVEL_RANK } from "./categories";
import { accessInfo } from "./dates";
import type { Capsule, Company } from "./types";

/*
 * Regla única de visibilidad de contenido. La usa el modo demo y la replica
 * la función SQL can_view_capsule (Row Level Security) en Supabase.
 *  1. El cliente tiene que tener acceso vigente (pagó y no venció).
 *  2. La cápsula tiene que estar publicada (publish_at ya pasó).
 *  3. La cápsula tiene que estar dirigida a su tipo de cliente.
 *  4. Particulares: solo ven cápsulas de su nivel o de niveles anteriores.
 *     Las empresas ven todo (todas las empresas ven lo mismo).
 */
export function canViewCapsule(company: Company, capsule: Capsule, now: Date = new Date()): boolean {
  if (!accessInfo(company).hasAccess) return false;
  if (new Date(capsule.publishAt) > now) return false;
  if (capsule.audience === "empresas" && company.kind !== "empresa") return false;
  if (capsule.audience === "particulares" && company.kind !== "particular") return false;
  if (company.kind === "particular" && capsule.level) {
    const mine = company.level ? LEVEL_RANK[company.level] : LEVEL_RANK.inicial;
    if (LEVEL_RANK[capsule.level] > mine) return false;
  }
  return true;
}

export function isPublished(capsule: Capsule, now: Date = new Date()): boolean {
  return new Date(capsule.publishAt) <= now;
}
