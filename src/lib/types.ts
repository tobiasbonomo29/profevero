export type Role = "admin" | "company";

/** Tipo de cliente: una empresa (un usuario compartido) o una persona particular. */
export type ClientKind = "empresa" | "particular";

export type Level = "inicial" | "intermedio" | "avanzado";

export type CategoryId = "cuello-hombros" | "espalda" | "piernas" | "manos";

/** A quién está dirigida una cápsula. */
export type Audience = "todos" | "empresas" | "particulares";

export interface Company {
  id: string;
  kind: ClientKind;
  /** Nombre de la empresa o de la persona. */
  name: string;
  contactName: string;
  phone: string;
  /** Plan contratado (precio mensual). */
  planId: string | null;
  /** Nivel del particular (viene del plan). Las empresas ven todos los niveles. */
  level: Level | null;
  /** Ruta/URL del logo (solo empresas). */
  logoPath: string | null;
  /** YYYY-MM-DD. null = todavía no activó (no pagó ningún mes). */
  accessStart: string | null;
  /** YYYY-MM-DD. null = todavía no activó. */
  accessEnd: string | null;
  createdAt: string;
}

export interface Capsule {
  id: string;
  title: string;
  category: CategoryId;
  level: Level | null;
  audience: Audience;
  durationMinutes: number;
  description: string;
  steps: string[];
  /** Ruta dentro del bucket privado "videos" o URL externa (https://…). */
  videoPath: string | null;
  /** Video armado en el Estudio IA (voz + música + subtítulos + animaciones). */
  aiProjectId: string | null;
  /** Ruta dentro del bucket "thumbnails" o URL externa. Opcional. */
  thumbnailPath: string | null;
  /** ISO. Antes de esta fecha nadie la ve (publicación programada). */
  publishAt: string;
  createdAt: string;
}

export interface SessionUser {
  userId: string;
  email: string;
  role: Role;
  companyId: string | null;
}

export interface Plan {
  id: string;
  audience: ClientKind;
  name: string;
  level: Level | null;
  /** Precio por mes, en pesos. */
  priceArs: number;
  description: string;
  features: string[];
  active: boolean;
  sortOrder: number;
}

export type PaymentStatus = "pendiente" | "aprobado" | "rechazado";
export type PaymentProviderId = "nave" | "demo" | "manual";

export interface Payment {
  id: string;
  companyId: string;
  planId: string | null;
  amountArs: number;
  months: number;
  status: PaymentStatus;
  provider: PaymentProviderId;
  providerRef: string | null;
  note: string;
  createdAt: string;
  paidAt: string | null;
}

export interface PaymentRow extends Payment {
  companyName: string;
  planName: string | null;
}

export type ServiceKind = "mindfulness" | "pausas-presenciales";
export type RequestStatus = "nuevo" | "contactado" | "cerrado";

/** Pedido de servicio presencial (mindfulness / packs por día). */
export interface ServiceRequest {
  id: string;
  companyId: string | null;
  service: ServiceKind;
  name: string;
  organization: string;
  email: string;
  phone: string;
  days: number;
  preferredDate: string | null;
  message: string;
  status: RequestStatus;
  createdAt: string;
}

export interface Settings {
  /** Número de WhatsApp con código de país, ej. 5491122334455 */
  whatsappNumber: string;
  /** Desde esta fecha (YYYY-MM-DD) se puede contratar y pagar online. */
  salesOpenFrom: string;
  /** Banner de la portada (ej.: saludo de fiestas). */
  promoEnabled: boolean;
  promoTitle: string;
  promoText: string;
  /** Video del banner: link MP4 o id de proyecto del Estudio IA ("ai:<id>"). */
  promoVideo: string;
  disclaimer: string;
  /** ElevenLabs: id de la voz clonada de la profe. */
  voiceId: string;
  /** Imagen de la caricatura que se anima (ruta en "thumbnails" o URL). Vacío = la de fábrica. */
  characterImage: string;
}

