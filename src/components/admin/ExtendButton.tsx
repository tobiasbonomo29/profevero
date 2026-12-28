"use client";
import { useActionState } from "react";
import { extendCompanyAction } from "@/app/profe/actions";

/** Extender a mano. "1 mes" es lo habitual (suscripción mensual). */
export function ExtendButtons({ companyId, compact = false }: { companyId: string; compact?: boolean }) {
  const [state, action, pending] = useActionState(async (_: unknown, form: FormData) => extendCompanyAction(companyId, Number(form.get("months"))), null);
  return (
    <form action={action} className="flex flex-col gap-1">
      <div className={`grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-3"}`}>
        {(compact ? [1, 3] : [1, 3, 12]).map((m) => (
          <button key={m} name="months" value={m} disabled={pending} className={m === 1 ? "btn-primary px-3" : "btn-soft px-3"}>
            +{m === 12 ? "1 año" : `${m} ${m === 1 ? "mes" : "meses"}`}
          </button>
        ))}
      </div>
      {state?.message && <p role="status" className="text-center text-sm font-bold text-brand">✓ {state.message}</p>}
      {state?.error && <p role="alert" className="text-center text-sm font-bold text-[#8a3a22]">{state.error}</p>}
    </form>
  );
}
