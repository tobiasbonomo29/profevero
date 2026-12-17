"use client";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/profe/actions";
import { generatePassword } from "@/lib/password";
import { Notice } from "./Notice";

export function PasswordForm({ action }: { action: (p: FormState | null, f: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [password, setPassword] = useState("");
  return (
    <form action={formAction} className="card flex flex-col gap-4 p-6">
      <h2 className="text-xl font-extrabold">¿Se olvidaron la contraseña?</h2>
      <div className="flex gap-2">
        <label htmlFor="newpass" className="sr-only">Nueva contraseña</label>
        <input id="newpass" name="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required placeholder="Nueva contraseña" className="input text-lg" />
        <button type="button" onClick={() => setPassword(generatePassword())} className="btn-soft shrink-0">Generar</button>
      </div>
      <Notice state={state} />
      <button disabled={pending} className="btn-primary w-full text-lg sm:w-fit">
        {pending ? "Cambiando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}
