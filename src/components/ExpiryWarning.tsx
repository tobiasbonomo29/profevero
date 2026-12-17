import { accessInfo, daysLeftLabel, formatDate } from "@/lib/dates";
import type { Company } from "@/lib/types";

export function ExpiryWarning({ company, whatsappHref }: { company: Company; whatsappHref: string | null }) {
  const { status, daysLeft } = accessInfo(company);
  if (status !== "por_vencer") return null;
  return (
    <div role="status" className="flex flex-col gap-3 rounded-3xl border-2 border-manteca bg-manteca/25 p-5 sm:flex-row sm:items-center">
      <span className="text-2xl" aria-hidden>⏳</span>
      <p className="flex-1 font-semibold">
        Tu acceso vence el {formatDate(company.accessEnd)} ({daysLeftLabel(daysLeft)}). Escribile a la profe para
        renovarlo y que tu equipo no se quede sin pausas.
      </p>
      {whatsappHref && (
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-whatsapp shrink-0">
          Renovar por WhatsApp
        </a>
      )}
    </div>
  );
}
