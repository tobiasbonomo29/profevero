"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/profe/actions";
import { addMonths, formatDate, formatMoney } from "@/lib/dates";
import { generatePassword } from "@/lib/password";
import type { ClientKind, CompanyDetail, Plan } from "@/lib/types";
import { Notice } from "./Notice";

type Action = (prev: FormState | null, form: FormData) => Promise<FormState>;

export function CompanyForm({
  mode,
  action,
  plans,
  today,
  initial,
  initialPassword = "",
}: {
  mode: "new" | "edit";
  action: Action;
  plans: Plan[];
  today: string;
  initial?: CompanyDetail;
  initialPassword?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [kind, setKind] = useState<ClientKind>(initial?.kind ?? "empresa");
  const [withAccess, setWithAccess] = useState(mode === "edit" ? !!initial?.accessEnd : true);
  const [start, setStart] = useState(initial?.accessStart ?? today);
  const [end, setEnd] = useState(initial?.accessEnd ?? addMonths(today, 1));
  const [password, setPassword] = useState(initialPassword);
  const myPlans = plans.filter((p) => p.audience === kind);
  const [planId, setPlanId] = useState(initial?.planId ?? myPlans[0]?.id ?? "");

  if (mode === "new" && state?.ok && state.credentials) return <Created state={state} />;

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">1. ¿Quién es?</h2>
        <div className="grid grid-cols-2 gap-2">
          {(["empresa", "particular"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setKind(k);
                setPlanId(plans.find((p) => p.audience === k)?.id ?? "");
              }}
              className={`btn text-lg ${kind === k ? "bg-brand text-white" : "bg-brand/10 text-brand"}`}
            >
              {k === "empresa" ? "🏢 Empresa" : "🙋 Particular"}
            </button>
          ))}
        </div>
        <input type="hidden" name="kind" value={kind} />
        <div>
          <label htmlFor="name" className="label text-base">{kind === "empresa" ? "Nombre de la empresa" : "Nombre y apellido"}</label>
          <input id="name" name="name" required defaultValue={initial?.name} className="input text-lg" placeholder={kind === "empresa" ? "Ej.: Estudio Ríos" : "Ej.: Lucía Fernández"} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {kind === "empresa" && (
            <div>
              <label htmlFor="contactName" className="label text-base">Persona de contacto</label>
              <input id="contactName" name="contactName" defaultValue={initial?.contactName} className="input text-lg" />
            </div>
          )}
          <div>
            <label htmlFor="phone" className="label text-base">WhatsApp</label>
            <input id="phone" name="phone" inputMode="tel" defaultValue={initial?.phone} className="input text-lg" placeholder="5491122334455" />
          </div>
        </div>
        {mode === "new" ? (
          <>
            <div>
              <label htmlFor="email" className="label text-base">Email con el que va a entrar</label>
              <input id="email" name="email" type="email" required className="input text-lg" placeholder={kind === "empresa" ? "equipo@empresa.com" : "nombre@gmail.com"} />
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
        <h2 className="text-xl font-extrabold">2. Plan</h2>
        {myPlans.length === 0 ? (
          <p className="text-tinta/70">No hay planes para {kind === "empresa" ? "empresas" : "particulares"}. Crealos en “Planes”.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {myPlans.map((p) => (
              <label key={p.id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 ${planId === p.id ? "border-brand bg-brand/5" : "border-brand/10"}`}>
                <input type="radio" name="planId" value={p.id} checked={planId === p.id} onChange={() => setPlanId(p.id)} className="mt-1 size-5 accent-brand" />
                <span>
                  <span className="block font-bold">{p.name}{!p.active && " (no visible en la web)"}</span>
                  <span className="text-sm text-tinta/60">{formatMoney(p.priceArs)} por mes</span>
                </span>
              </label>
            ))}
          </div>
        )}
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">3. Acceso</h2>
        <label className="flex items-center gap-3 text-lg">
          <input type="checkbox" checked={withAccess} onChange={(e) => setWithAccess(e.target.checked)} className="size-5 accent-brand" />
          {mode === "new" ? "Ya pagó: darle acceso ahora" : "Tiene acceso"}
        </label>
        {withAccess ? (
          <>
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
              {[1, 3, 6, 12].map((m) => (
                <button key={m} type="button" onClick={() => setEnd(addMonths(start, m))} className="btn-soft py-2">
                  {m === 12 ? "1 año" : `${m} ${m === 1 ? "mes" : "meses"}`}
                </button>
              ))}
            </div>
            {end && start && end >= start && <p className="text-tinta/75">Acceso hasta el <strong>{formatDate(end, { year: true })}</strong>.</p>}
          </>
        ) : (
          <p className="text-tinta/70">
            {mode === "new" ? "Va a poder entrar y pagar el primer mes online desde “Mi cuenta”." : "Sin acceso hasta que pague."}
          </p>
        )}
      </section>

      <Notice state={state} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href="/profe/clientes" className="btn-soft text-lg">Cancelar</Link>
        <button disabled={pending} className="btn-primary text-lg">
          {pending ? "Guardando…" : mode === "new" ? "Crear cliente" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}

function Created({ state }: { state: FormState }) {
  const [copied, setCopied] = useState(false);
  const { email, password } = state.credentials!;
  const text = `¡Hola! Ya tenés acceso a las Pausas Activas de la Profe Veru.\nEntrá en: ${window.location.origin}/login\nEmail: ${email}\nContraseña: ${password}`;
  return (
    <div className="card flex flex-col gap-5 p-6">
      <p className="text-2xl font-extrabold text-brand">🎉 {state.message}</p>
      <div className="rounded-2xl bg-crema p-5 text-lg">
        <p>Email: <strong>{email}</strong></p>
        <p>Contraseña: <strong>{password}</strong></p>
      </div>
      <p className="text-tinta/75">Copiá estos datos y mandáselos (por WhatsApp o mail).</p>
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
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="btn-whatsapp text-lg">Mandar por WhatsApp</a>
        <Link href="/profe/clientes" className="btn-soft text-lg">Volver a clientes</Link>
      </div>
    </div>
  );
}
