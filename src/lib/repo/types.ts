import type {
  AiProject,
  AnimationClip,
  Capsule,
  CapsuleInput,
  Company,
  CompanyAdminRow,
  CompanyDetail,
  CompanyInput,
  DashboardStats,
  NewCompanyInput,
  Payment,
  PaymentProviderId,
  PaymentRow,
  Plan,
  PlanInput,
  RequestStatus,
  Result,
  ResultWith,
  ServiceRequest,
  ServiceRequestInput,
  SessionUser,
  Settings,
  UsageReport,
} from "../types";

export interface NewPaymentInput {
  companyId: string;
  planId: string | null;
  amountArs: number;
  months: number;
  provider: PaymentProviderId;
  note?: string;
}

/**
 * Acceso a datos. Hay dos implementaciones: demo (en memoria) y Supabase.
 *
 * Los métodos del portal SIEMPRE devuelven vacío/null si el cliente no tiene
 * acceso vigente o la cápsula no le corresponde. En Supabase eso lo garantiza
 * Row Level Security (función can_view_capsule); en demo, lib/access.ts.
 */
export interface Repo {
  // ── Sesión y cuenta
  getSessionUser(): Promise<SessionUser | null>;
  signIn(email: string, password: string): Promise<Result>;
  signOut(): Promise<void>;
  /** Alta pública: crea usuario + cliente sin acceso (se activa al pagar) e inicia sesión. */
  signUp(input: NewCompanyInput): Promise<ResultWith<{ companyId: string }>>;
  changeOwnPassword(password: string): Promise<Result>;
  requestPasswordReset(email: string, redirectTo: string): Promise<Result>;

  // ── Público
  listPlans(activeOnly?: boolean): Promise<Plan[]>;
  getPlan(id: string): Promise<Plan | null>;
  getSettings(): Promise<Settings>;
  createServiceRequest(input: ServiceRequestInput): Promise<Result>;

  // ── Portal del cliente
  getOwnCompany(companyId: string): Promise<Company | null>;
  listVisibleCapsules(companyId: string): Promise<Capsule[]>;
  getVisibleCapsule(companyId: string, capsuleId: string): Promise<Capsule | null>;
  listViewedCapsuleIds(companyId: string): Promise<string[]>;
  markViewed(userId: string, companyId: string, capsuleId: string): Promise<Result>;
  getUsageReport(companyId: string): Promise<UsageReport>;
  listCompanyPayments(companyId: string): Promise<Payment[]>;
  setCompanyLogo(companyId: string, logo: { bytes: Uint8Array; type: string } | null): Promise<Result>;
  thumbnailUrl(path: string | null): string | null;
  logoUrl(path: string | null): string | null;

  // ── Pagos
  createPayment(input: NewPaymentInput): Promise<ResultWith<Payment>>;
  getPayment(id: string): Promise<Payment | null>;
  setPaymentProviderRef(id: string, ref: string): Promise<Result>;
  /** Uso interno del servidor (webhook): busca sin sesión. */
  findPaymentByRef(provider: PaymentProviderId, ref: string): Promise<Payment | null>;
  /** Uso interno del servidor, después de verificar con la pasarela. Idempotente. */
  approvePayment(id: string): Promise<Result>;
  rejectPayment(id: string): Promise<Result>;

  // ── Panel de la profe
  getDashboard(): Promise<DashboardStats>;
  listCompanies(): Promise<CompanyAdminRow[]>;
  getCompanyDetail(id: string): Promise<CompanyDetail | null>;
  createCompany(input: NewCompanyInput): Promise<ResultWith<{ companyId: string }>>;
  updateCompany(id: string, input: CompanyInput): Promise<Result>;
  setCompanyEnd(id: string, accessEnd: string): Promise<Result>;
  resetCompanyPassword(companyId: string, password: string): Promise<Result>;
  deleteCompany(id: string): Promise<Result>;
  listPayments(): Promise<PaymentRow[]>;
  listCapsules(): Promise<Capsule[]>;
  getCapsule(id: string): Promise<Capsule | null>;
  createCapsule(input: CapsuleInput): Promise<ResultWith<{ id: string }>>;
  updateCapsule(id: string, input: CapsuleInput): Promise<Result>;
  deleteCapsule(id: string): Promise<Result>;
  savePlan(id: string | null, input: PlanInput): Promise<Result>;
  listServiceRequests(): Promise<ServiceRequest[]>;
  setServiceRequestStatus(id: string, status: RequestStatus): Promise<Result>;
  saveSettings(settings: Settings): Promise<Result>;

  // ── Estudio IA (solo la profe)
  listAiProjects(): Promise<AiProject[]>;
  getAiProject(id: string): Promise<AiProject | null>;
  saveAiProject(project: AiProject): Promise<Result>;
  deleteAiProject(id: string): Promise<Result>;
  listClips(): Promise<AnimationClip[]>;
  saveClip(clip: AnimationClip): Promise<Result>;
  deleteClip(id: string): Promise<Result>;
  /** Para el reproductor: los clips no son secretos, pero solo se sirven con sesión. */
  getClipsByIds(ids: string[]): Promise<AnimationClip[]>;
  /** Video del Estudio IA elegido para el banner de la portada (público a propósito). */
  getPromoProject(): Promise<{ project: AiProject; clips: AnimationClip[] } | null>;
  /** Proyecto de IA de una cápsula que el cliente PUEDE ver (RLS). */
  getVisibleAiProject(companyId: string, capsule: Capsule): Promise<AiProject | null>;
}
