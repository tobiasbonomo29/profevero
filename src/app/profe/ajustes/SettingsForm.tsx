"use client";
import { useActionState, useState } from "react";
import { Notice } from "@/components/admin/Notice";
import type { Settings } from "@/lib/types";
import { saveSettingsAction } from "../actions";

export function SettingsForm({ settings, projects }: { settings: Settings; projects: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null);
  const [promo, setPromo] = useState(settings.promoEnabled);
  const isAi = settings.promoVideo.startsWith("ai:");
  return (
    <form action={action} className="flex flex-col gap-5">
      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">Contacto y ventas</h2>
        <div>
          <label htmlFor="whatsappNumber" className="label text-base">Tu WhatsApp</label>
          <input id="whatsappNumber" name="whatsappNumber" inputMode="tel" defaultValue={settings.whatsappNumber} required className="input text-lg" placeholder="5491122334455" />
          <p className="mt-1 text-sm text-tinta/60">Con código de país y sin el 15. Lo usan los botones de WhatsApp de la web y de los avisos.</p>
        </div>
        <div>
          <label htmlFor="salesOpenFrom" className="label text-base">Se puede contratar y pagar online desde</label>
          <input id="salesOpenFrom" name="salesOpenFrom" type="date" defaultValue={settings.salesOpenFrom} required className="input text-lg" />
          <p className="mt-1 text-sm text-tinta/60">Antes de esta fecha, la web muestra los planes pero invita a escribirte por WhatsApp.</p>
        </div>
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">Banner de la portada</h2>
        <label className="flex items-center gap-3 text-lg font-bold">
          <input type="checkbox" name="promoEnabled" checked={promo} onChange={(e) => setPromo(e.target.checked)} className="size-6 accent-brand" />
          Mostrar banner (saludo de fiestas, novedades…)
        </label>
        <fieldset disabled={!promo} className="flex flex-col gap-4 disabled:opacity-50">
          <div>
            <label htmlFor="promoTitle" className="label text-base">Título</label>
            <input id="promoTitle" name="promoTitle" defaultValue={settings.promoTitle} className="input" />
          </div>
          <div>
            <label htmlFor="promoText" className="label text-base">Texto</label>
            <textarea id="promoText" name="promoText" rows={3} defaultValue={settings.promoText} className="input" />
          </div>
          <div>
            <label htmlFor="promoVideo" className="label text-base">Video</label>
            <select id="promoVideo" name="promoVideo" defaultValue={isAi ? settings.promoVideo : ""} className="input">
              <option value="">Sin video</option>
              {projects.map((p) => <option key={p.id} value={`ai:${p.id}`}>✨ {p.title}</option>)}
            </select>
            <p className="mt-1 text-sm text-tinta/60">Los videos se crean en el Estudio IA.</p>
          </div>
        </fieldset>
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">Aviso de salud</h2>
        <textarea name="disclaimer" rows={3} defaultValue={settings.disclaimer} className="input" aria-label="Aviso de salud que se ve al pie de la web" />
      </section>

      <Notice state={state} />
      <button disabled={pending} className="btn-primary w-full text-lg sm:w-fit">{pending ? "Guardando…" : "Guardar ajustes"}</button>
    </form>
  );
}
