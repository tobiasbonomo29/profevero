"use client";
import { startTransition, useActionState } from "react";
import { deleteCompanyAction, type FormState } from "@/app/profe/actions";
import { formatMoney } from "@/lib/dates";
import type { Plan } from "@/lib/types";
import { Notice } from "./Notice";

type Action = (prev: FormState | null, form: FormData) => Promise<FormState>;

export function ManualPaymentForm({ action, plans, planId }: { action: Action; plans: Plan[]; planId: string | null }) {
  const [state, formAction, pending] = useActionState(action, null);
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="mp-plan" className="label">Plan</label>
          <select id="mp-plan" name="planId" defaultValue={plan?.id} className="input">
            {plans.map((p) => (
              <option key={p.id} value={p.id}>{p.name} · {formatMoney(p.priceArs)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="mp-months" className="label">Meses</label>
          <select id="mp-months" name="months" defaultValue="1" className="input">
            {[1, 2, 3, 6, 12].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="mp-amount" className="label">Monto total ($)</label>
          <input id="mp-amount" name="amount" inputMode="numeric" defaultValue={plan?.priceArs ?? ""} className="input" />
        </div>
      </div>
      <div>
        <label htmlFor="mp-note" className="label">Nota</label>
        <input id="mp-note" name="note" placeholder="Transferencia, efectivo…" className="input" />
      </div>
      <Notice state={state} />
      <button disabled={pending} className="btn-primary text-lg sm:w-fit">{pending ? "Registrando…" : "Registrar pago y extender"}</button>
    </form>
  );
}

export function AdminLogoForm({ action, current }: { action: Action; current: string | null }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="flex flex-col gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {current && <img src={current} alt="Logo" className="h-14 w-fit max-w-[200px] rounded-xl bg-white object-contain p-2 shadow-suave" />}
      <input name="logo" type="file" accept="image/*" aria-label="Logo" className="input text-base file:mr-3 file:rounded-xl file:border-0 file:bg-brand/10 file:px-3 file:py-2 file:font-bold file:text-brand" />
      <Notice state={state} />
      <div className="flex gap-2">
        <button disabled={pending} className="btn-primary">{pending ? "Subiendo…" : "Guardar logo"}</button>
        {current && <button name="remove" value="1" disabled={pending} className="btn text-[#8a3a22] hover:bg-durazno/20">Sacar</button>}
      </div>
    </form>
  );
}

export function DeleteClientButton({ id, name }: { id: string; name: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        if (confirm(`¿Borrar a “${name}”? Se borra su usuario, sus pagos y su historial. No se puede deshacer.`)) {
          startTransition(() => deleteCompanyAction(id));
        }
      }}
      className="btn w-fit text-[#8a3a22] hover:bg-durazno/20"
    >
      Borrar cliente
    </button>
  );
}
