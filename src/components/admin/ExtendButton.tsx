"use client";
import { useActionState } from "react";
import { extendCompanyAction } from "@/app/profe/actions";

export function ExtendButton({ companyId }: { companyId: string }) {
  const [state, action, pending] = useActionState(extendCompanyAction.bind(null, companyId), null);
  return (
    <form action={action} className="flex flex-col gap-1">
      <button disabled={pending} className="btn-primary w-full text-lg">
        {pending ? "Extendiendo…" : "Extender 3 meses"}
      </button>
      {state?.message && <p role="status" className="text-center text-sm font-bold text-brand">✓ {state.message}</p>}
      {state?.error && <p role="alert" className="text-center text-sm font-bold text-[#8a3a22]">{state.error}</p>}
    </form>
  );
}
