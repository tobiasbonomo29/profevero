import type {
  AssignedCapsule,
  CapsuleInput,
  CapsuleWithCompanies,
  Company,
  CompanyAdminRow,
  CompanyDetail,
  CompanyInput,
  NewCompanyInput,
  Result,
  SessionUser,
  Settings,
} from "../types";

/**
 * Acceso a datos. Hay dos implementaciones: demo (en memoria) y Supabase.
 *
 * Los métodos de empresa SIEMPRE deben devolver vacío/null si la empresa no
 * tiene acceso vigente. En Supabase eso lo garantiza Row Level Security.
 */
export interface Repo {
  // Sesión
  getSessionUser(): Promise<SessionUser | null>;
  signIn(email: string, password: string): Promise<Result>;
  signOut(): Promise<void>;

  // Vista de empresa
  getOwnCompany(companyId: string): Promise<Company | null>;
  listCompanyCapsules(companyId: string): Promise<AssignedCapsule[]>;
  getCompanyCapsule(companyId: string, capsuleId: string): Promise<AssignedCapsule | null>;
  listViewedCapsuleIds(userId: string): Promise<string[]>;
  markViewed(userId: string, capsuleId: string): Promise<Result>;
  /** Link de reproducción (firmado, corta duración) para una cápsula ya autorizada. */
  getPlaybackUrl(capsule: AssignedCapsule): Promise<string | null>;
  thumbnailUrl(path: string | null): string | null;
  getSettings(): Promise<Settings>;

  // Panel de la profe
  listCompanies(): Promise<CompanyAdminRow[]>;
  getCompanyDetail(id: string): Promise<CompanyDetail | null>;
  createCompany(input: NewCompanyInput): Promise<Result>;
  updateCompany(id: string, input: CompanyInput): Promise<Result>;
  setCompanyEnd(id: string, accessEnd: string): Promise<Result>;
  resetCompanyPassword(companyId: string, password: string): Promise<Result>;
  listCapsules(): Promise<CapsuleWithCompanies[]>;
  getCapsule(id: string): Promise<CapsuleWithCompanies | null>;
  createCapsule(input: CapsuleInput): Promise<Result>;
  updateCapsule(id: string, input: CapsuleInput): Promise<Result>;
  deleteCapsule(id: string): Promise<Result>;
  saveSettings(settings: Settings): Promise<Result>;
}
