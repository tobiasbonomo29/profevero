import type { Payment, PaymentProviderId } from "../types";

export type GatewayStatus = "aprobado" | "rechazado" | "pendiente";

export interface CheckoutRequest {
  payment: Payment;
  title: string;
  payer: { name: string; email: string; phone: string };
  /** A dónde vuelve la persona después de pagar. */
  returnUrl: string;
  /** Webhook que avisa el resultado. */
  notifyUrl: string;
}

/** Pasarela de pago. Para sumar otra (Mercado Pago, etc.) se implementa esta interfaz. */
export interface PaymentGateway {
  id: PaymentProviderId;
  label: string;
  createCheckout(req: CheckoutRequest): Promise<{ redirectUrl: string; providerRef: string }>;
  /** Consulta el estado REAL del pago en la pasarela (nunca confiar en lo que llega por URL). */
  verify(providerRef: string): Promise<GatewayStatus>;
  /** Saca la referencia del pago del cuerpo del webhook. */
  refFromWebhook(body: unknown): string | null;
}
