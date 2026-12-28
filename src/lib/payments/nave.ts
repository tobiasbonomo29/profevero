import "server-only";
import type { GatewayStatus, PaymentGateway } from "./types";

/*
 * Nave (Banco Galicia). Flujo: credenciales OAuth2 (client credentials) → se crea
 * una intención de pago → la persona paga en el checkout de Nave (tarjeta, MODO,
 * QR) → vuelve al sitio y Nave avisa por webhook. El webhook SOLO dispara una
 * consulta del estado a la API de Nave: nunca se aprueba con lo que llega en el aviso.
 *
 * Credenciales (las da Nave al dar de alta el comercio):
 *   NAVE_CLIENT_ID, NAVE_CLIENT_SECRET, NAVE_POS_ID
 * Endpoints (copiar de la documentación que entrega Nave para tu cuenta):
 *   NAVE_AUTH_URL          token OAuth
 *   NAVE_PAYMENTS_URL      crear intención de pago
 *   NAVE_PAYMENT_STATUS_URL  consultar estado; usar {id} donde va la referencia
 * Los nombres de campos están juntos en toRequestBody/fromStatus para ajustarlos
 * en un solo lugar si la versión de la API de Nave cambia.
 */

const env = (k: string) => process.env[k] ?? "";

export function naveConfigured(): boolean {
  return ["NAVE_CLIENT_ID", "NAVE_CLIENT_SECRET", "NAVE_POS_ID", "NAVE_AUTH_URL", "NAVE_PAYMENTS_URL", "NAVE_PAYMENT_STATUS_URL"].every(
    (k) => !!env(k),
  );
}

let cached: { token: string; expires: number } | null = null;

async function token(): Promise<string> {
  if (cached && cached.expires > Date.now() + 30_000) return cached.token;
  const res = await fetch(env("NAVE_AUTH_URL"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env("NAVE_CLIENT_ID"),
      client_secret: env("NAVE_CLIENT_SECRET"),
      grant_type: "client_credentials",
      ...(env("NAVE_AUDIENCE") ? { audience: env("NAVE_AUDIENCE") } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Nave: no se pudo autenticar (${res.status}).`);
  const data = (await res.json()) as { access_token: string; expires_in?: number };
  cached = { token: data.access_token, expires: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return cached.token;
}

function fromStatus(raw: string | undefined): GatewayStatus {
  const s = (raw ?? "").toUpperCase();
  if (["APPROVED", "APROBADO", "PAID", "SUCCESS", "COMPLETED"].includes(s)) return "aprobado";
  if (["REJECTED", "RECHAZADO", "CANCELLED", "CANCELED", "EXPIRED", "FAILED", "DECLINED"].includes(s)) return "rechazado";
  return "pendiente";
}

export const naveGateway: PaymentGateway = {
  id: "nave",
  label: "Nave · Galicia",

  async createCheckout({ payment, title, payer, returnUrl, notifyUrl }) {
    const body = {
      external_payment_id: payment.id,
      seller: { pos_id: env("NAVE_POS_ID") },
      transactions: [
        {
          amount: { currency: "ARS", value: payment.amountArs.toFixed(2) },
          products: [{ name: title, quantity: 1, unit_price: { currency: "ARS", value: payment.amountArs.toFixed(2) } }],
        },
      ],
      buyer: { user_email: payer.email, name: payer.name, phone: payer.phone },
      additional_info: { callback_url: returnUrl, notification_url: notifyUrl },
    };
    const res = await fetch(env("NAVE_PAYMENTS_URL"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Nave: no se pudo crear el pago (${res.status}).`);
    const data = (await res.json()) as Record<string, unknown> & { data?: Record<string, unknown> };
    const d = (data.data ?? data) as Record<string, string>;
    const redirectUrl = d.checkout_url ?? d.payment_url ?? d.url;
    const providerRef = d.id ?? d.payment_request_id ?? payment.id;
    if (!redirectUrl) throw new Error("Nave no devolvió el link de pago.");
    return { redirectUrl, providerRef: String(providerRef) };
  },

  async verify(providerRef) {
    const url = env("NAVE_PAYMENT_STATUS_URL").replace("{id}", encodeURIComponent(providerRef));
    const res = await fetch(url, { headers: { Authorization: `Bearer ${await token()}` }, cache: "no-store" });
    if (!res.ok) return "pendiente";
    const data = (await res.json()) as Record<string, unknown> & { data?: Record<string, unknown> };
    const d = (data.data ?? data) as Record<string, unknown>;
    const status = (d.status as { name?: string } | string | undefined) ?? undefined;
    return fromStatus(typeof status === "string" ? status : status?.name);
  },

  refFromWebhook(body) {
    if (!body || typeof body !== "object") return null;
    const b = body as Record<string, unknown> & { data?: Record<string, unknown> };
    const ref = b.payment_request_id ?? b.payment_id ?? b.id ?? b.data?.id;
    return ref ? String(ref) : null;
  },
};
