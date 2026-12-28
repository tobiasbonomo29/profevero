import Image from "next/image";
import Link from "next/link";
import { PlanCard, PlanCta } from "@/components/public/PlanCard";
import { Promo } from "@/components/public/Promo";
import { ServiceRequestForm } from "@/components/public/ServiceRequestForm";
import { CATEGORIES, SERVICES } from "@/lib/categories";
import { formatDate } from "@/lib/dates";
import { salesOpen } from "@/lib/payments";
import { repo } from "@/lib/repo";
import { whatsappContact } from "@/lib/whatsapp";

export default async function HomePage() {
  const [settings, plans] = await Promise.all([repo.getSettings(), repo.listPlans(true)]);
  const open = salesOpen(settings);
  const wa = whatsappContact(settings.whatsappNumber);
  const empresa = plans.filter((p) => p.audience === "empresa");
  const particulares = plans.filter((p) => p.audience === "particular");

  return (
    <>
      <Promo settings={settings} />

      {/* Portada */}
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-10 md:grid-cols-[1.1fr_0.9fr] md:py-16">
        <div>
          <p className="chip bg-brand/10 text-brand">Pausas activas · 2 minutos</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight text-brand sm:text-5xl">
            Moverse un ratito cada día cambia todo.
          </h1>
          <p className="mt-4 text-lg text-tinta/80 sm:text-xl">
            Cápsulas cortas en video para hacer en la oficina o en casa, guiadas por la Profe Veru. Para tu
            equipo o para vos, desde el celular o la compu.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="#planes" className="btn-primary text-lg">Ver planes</Link>
            <Link href="#presencial" className="btn-outline text-lg">Mindfulness presencial</Link>
          </div>
          {!open && (
            <p className="mt-4 font-bold text-turquesa">
              La contratación online abre el {formatDate(settings.salesOpenFrom, { year: true })}.
            </p>
          )}
        </div>
        <div className="relative mx-auto aspect-[568/700] w-full max-w-sm overflow-hidden rounded-[2rem] shadow-suave">
          <Image src="/img/profe-hero.jpg" alt="Ilustración de la Profe Veru" fill sizes="(min-width: 768px) 400px, 90vw" className="object-cover" style={{ objectPosition: "50% 0%" }} priority />
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="bg-white py-12">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-extrabold text-brand">¿Cómo funciona?</h2>
          <ol className="mt-6 grid gap-5 md:grid-cols-3">
            {[
              ["Elegí tu plan", "Para tu empresa o para vos. Pagás mes a mes, sin permanencia."],
              ["Entrá cuando quieras", "Desde el celular o la compu, con tu usuario. Cada semana hay cápsulas nuevas."],
              ["Hacé tu pausa", "Videos de unos 2 minutos, con la voz de la profe, subtítulos y música suave."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-3xl bg-crema p-6">
                <span className="flex size-10 items-center justify-center rounded-full bg-brand text-lg font-extrabold text-white">{i + 1}</span>
                <h3 className="mt-3 text-xl font-extrabold">{t}</h3>
                <p className="mt-1 text-tinta/75">{d}</p>
              </li>
            ))}
          </ol>
          <ul className="mt-8 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <li key={c.id} className="chip bg-brand/10 px-4 py-2 text-sm text-brand">{c.icon} {c.label}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Planes */}
      <section id="planes" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-12">
        <h2 className="text-3xl font-extrabold text-brand">Planes</h2>
        <p className="mt-1 text-lg text-tinta/75">Suscripción mensual. Renovás cuando quieras, sin contratos.</p>

        {empresa.length > 0 && (
          <>
            <h3 className="mt-8 text-xl font-extrabold">🏢 Para empresas</h3>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              {empresa.map((p) => (
                <PlanCard key={p.id} plan={p} highlight cta={<PlanCta planId={p.id} open={open} whatsapp={wa} />} />
              ))}
              <div className="flex flex-col justify-center rounded-3xl border-2 border-dashed border-brand/20 p-6">
                <p className="text-lg font-bold">¿Cómo es para la empresa?</p>
                <ul className="mt-2 flex flex-col gap-1 text-tinta/80">
                  <li>• Un solo usuario para todo el equipo.</li>
                  <li>• Todas las empresas ven el catálogo completo.</li>
                  <li>• Ven su propio logo en el portal.</li>
                  <li>• Reciben un reporte de cuántas pausas hicieron.</li>
                </ul>
              </div>
            </div>
          </>
        )}

        {particulares.length > 0 && (
          <>
            <h3 className="mt-10 text-xl font-extrabold">🙋 Para vos</h3>
            <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {particulares.map((p, i) => (
                <PlanCard key={p.id} plan={p} highlight={i === particulares.length - 1} cta={<PlanCta planId={p.id} open={open} whatsapp={wa} />} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Presencial */}
      <section id="presencial" className="scroll-mt-20 bg-brand py-12 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="text-3xl font-extrabold">Presencial, en tu empresa</h2>
            <p className="mt-2 text-lg text-white/85">
              El mindfulness y la meditación son siempre en persona: se contratan por packs de días.
            </p>
            <ul className="mt-6 flex flex-col gap-4">
              {Object.values(SERVICES).map((s) => (
                <li key={s.label} className="rounded-3xl bg-white/10 p-5">
                  <p className="text-xl font-extrabold">{s.icon} {s.label}</p>
                  <p className="mt-1 text-white/80">{s.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-6 text-tinta">
            <h3 className="mb-4 text-xl font-extrabold text-brand">Pedí tu presupuesto</h3>
            <ServiceRequestForm />
          </div>
        </div>
      </section>

      {/* Preguntas */}
      <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-12">
        <h2 className="text-3xl font-extrabold text-brand">Preguntas frecuentes</h2>
        <div className="mt-6 flex flex-col gap-3">
          {[
            ["¿Cuánto dura cada pausa?", "Unos 2 minutos. Están pensadas para hacerlas en la silla o al lado del escritorio, sin ropa especial."],
            ["¿Cómo pago?", "Online, con tarjeta, MODO o QR a través de Nave (Banco Galicia). Pagás un mes por vez y renovás cuando quieras."],
            ["¿Qué pasa si no renuevo?", "El acceso se pausa al terminar el mes. Cuando pagás de nuevo, se reactiva al instante."],
            ["En la empresa, ¿cada empleado tiene usuario?", "No: hay un usuario por empresa que comparte todo el equipo. Así de simple."],
            ["¿Hay contenido nuevo?", "Sí, cada semana se suman cápsulas nuevas. Las marcamos con la etiqueta “Nueva”."],
            ["¿Y si me duele algo?", "Frená el ejercicio. Las pausas son orientativas y no reemplazan la consulta con un profesional de la salud."],
          ].map(([q, a]) => (
            <details key={q} className="card p-5 [&_summary]:cursor-pointer">
              <summary className="text-lg font-extrabold">{q}</summary>
              <p className="mt-2 text-tinta/80">{a}</p>
            </details>
          ))}
        </div>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp mt-6 w-full text-lg sm:w-fit">
            ¿Otra duda? Escribile a la profe
          </a>
        )}
      </section>
    </>
  );
}
