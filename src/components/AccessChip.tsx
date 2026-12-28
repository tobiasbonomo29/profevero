import { accessInfo, daysLeftLabel, formatDate } from "@/lib/dates";
import type { Company } from "@/lib/types";

type Dates = Pick<Company, "accessStart" | "accessEnd">;

export function AccessChip({ company }: { company: Dates }) {
  const { status, daysLeft } = accessInfo(company);
  if (!company.accessEnd) return null;
  const warn = status === "por_vencer";
  return (
    <span
      className={`inline-flex items-start gap-2 rounded-2xl px-4 py-1.5 text-sm font-bold ${
        warn ? "bg-manteca/40 text-tinta" : "bg-brand/10 text-brand"
      }`}
    >
      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${warn ? "bg-[#d9a400]" : "bg-brand"}`} aria-hidden />
      <span>Acceso hasta el {formatDate(company.accessEnd)} · {daysLeftLabel(daysLeft)}</span>
    </span>
  );
}

const STATUS_STYLES = {
  activa: { label: "Activa", cls: "bg-brand/10 text-brand" },
  por_vencer: { label: "Por vencer", cls: "bg-manteca/45 text-tinta" },
  vencida: { label: "Vencida", cls: "bg-durazno/40 text-[#8a3a22]" },
  pendiente: { label: "Todavía no empieza", cls: "bg-turquesa/15 text-turquesa" },
  sin_activar: { label: "Sin pagar", cls: "bg-tinta/10 text-tinta/70" },
} as const;

export function StatusBadge({ company }: { company: Dates }) {
  const s = STATUS_STYLES[accessInfo(company).status];
  return <span className={`whitespace-nowrap rounded-full px-3 py-1 text-sm font-extrabold ${s.cls}`}>{s.label}</span>;
}
