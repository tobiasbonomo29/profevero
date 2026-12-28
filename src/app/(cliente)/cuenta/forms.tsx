"use client";
import { useActionState } from "react";
import { Notice } from "@/components/admin/Notice";
import { changePassword, uploadLogo } from "../actions";

export function LogoForm({ current }: { current: string | null }) {
  const [state, action, pending] = useActionState(uploadLogo, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      {current && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={current} alt="Logo actual" className="h-16 w-fit max-w-[220px] rounded-xl bg-white object-contain p-2 shadow-suave" />
      )}
      <div>
        <label htmlFor="logo" className="label">{current ? "Cambiar logo" : "Subí el logo de tu empresa"}</label>
        <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="input text-base file:mr-3 file:rounded-xl file:border-0 file:bg-brand/10 file:px-3 file:py-2 file:font-bold file:text-brand" />
        <p className="mt-1 text-sm text-tinta/60">PNG con fondo transparente queda mejor. Hasta 700 KB.</p>
      </div>
      <Notice state={state} />
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} className="btn-primary">{pending ? "Subiendo…" : "Guardar logo"}</button>
        {current && (
          <button name="remove" value="1" disabled={pending} className="btn text-[#8a3a22] hover:bg-durazno/20">Sacar logo</button>
        )}
      </div>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="password" className="label">Nueva contraseña</label>
          <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" />
        </div>
        <div>
          <label htmlFor="confirm" className="label">Repetila</label>
          <input id="confirm" name="confirm" type="password" minLength={8} required autoComplete="new-password" className="input" />
        </div>
      </div>
      <Notice state={state} />
      <button disabled={pending} className="btn-primary sm:w-fit">{pending ? "Guardando…" : "Cambiar contraseña"}</button>
    </form>
  );
}
