import Link from "next/link";
import { formatMoney } from "@/lib/dates";
import type { Plan } from "@/lib/types";

export function PlanCard({ plan, highlight = false, cta }: { plan: Plan; highlight?: boolean; cta: React.ReactNode }) {
  return (
    <article
      className={`card flex flex-col gap-4 p-6 ${highlight ? "ring-4 ring-manteca" : ""}`}
    >
      {highlight && <span className="chip w-fit bg-manteca text-tinta">Más elegido</span>}
      <div>
        <h3 className="text-xl font-extrabold text-brand">{plan.name}</h3>
        <p className="mt-1 text-tinta/75">{plan.description}</p>
      </div>
      <p>
        <span className="text-4xl font-extrabold text-tinta">{formatMoney(plan.priceArs)}</span>
        <span className="font-bold text-tinta/60"> /mes</span>
      </p>
      <ul className="flex flex-1 flex-col gap-2">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2">
            <span className="text-brand" aria-hidden>✓</span>
            {f}
          </li>
        ))}
      </ul>
      {cta}
    </article>
  );
}

export function PlanCta({ planId, open, whatsapp }: { planId: string; open: boolean; whatsapp: string | null }) {
  if (open) return <Link href={`/contratar?plan=${planId}`} className="btn-primary text-lg">Contratar</Link>;
  return whatsapp ? (
    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn-whatsapp text-lg">Consultar por WhatsApp</a>
  ) : (
    <span className="btn-soft text-lg">Muy pronto</span>
  );
}
