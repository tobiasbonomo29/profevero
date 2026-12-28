import "server-only";
import { IS_DEMO } from "../config";
import { todayAR } from "../dates";
import { repo } from "../repo";
import type { Company, Payment, Plan, Settings } from "../types";
import { demoGateway } from "./demo";
import { naveConfigured, naveGateway } from "./nave";
import type { PaymentGateway } from "./types";

/** Pasarela activa: Nave si está configurada; el simulador en la demo; si no, ninguna (cobro manual). */
export function getGateway(): PaymentGateway | null {
  if (naveConfigured()) return naveGateway;
  if (IS_DEMO) return demoGateway;
  return null;
}

export function salesOpen(settings: Settings): boolean {
  return todayAR() >= settings.salesOpenFrom;
}

/** Crea el pago pendiente y devuelve el link al checkout. */
export async function startCheckout(
  company: Company,
  plan: Plan,
  payer: { email: string },
  origin: string,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const gateway = getGateway();
  if (!gateway) return { ok: false, error: "El pago online todavía no está habilitado. Escribile a la profe por WhatsApp." };
  const created = await repo.createPayment({
    companyId: company.id,
    planId: plan.id,
    amountArs: plan.priceArs,
    months: 1,
    provider: gateway.id,
  });
  if (!created.ok) return created;
  try {
    const { redirectUrl, providerRef } = await gateway.createCheckout({
      payment: created.data,
      title: `Pausas Activas Profe Veru · ${plan.name} · 1 mes`,
      payer: { name: company.contactName || company.name, email: payer.email, phone: company.phone },
      returnUrl: `${origin}/pago/resultado?id=${created.data.id}`,
      notifyUrl: `${origin}/api/pagos/webhook/${gateway.id}`,
    });
    await repo.setPaymentProviderRef(created.data.id, providerRef);
    return { ok: true, url: redirectUrl };
  } catch (e) {
    await repo.rejectPayment(created.data.id);
    return { ok: false, error: e instanceof Error ? e.message : "No pudimos iniciar el pago." };
  }
}

/** Consulta a la pasarela y aplica el resultado. Seguro de llamar varias veces. */
export async function syncPayment(payment: Payment): Promise<Payment["status"]> {
  if (payment.status !== "pendiente" || !payment.providerRef) return payment.status;
  const gateway = payment.provider === "nave" ? naveGateway : null;
  if (!gateway) return payment.status;
  const status = await gateway.verify(payment.providerRef);
  if (status === "aprobado") await repo.approvePayment(payment.id);
  if (status === "rechazado") await repo.rejectPayment(payment.id);
  return status;
}
