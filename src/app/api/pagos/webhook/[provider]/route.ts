import { NextResponse } from "next/server";
import { naveGateway } from "@/lib/payments/nave";
import { syncPayment } from "@/lib/payments";
import { repo } from "@/lib/repo";

/*
 * Aviso de la pasarela. No confiamos en el contenido: solo tomamos la referencia,
 * buscamos el pago y le preguntamos el estado real a la API de la pasarela.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/pagos/webhook/[provider]">) {
  const { provider } = await ctx.params;
  if (provider !== "nave") return NextResponse.json({ ok: false }, { status: 404 });
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const ref = naveGateway.refFromWebhook(body);
  const payment = ref ? await repo.findPaymentByRef("nave", ref) : null;
  if (!payment) return NextResponse.json({ ok: true }); // 200 igual, para que no reintente para siempre
  const status = await syncPayment(payment);
  return NextResponse.json({ ok: true, status });
}
