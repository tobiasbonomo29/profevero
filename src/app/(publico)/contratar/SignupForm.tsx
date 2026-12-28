"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signupAndPay } from "@/app/actions/public";
import { Notice } from "@/components/admin/Notice";
import type { ClientKind } from "@/lib/types";

export function SignupForm({ planId, kind, gatewayLabel }: { planId: string; kind: ClientKind; gatewayLabel: string }) {
  const [state, action, pending] = useActionState(signupAndPay, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="planId" value={planId} />
      <div>
        <label htmlFor="name" className="label">{kind === "empresa" ? "Nombre de la empresa" : "Tu nombre y apellido"}</label>
        <input id="name" name="name" required className="input" autoComplete={kind === "empresa" ? "organization" : "name"} />
      </div>
      {kind === "empresa" && (
        <div>
          <label htmlFor="contactName" className="label">Persona de contacto</label>
          <input id="contactName" name="contactName" className="input" autoComplete="name" placeholder="Quién coordina las pausas" />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="label">Email (será tu usuario)</label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="phone" className="label">WhatsApp</label>
          <input id="phone" name="phone" inputMode="tel" className="input" autoComplete="tel" placeholder="11 2233 4455" />
        </div>
      </div>
      <div>
        <label htmlFor="password" className="label">Elegí una contraseña</label>
        <input id="password" name="password" type="password" minLength={8} required className="input" autoComplete="new-password" />
        <p className="mt-1 text-sm text-tinta/60">Mínimo 8 caracteres.{kind === "empresa" && " La van a compartir en el equipo."}</p>
      </div>
      <label className="flex items-start gap-3">
        <input type="checkbox" name="terms" required className="mt-1 size-5 accent-brand" />
        <span>
          Acepto los <Link href="/terminos" target="_blank" className="font-bold text-brand underline">términos y condiciones</Link> y la{" "}
          <Link href="/privacidad" target="_blank" className="font-bold text-brand underline">política de privacidad</Link>.
        </span>
      </label>
      <Notice state={state} />
      <button disabled={pending} className="btn-primary text-lg">{pending ? "Preparando el pago…" : "Ir a pagar"}</button>
      <p className="text-center text-sm text-tinta/60">Pago seguro con {gatewayLabel}: tarjeta, MODO o QR.</p>
    </form>
  );
}
