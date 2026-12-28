import Link from "next/link";
import { accessInfo, daysLeftLabel, formatDate } from "@/lib/dates";
import type { Company } from "@/lib/types";

export function ExpiryWarning({
  company,
  whatsappHref,
  canPayOnline,
}: {
  company: Company;
  whatsappHref: string | null;
  canPayOnline: boolean;
}) {
  const { status, daysLeft } = accessInfo(company);
  if (status !== "por_vencer" || !company.accessEnd) return null;
  return (
    <div role="status" className="flex flex-col gap-3 rounded-3xl border-2 border-manteca bg-manteca/25 p-5 sm:flex-row sm:items-center">
      <span className="text-2xl" aria-hidden>⏳</span>
      <p className="flex-1 font-semibold">
        Tu acceso vence el {formatDate(company.accessEnd)} ({daysLeftLabel(daysLeft)}). Renovalo para no quedarte sin pausas.
      </p>
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
        {canPayOnline && <Link href="/cuenta#pagar" className="btn-primary">Renovar online</Link>}
        {whatsappHref && (
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
            Por WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
