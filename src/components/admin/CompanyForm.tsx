"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/profe/actions";
import { addMonths, formatDate } from "@/lib/dates";
import { generatePassword } from "@/lib/password";
import { Checklist } from "./CapsuleChecklist";
import { Notice } from "./Notice";

type Action = (prev: FormState | null, form: FormData) => Promise<FormState>;

export function CompanyForm({
  mode,
  action,
  capsules,
  today,
  initial,
  initialPassword = "",
}: {
  mode: "new" | "edit";
  action: Action;
  capsules: { id: string; label: string; hint?: string }[];
  today: string;
  initial?: { name: string; accessStart: string; accessEnd: string; capsuleIds: string[]; email: string | null };
  initialPassword?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [start, setStart] = useState(initial?.accessStart ?? today);
  const [end, setEnd] = useState(initial?.accessEnd ?? addMonths(today, 3));
  const [password, setPassword] = useState(initialPassword);

  if (mode === "new" && state?.ok && state.credentials) {
    return <Created state={state} />;
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">1. Datos de la empresa</h2>
        <div>
          <label htmlFor="name" className="label text-base">Nombre de la empresa o área</label>
          <input id="name" name="name" required defaultValue={initial?.name} className="input text-lg" placeholder="Ej.: Estudio Ríos · Administración" />
        </div>
        {mode === "new" ? (
          <>
            <div>
              <label htmlFor="email" className="label text-base">Email con el que van a entrar</label>
              <input id="email" name="email" type="email" required className="input text-lg" placeholder="equipo@empresa.com" />
            </div>
            <div>
              <label htmlFor="password" className="label text-base">Contraseña inicial</label>
              <div className="flex gap-2">
                <input id="password" name="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="input text-lg" />
                <button type="button" onClick={() => setPassword(generatePassword())} className="btn-soft shrink-0">Otra</button>
              </div>
            </div>
          </>
        ) : (
          initial?.email && <p className="text-lg">Usuario: <strong>{initial.email}</strong></p>
        )}
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">2. ¿Desde cuándo y hasta cuándo?</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="accessStart" className="label text-base">Empieza</label>
            <input id="accessStart" name="accessStart" type="date" required value={start} onChange={(e) => setStart(e.target.value)} className="input text-lg" />
          </div>
          <div>
            <label htmlFor="accessEnd" className="label text-base">Termina</label>
            <input id="accessEnd" name="accessEnd" type="date" required value={end} onChange={(e) => setEnd(e.target.value)} className="input text-lg" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="self-center font-bold text-tinta/70">Atajos:</span>
          {[3, 6, 12].map((m) => (
            <button key={m} type="button" onClick={() => setEnd(addMonths(start, m))} className="btn-soft py-2">
              {m === 12 ? "1 año" : `${m} meses`}
            </button>
          ))}
        </div>
        {end && start && end >= start && (
          <p className="text-tinta/75">Van a tener acceso hasta el <strong>{formatDate(end, { year: true })}</strong>.</p>
        )}
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">3. ¿Qué cápsulas van a ver?</h2>
        <Checklist name="capsuleIds" items={capsules} initial={initial?.capsuleIds ?? []} emptyText="Todavía no hay cápsulas cargadas. Podés asignarlas después." />
      </section>

      <Notice state={state} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href="/profe" className="btn-soft text-lg">Cancelar</Link>
        <button disabled={pending} className="btn-primary text-lg">
          {pending ? "Guardando…" : mode === "new" ? "Crear empresa" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}

function Created({ state }: { state: FormState }) {
  const [copied, setCopied] = useState(false);
  const { email, password } = state.credentials!;
  const text = `¡Hola! Ya tienen acceso a las Pausas Activas de la Profe Veru.\nEntrá en: ${window.location.origin}/login\nEmail: ${email}\nContraseña: ${password}`;
  return (
    <div className="card flex flex-col gap-5 p-6">
      <p className="text-2xl font-extrabold text-brand">🎉 {state.message}</p>
      <div className="rounded-2xl bg-crema p-5 text-lg">
        <p>Email: <strong>{email}</strong></p>
        <p>Contraseña: <strong>{password}</strong></p>
      </div>
      <p className="text-tinta/75">Copiá estos datos y mandáselos a la empresa (por WhatsApp o mail).</p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          }}
          className="btn-primary text-lg"
        >
          {copied ? "✓ ¡Copiado!" : "Copiar datos de acceso"}
        </button>
        <Link href="/profe" className="btn-soft text-lg">Volver a empresas</Link>
      </div>
    </div>
  );
}
