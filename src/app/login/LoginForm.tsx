"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="volver" value={next} />
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="label">Contraseña</label>
          <Link href="/recuperar" className="text-sm font-bold text-brand hover:underline">¿La olvidaste?</Link>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state?.error && (
        <p role="alert" className="rounded-2xl bg-durazno/25 px-4 py-3 font-semibold text-[#8a3a22]">{state.error}</p>
      )}
      <button type="submit" disabled={pending} className="btn-primary mt-2 text-lg">
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
