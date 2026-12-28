import Link from "next/link";
import { redirect } from "next/navigation";
import { PlanCard } from "@/components/public/PlanCard";
import { getUser, homeFor } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { getGateway, salesOpen } from "@/lib/payments";
import { repo } from "@/lib/repo";
import { SignupForm } from "./SignupForm";

export default async function ContratarPage({ searchParams }: PageProps<"/contratar">) {
  const { plan: planId } = await searchParams;
  const user = await getUser();
  if (user) redirect(user.role === "admin" ? homeFor(user) : `/cuenta${typeof planId === "string" ? `?plan=${planId}` : ""}`);

  const [plan, settings] = await Promise.all([
    typeof planId === "string" ? repo.getPlan(planId) : null,
    repo.getSettings(),
  ]);
  if (!plan || !plan.active) redirect("/#planes");
  const open = salesOpen(settings);
  const gateway = getGateway();

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-5 py-10 md:grid-cols-[0.8fr_1.2fr]">
      <div className="flex flex-col gap-4">
        <Link href="/#planes" className="w-fit font-bold text-brand hover:underline">← Ver todos los planes</Link>
        <PlanCard plan={plan} cta={<p className="text-sm text-tinta/60">Se renueva mes a mes. Sin permanencia.</p>} />
      </div>
      <div className="card p-6 sm:p-8">
        <h1 className="text-3xl font-extrabold text-brand">Creá tu cuenta</h1>
        <p className="mt-1 text-tinta/75">
          {plan.audience === "empresa"
            ? "Un usuario para todo el equipo. Después del pago, ya pueden entrar."
            : "Tu usuario personal. Después del pago, ya podés entrar."}
        </p>
        {!open ? (
          <p className="mt-6 rounded-2xl bg-manteca/30 p-4 font-bold">
            La contratación online abre el {formatDate(settings.salesOpenFrom, { year: true })}. ¡Volvé ese día!
          </p>
        ) : !gateway ? (
          <p className="mt-6 rounded-2xl bg-manteca/30 p-4 font-bold">
            El pago online todavía no está habilitado. Escribile a la profe por WhatsApp para contratar.
          </p>
        ) : (
          <div className="mt-6">
            <SignupForm planId={plan.id} kind={plan.audience} gatewayLabel={gateway.label} />
          </div>
        )}
        <p className="mt-6 text-sm text-tinta/60">
          ¿Ya tenés cuenta? <Link href="/login" className="font-bold text-brand hover:underline">Ingresá</Link> y renová desde “Mi cuenta”.
        </p>
      </div>
    </div>
  );
}
