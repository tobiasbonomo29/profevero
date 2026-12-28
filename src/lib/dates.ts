// Fechas de acceso: siempre strings "YYYY-MM-DD" interpretados en hora de Argentina.

const TZ = "America/Argentina/Buenos_Aires";
const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export const WARNING_DAYS = 15;
export const NEW_BADGE_DAYS = 14;

export function todayAR(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

function toUTC(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUTC(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function diffDays(from: string, to: string): number {
  return Math.round((toUTC(to) - toUTC(from)) / 86_400_000);
}

export function addDays(date: string, days: number): string {
  return fromUTC(toUTC(date) + days * 86_400_000);
}

export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return fromUTC(target.getTime());
}

/** "30 de junio" (agrega el año si no es el actual). */
export function formatDate(date: string, opts: { year?: boolean } = {}): string {
  const [y, m, d] = date.split("-").map(Number);
  const showYear = opts.year ?? y !== Number(todayAR().slice(0, 4));
  return `${d} de ${MONTHS[m - 1]}${showYear ? ` de ${y}` : ""}`;
}

export type AccessStatus = "activa" | "por_vencer" | "vencida" | "pendiente" | "sin_activar";

export interface AccessInfo {
  status: AccessStatus;
  hasAccess: boolean;
  daysLeft: number;
}

export function accessInfo(
  company: { accessStart: string | null; accessEnd: string | null },
  today: string = todayAR(),
): AccessInfo {
  if (!company.accessStart || !company.accessEnd) return { status: "sin_activar", hasAccess: false, daysLeft: 0 };
  const daysLeft = diffDays(today, company.accessEnd);
  if (today < company.accessStart) return { status: "pendiente", hasAccess: false, daysLeft };
  if (daysLeft < 0) return { status: "vencida", hasAccess: false, daysLeft };
  if (daysLeft <= WARNING_DAYS) return { status: "por_vencer", hasAccess: true, daysLeft };
  return { status: "activa", hasAccess: true, daysLeft };
}

export function daysLeftLabel(daysLeft: number): string {
  if (daysLeft === 0) return "vence hoy";
  if (daysLeft === 1) return "queda 1 día";
  return `quedan ${daysLeft} días`;
}

export function isNew(publishedAt: string, today: string = todayAR()): boolean {
  return diffDays(todayAR(new Date(publishedAt)), today) < NEW_BADGE_DAYS;
}

/** Nueva fecha de fin al extender: suma desde el fin actual, o desde hoy si ya venció o nunca activó. */
export function extendedEnd(accessEnd: string | null, months: number, today: string = todayAR()): string {
  return addMonths(accessEnd && accessEnd >= today ? accessEnd : today, months);
}

/** "2026-12" del día en Argentina. */
export function monthKey(iso: string | Date = new Date()): string {
  return todayAR(typeof iso === "string" ? new Date(iso) : iso).slice(0, 7);
}

export function previousMonthKey(key: string = monthKey()): string {
  return addMonths(`${key}-01`, -1).slice(0, 7);
}

/** Lunes de la semana de una fecha YYYY-MM-DD. */
export function weekStart(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = domingo
  return addDays(date, -((dow + 6) % 7));
}

export function formatMonth(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "28/12 14:05" en hora de Argentina. */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatMoney(ars: number): string {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(ars);
}
