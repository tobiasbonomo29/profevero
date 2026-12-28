"use client";
import { useActionState } from "react";
import { requestReset } from "@/app/actions/auth";
import { Notice } from "@/components/admin/Notice";

export function ResetForm() {
  const [state, action, pending] = useActionState(requestReset, null);
  if (state?.message) return <Notice state={state} />;
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required className="input" autoComplete="email" />
      </div>
      <Notice state={state} />
      <button disabled={pending} className="btn-primary text-lg">{pending ? "Enviando…" : "Mandarme el link"}</button>
    </form>
  );
}
