"use client";
import { useTransition } from "react";
import type { RequestStatus } from "@/lib/types";
import { setRequestStatusAction } from "../actions";

export function RequestStatusButtons({ id, status }: { id: string; status: RequestStatus }) {
  const [pending, start] = useTransition();
  const set = (s: RequestStatus) => start(() => setRequestStatusAction(id, s));
  if (status === "cerrado")
    return <button type="button" disabled={pending} className="btn-soft" onClick={() => set("nuevo")}>Reabrir</button>;
  return (
    <>
      {status === "nuevo" && <button type="button" disabled={pending} className="btn-soft" onClick={() => set("contactado")}>✓ Ya lo contacté</button>}
      <button type="button" disabled={pending} className="btn-soft" onClick={() => set("cerrado")}>Cerrar</button>
    </>
  );
}
