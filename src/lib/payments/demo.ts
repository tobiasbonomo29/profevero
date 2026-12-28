import type { PaymentGateway } from "./types";

/** Simulador para la demo: lleva a /pago/demo/[id], donde se aprueba o rechaza a mano. */
export const demoGateway: PaymentGateway = {
  id: "demo",
  label: "Pago simulado (demo)",
  async createCheckout({ payment }) {
    return { redirectUrl: `/pago/demo/${payment.id}`, providerRef: `DEMO-${payment.id}` };
  },
  async verify() {
    return "pendiente"; // en demo el resultado lo decide la pantalla simulada
  },
  refFromWebhook() {
    return null;
  },
};
