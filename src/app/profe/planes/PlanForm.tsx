"use client";
import { useActionState, useState } from "react";
import { Notice } from "@/components/admin/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { LEVELS } from "@/lib/categories";
import type { Plan } from "@/lib/types";
import { savePlanAction } from "../actions";

export function PlanForm({ plan }: { plan: Plan | null }) {
  const [state, action] = useActionState(savePlanAction.bind(null, plan?.id ?? null), null);
  const [audience, setAudience] = useState(plan?.audience ?? "particular");
  const uid = plan?.id ?? "nuevo";
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`aud-${uid}`}>Para</label>
          <select id={`aud-${uid}`} name="audience" className="input" value={audience} onChange={(e) => setAudience(e.target.value as Plan["audience"])}>
            <option value="empresa">Empresas</option>
            <option value="particular">Particulares</option>
          </select>
        </div>
        {audience === "particular" && (
          <div>
            <label className="label" htmlFor={`lvl-${uid}`}>Nivel (ve este nivel y los anteriores)</label>
            <select id={`lvl-${uid}`} name="level" className="input" defaultValue={plan?.level ?? "intermedio"}>
              {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="label" htmlFor={`name-${uid}`}>Nombre</label>
          <input id={`name-${uid}`} name="name" className="input" defaultValue={plan?.name} required />
        </div>
        <div>
          <label className="label" htmlFor={`price-${uid}`}>Precio por mes ($)</label>
          <input id={`price-${uid}`} name="priceArs" inputMode="numeric" className="input" defaultValue={plan?.priceArs} required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor={`desc-${uid}`}>Descripción corta</label>
        <input id={`desc-${uid}`} name="description" className="input" defaultValue={plan?.description} />
      </div>
      <div>
        <label className="label" htmlFor={`feat-${uid}`}>Qué incluye (uno por renglón)</label>
        <textarea id={`feat-${uid}`} name="features" rows={4} className="input" defaultValue={plan?.features.join("\n")} />
      </div>
      <div className="flex flex-wrap items-center gap-6">
        <label className="flex items-center gap-3 font-bold">
          <input type="checkbox" name="active" defaultChecked={plan?.active ?? true} className="size-5 accent-brand" /> Se ve en la web
        </label>
        <label className="flex items-center gap-2 font-bold">
          Orden <input name="sortOrder" inputMode="numeric" className="input w-20" defaultValue={plan?.sortOrder ?? 0} />
        </label>
      </div>
      <Notice state={state} />
      <SubmitButton>{plan ? "Guardar cambios" : "Crear plan"}</SubmitButton>
    </form>
  );
}
