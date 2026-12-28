import { requireAdmin } from "@/lib/auth";
import { repo } from "@/lib/repo";
import { PlanForm } from "./PlanForm";

export default async function PlanesPage() {
  await requireAdmin();
  const plans = await repo.listPlans(false);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-extrabold text-brand">Planes y precios</h1>
        <p className="text-lg text-tinta/75">Lo que ve la gente en la web al contratar. Los precios son por mes.</p>
      </div>
      {(["empresa", "particular"] as const).map((aud) => (
        <section key={aud} className="flex flex-col gap-3">
          <h2 className="text-2xl font-extrabold">{aud === "empresa" ? "🏢 Empresas" : "👤 Particulares"}</h2>
          {plans.filter((p) => p.audience === aud).map((p) => (
            <details key={p.id} className="card p-5">
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                <span className="text-lg font-extrabold">{p.name}{!p.active && <span className="ml-2 rounded-full bg-tinta/10 px-3 py-0.5 text-sm">oculto</span>}</span>
                <span className="text-lg font-extrabold text-brand">${p.priceArs.toLocaleString("es-AR")}/mes</span>
              </summary>
              <div className="mt-4"><PlanForm plan={p} /></div>
            </details>
          ))}
        </section>
      ))}
      <details className="card p-5">
        <summary className="cursor-pointer text-lg font-extrabold">+ Nuevo plan</summary>
        <div className="mt-4"><PlanForm plan={null} /></div>
      </details>
    </div>
  );
}