export interface CompanyAdminRow extends Company {
  email: string | null;
  planName: string | null;
  viewsThisMonth: number;
  lastPaymentAt: string | null;
}

export interface CompanyDetail extends Company {
  email: string | null;
}

export interface CompanyInput {
  kind: ClientKind;
  name: string;
  contactName: string;
  phone: string;
  planId: string | null;
  accessStart: string | null;
  accessEnd: string | null;
}

export interface NewCompanyInput extends CompanyInput {
  email: string;
  password: string;
}

export interface CapsuleInput {
  title: string;
  category: CategoryId;
  level: Level | null;
  audience: Audience;
  durationMinutes: number;
  description: string;
  steps: string[];
  videoPath: string | null;
  aiProjectId: string | null;
  thumbnailPath: string | null;
  publishAt: string;
}

export interface PlanInput {
  audience: ClientKind;
  name: string;
  level: Level | null;
  priceArs: number;
  description: string;
  features: string[];
  active: boolean;
  sortOrder: number;
}

export interface ServiceRequestInput {
  companyId: string | null;
  service: ServiceKind;
  name: string;
  organization: string;
  email: string;
  phone: string;
  days: number;
  preferredDate: string | null;
  message: string;
}

/** Una vista = una pausa hecha (se registran todas, para los reportes). */
export interface ViewEvent {
  companyId: string;
  capsuleId: string;
  viewedAt: string;
}

export interface UsageReport {
  thisMonth: number;
  lastMonth: number;
  total: number;
  /** Pausas por semana, las últimas 8 semanas (la última es la actual). */
  weekly: { weekStart: string; count: number }[];
  topCapsules: { capsuleId: string; title: string; count: number }[];
}

export interface DashboardStats {
  activeClients: number;
  expiringSoon: number;
  expired: number;
  pendingActivation: number;
  revenueThisMonth: number;
  revenueLastMonth: number;
  pausesThisMonth: number;
  newRequests: number;
  scheduledCapsules: number;
}

// ───────────── Estudio IA ─────────────

export type AiStatus = "borrador" | "generando" | "listo" | "error";

/** Clip animado reutilizable (biblioteca). */
export interface AnimationClip {
  id: string;
  label: string;
  prompt: string;
  /** Ruta en storage o URL. null mientras se genera. */
  videoPath: string | null;
  status: "generando" | "listo" | "error";
  /** Id del pedido en el proveedor de video (para consultar el estado). */
  requestId: string | null;
  error: string | null;
  createdAt: string;
}

export interface AiScene {
  id: string;
  /** Texto que dice la profe en esta escena. */
  text: string;
  /** Clip de la biblioteca que se ve mientras habla. */
  clipId: string | null;
  /** Animación sugerida por la IA cuando no hay un clip que sirva (en inglés, para el generador). */
  suggestion: string;
  /** Segundos (se calculan con los tiempos de la voz). */
  start: number;
  end: number;
}

export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

export interface AiProject {
  id: string;
  title: string;
  /** Datos de partida (de la cápsula). */
  brief: string;
  scenes: AiScene[];
  voicePath: string | null;
  voiceDuration: number;
  subtitles: SubtitleCue[];
  musicPath: string | null;
  musicPrompt: string;
  /** 0–1. Volumen de la música de fondo (bajita por defecto). */
  musicVolume: number;
  /** true = voz de prueba del navegador (sin ElevenLabs configurado). */
  simulatedVoice: boolean;
  status: AiStatus;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Lo que necesita el reproductor para armar el video en vivo. */
export interface AiPlayback {
  voiceUrl: string | null;
  musicUrl: string | null;
  musicVolume: number;
  duration: number;
  scenes: { start: number; end: number; text: string; clipUrl: string | null }[];
  subtitles: SubtitleCue[];
  simulatedVoice: boolean;
}

export type Result = { ok: true } | { ok: false; error: string };
export type ResultWith<T> = { ok: true; data: T } | { ok: false; error: string };
