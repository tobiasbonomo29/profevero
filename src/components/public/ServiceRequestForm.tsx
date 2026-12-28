"use client";
import { useActionState } from "react";
import { sendServiceRequest } from "@/app/actions/public";
import { Notice } from "@/components/admin/Notice";
import { DAY_PACKS, SERVICES } from "@/lib/categories";

export function ServiceRequestForm({
  defaults,
  compact = false,
}: {
  defaults?: { name?: string; organization?: string; email?: string; phone?: string };
  compact?: boolean;
}) {
  const [state, action, pending] = useActionState(sendServiceRequest, null);
  if (state?.message) return <Notice state={state} />;
  return (
    <form action={action} className="flex flex-col gap-4">
      <fieldset>
        <legend className="label">¿Qué te interesa?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(SERVICES) as (keyof typeof SERVICES)[]).map((k, i) => (
            <label key={k} className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-brand/10 bg-white p-3 has-checked:border-brand has-checked:bg-brand/5">
              <input type="radio" name="service" value={k} defaultChecked={i === 0} className="mt-1 size-5 accent-brand" />
              <span>
                <span className="font-bold">{SERVICES[k].icon} {SERVICES[k].label}</span>
                {!compact && <span className="block text-sm text-tinta/65">{SERVICES[k].text}</span>}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Pack de días</legend>
        <div className="flex flex-wrap gap-2">
          {DAY_PACKS.map((d, i) => (
            <label key={d} className="cursor-pointer rounded-2xl border-2 border-brand/10 bg-white px-4 py-2 font-bold has-checked:border-brand has-checked:bg-brand has-checked:text-white">
              <input type="radio" name="days" value={d} defaultChecked={i === 0} className="sr-only" />
              {d} {d === 1 ? "día" : "días"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="sr-name" className="label">Tu nombre</label>
          <input id="sr-name" name="name" required defaultValue={defaults?.name} className="input" />
        </div>
        <div>
          <label htmlFor="sr-org" className="label">Empresa (opcional)</label>
          <input id="sr-org" name="organization" defaultValue={defaults?.organization} className="input" />
        </div>
        <div>
          <label htmlFor="sr-email" className="label">Email</label>
          <input id="sr-email" name="email" type="email" required defaultValue={defaults?.email} className="input" />
        </div>
        <div>
          <label htmlFor="sr-phone" className="label">WhatsApp</label>
          <input id="sr-phone" name="phone" inputMode="tel" defaultValue={defaults?.phone} className="input" placeholder="11 2233 4455" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="sr-date" className="label">¿Desde cuándo? (opcional)</label>
          <input id="sr-date" name="preferredDate" type="date" className="input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="sr-msg" className="label">Contanos un poco (opcional)</label>
          <textarea id="sr-msg" name="message" rows={3} className="input" placeholder="Cuántas personas son, qué días y horarios les quedan cómodos…" />
        </div>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <Notice state={state} />
      <button disabled={pending} className="btn-primary text-lg sm:w-fit">{pending ? "Enviando…" : "Pedir presupuesto"}</button>
    </form>
  );
}
