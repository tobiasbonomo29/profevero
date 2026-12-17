"use client";
import { useActionState } from "react";
import { Notice } from "@/components/admin/Notice";
import { saveSettingsAction } from "../actions";

export function SettingsForm({ whatsappNumber }: { whatsappNumber: string }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null);
  return (
    <form action={action} className="card flex flex-col gap-4 p-6">
      <div>
        <label htmlFor="whatsappNumber" className="label text-base">Tu WhatsApp para renovaciones</label>
        <input id="whatsappNumber" name="whatsappNumber" inputMode="tel" defaultValue={whatsappNumber} required className="input text-lg" placeholder="5491122334455" />
        <p className="mt-1 text-sm text-tinta/60">Con código de país y sin el 15. Ej.: 54 9 11 2233 4455. Lo usa el botón “Renovar por WhatsApp”.</p>
      </div>
      <Notice state={state} />
      <button disabled={pending} className="btn-primary w-full text-lg sm:w-fit">{pending ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}
