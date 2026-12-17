export type Role = "admin" | "company";

export type CategoryId =
  | "cuello-hombros"
  | "espalda"
  | "piernas"
  | "manos"
  | "mindfulness";

export interface Company {
  id: string;
  name: string;
  /** YYYY-MM-DD */
  accessStart: string;
  /** YYYY-MM-DD */
  accessEnd: string;
}

export interface Capsule {
  id: string;
  title: string;
  category: CategoryId;
  durationMinutes: number;
  description: string;
  steps: string[];
  /** Ruta dentro del bucket privado "videos" o URL externa (https://…). */
  videoPath: string | null;
  /** Ruta dentro del bucket "thumbnails" o URL externa. Opcional. */
  thumbnailPath: string | null;
  createdAt: string;
}

export interface AssignedCapsule extends Capsule {
  assignedAt: string;
}

export interface SessionUser {
  userId: string;
  email: string;
  role: Role;
  companyId: string | null;
}

export interface Settings {
  /** Número de WhatsApp con código de país, ej. 5491122334455 */
  whatsappNumber: string;
}

export interface CompanyAdminRow extends Company {
  email: string | null;
  assignedCount: number;
  viewedCount: number;
}

export interface CompanyDetail extends Company {
  email: string | null;
  capsuleIds: string[];
}

export interface CapsuleWithCompanies extends Capsule {
  companyIds: string[];
}

export interface CompanyInput {
  name: string;
  accessStart: string;
  accessEnd: string;
  capsuleIds: string[];
}

export interface NewCompanyInput extends CompanyInput {
  email: string;
  password: string;
}

export interface CapsuleInput {
  title: string;
  category: CategoryId;
  durationMinutes: number;
  description: string;
  steps: string[];
  videoPath: string | null;
  thumbnailPath: string | null;
  companyIds: string[];
}

export type Result = { ok: true } | { ok: false; error: string };
