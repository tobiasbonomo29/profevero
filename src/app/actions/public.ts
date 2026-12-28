"use server";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { salesOpen, startCheckout } from "@/lib/payments";
import { repo } from "@/lib/repo";
import type { ServiceKind } from "@/lib/types";
import { origin, type AuthState } from "./auth";

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendServiceRequest(_prev: AuthState | null, form: FormData): Promise<AuthState> {
  const service = str(form, "service") as ServiceKind;
  const name = str(form, "name");
  const email = str(form, "email").toLowerCase();
  const days = Number(str(form, "days"));
  const preferredDate = str(form, "preferredDate");
  if (str(form, "website")) return { message: "¡Gracias!" }; // trampa anti-bots
  if (service !== "mindfulness" && service !== "pausas-presenciales") return { error: "Elegí el servicio." };
  if (!name) return { error: "Escribí tu nombre." };
  if (!EMAIL_RE.test(email)) return { error: "Revisá el email." };
  if (!Number.isInteger(days) || days < 1 || days > 60) return { error: "Elegí la cantidad de días." };
  const user = await getUser();
  const res = await repo.createServiceRequest({
    companyId: user?.companyId ?? null,
    service,
    name,
    organization: str(form, "organization"),
    email,
    phone: str(form, "phone", 40),
    days,
    preferredDate: /^\d{4}-\d{2}-\d{2}$/.test(preferredDate) ? preferredDate : null,
    message: str(form, "message", 1500),
  });
  if (!res.ok) return { error: res.error };
  return { message: "¡Listo! La profe recibió tu pedido y te va a escribir para coordinar." };
}

/** Alta + primer pago: crea la cuenta (sin acceso) y lleva al checkout. */
export async function signupAndPay(_prev: AuthState | null, form: FormData): Promise<AuthState> {
  const plan = await repo.getPlan(str(form, "planId"));
  if (!plan || !plan.active) return { error: "Ese plan ya no está disponible. Elegí otro." };
  const settings = await repo.getSettings();
  if (!salesOpen(settings)) return { error: "Todavía no abrimos la contratación online." };

  const name = str(form, "name");
  const contactName = str(form, "contactName") || name;
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const phone = str(form, "phone", 40);
  if (!name) return { error: plan.audience === "empresa" ? "Escribí el nombre de la empresa." : "Escribí tu nombre." };
  if (!EMAIL_RE.test(email)) return { error: "Revisá el email." };
  if (password.length < 8) return { error: "La contraseña tiene que tener al menos 8 caracteres." };
  if (!form.get("terms")) return { error: "Para seguir, aceptá los términos y condiciones." };

  const created = await repo.signUp({
    kind: plan.audience,
    name,
    contactName,
    phone,
    planId: plan.id,
    accessStart: null,
    accessEnd: null,
    email,
    password,
  });
  if (!created.ok) return { error: created.error };
  const company = await repo.getOwnCompany(created.data.companyId);
  if (!company) return { error: "Creamos tu cuenta. Entrá desde “Ingresar” para pagar." };
  const checkout = await startCheckout(company, plan, { email }, await origin());
  if (!checkout.ok) redirect(`/cuenta?aviso=${encodeURIComponent(checkout.error)}`);
  redirect(checkout.url);
}

/** Pagar un mes (renovar o cambiar de plan) estando logueado. */
export async function payPlan(planId: string) {
  const user = await getUser();
  if (!user?.companyId) redirect("/login");
  const [company, plan] = await Promise.all([repo.getOwnCompany(user.companyId), repo.getPlan(planId)]);
  if (!company || !plan || !plan.active || plan.audience !== company.kind) redirect("/cuenta?aviso=Elegí un plan válido.");
  const checkout = await startCheckout(company, plan, { email: user.email }, await origin());
  redirect(checkout.ok ? checkout.url : `/cuenta?aviso=${encodeURIComponent(checkout.error)}`);
}

