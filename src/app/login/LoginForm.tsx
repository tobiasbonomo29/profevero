"use client";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <div>
        <label htmlFor="password" className="label">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {error && (
        <p role="alert" className="rounded-2xl bg-durazno/25 px-4 py-3 font-semibold text-[#8a3a22]">{error}</p>
      )}
      <button type="submit" disabled={pending} className="btn-primary mt-2 text-lg">
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
