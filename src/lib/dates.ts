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

export type AccessStatus = "activa" | "por_vencer" | "vencida" | "pendiente";

export interface AccessInfo {
  status: AccessStatus;
  hasAccess: boolean;
  daysLeft: number;
}

export function accessInfo(
  company: { accessStart: string; accessEnd: string },
  today: string = todayAR(),
): AccessInfo {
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

export function isNew(assignedAt: string, today: string = todayAR()): boolean {
  return diffDays(todayAR(new Date(assignedAt)), today) < NEW_BADGE_DAYS;
}

/** Nueva fecha de fin al extender: suma desde el fin actual, o desde hoy si ya venció. */
export function extendedEnd(accessEnd: string, months: number, today: string = todayAR()): string {
  return addMonths(accessEnd >= today ? accessEnd : today, months);
}
