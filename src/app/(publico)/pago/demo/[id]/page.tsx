import { notFound, redirect } from "next/navigation";
import { SubmitButton } from "@/components/SubmitButton";
import { IS_DEMO } from "@/lib/config";
import { formatMoney } from "@/lib/dates";
import { repo } from "@/lib/repo";

/** Checkout simulado (solo en la demo): reemplaza a la pantalla de pago de Nave. */
export default async function DemoCheckoutPage({ params }: PageProps<"/pago/demo/[id]">) {
  if (!IS_DEMO) notFound();
  const { id } = await params;
  const payment = await repo.getPayment(id);
  if (!payment) notFound();
  const plan = payment.planId ? await repo.getPlan(payment.planId) : null;

  async function decide(form: FormData) {
    "use server";
    if (!IS_DEMO) return;
    if (form.get("ok") === "1") await repo.approvePayment(id);
    else await repo.rejectPayment(id);
    redirect(`/pago/resultado?id=${id}`);
  }

  return (
    <div className="mx-auto max-w-md px-5 py-12">
      <div className="card overflow-hidden">
        <div className="bg-[#1d2b4f] px-6 py-4 text-white">
          <p className="text-xs font-bold uppercase tracking-widest text-white/70">Simulación de checkout</p>
          <p className="text-xl font-extrabold">Nave · Galicia</p>
        </div>
        <div className="flex flex-col gap-4 p-6">
          <p className="text-tinta/75">Pausas Activas Profe Veru · {plan?.name ?? "Plan"} · 1 mes</p>
          <p className="text-4xl font-extrabold">{formatMoney(payment.amountArs)}</p>
          <p className="rounded-2xl bg-manteca/30 p-3 text-sm font-semibold">
            Esto es la demo: no se cobra nada. En la versión final acá aparece el checkout real de Nave (tarjeta, MODO o QR).
          </p>
          {payment.status === "pendiente" ? (
            <form action={decide} className="grid gap-2">
              <input type="hidden" name="ok" value="1" />
              <SubmitButton className="btn-primary text-lg" pendingText="Procesando…">
                Simular pago aprobado
              </SubmitButton>
            </form>
          ) : (
            <p className="font-bold">Este pago ya fue {payment.status}.</p>
          )}
          {payment.status === "pendiente" && (
            <form action={decide}>
              <button className="btn w-full text-[#8a3a22] hover:bg-durazno/20">Simular pago rechazado</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
