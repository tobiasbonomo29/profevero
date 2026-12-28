import { AccessChip, StatusBadge } from "@/components/AccessChip";
import { ServiceRequestForm } from "@/components/public/ServiceRequestForm";
import { SubmitButton } from "@/components/SubmitButton";
import { UsageSummary } from "@/components/UsageChart";
import { payPlan } from "@/app/actions/public";
import { requireCompanyUser } from "@/lib/auth";
import { levelLabel } from "@/lib/categories";
import { accessInfo, formatDate, formatDateTime, formatMoney } from "@/lib/dates";
import { getGateway } from "@/lib/payments";
import { repo } from "@/lib/repo";
import { whatsappHref } from "@/lib/whatsapp";
import { ChangePasswordForm, LogoForm } from "./forms";

const PAY_STATUS = {
  aprobado: { label: "Aprobado", cls: "bg-brand/10 text-brand" },
  pendiente: { label: "Pendiente", cls: "bg-manteca/45 text-tinta" },
  rechazado: { label: "Rechazado", cls: "bg-durazno/40 text-[#8a3a22]" },
} as const;

export default async function CuentaPage({ searchParams }: PageProps<"/cuenta">) {
  const user = await requireCompanyUser();
  const [company, settings, plans, payments, usage, sp] = await Promise.all([
    repo.getOwnCompany(user.companyId),
    repo.getSettings(),
    repo.listPlans(true),
    repo.listCompanyPayments(user.companyId),
    repo.getUsageReport(user.companyId),
    searchParams,
  ]);
  if (!company) return <p className="text-center">No encontramos tu cuenta.</p>;

  const info = accessInfo(company);
  const myPlans = plans.filter((p) => p.audience === company.kind);
  const current = myPlans.find((p) => p.id === company.planId);
  const wanted = typeof sp.plan === "string" ? myPlans.find((p) => p.id === sp.plan) : undefined;
  const gateway = getGateway();
  const wa = whatsappHref(settings.whatsappNumber, company.name);
  const isEmpresa = company.kind === "empresa";

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold text-brand">Mi cuenta</h1>
      {typeof sp.aviso === "string" && (
        <p role="alert" className="rounded-2xl bg-durazno/30 px-4 py-3 text-lg font-bold text-[#8a3a22]">{sp.aviso}</p>
      )}

      <section id="pagar" className="card flex scroll-mt-24 flex-col gap-5 p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-extrabold">Tu plan</h2>
          <StatusBadge company={company} />
        </div>
        <div className="flex flex-col gap-1 text-lg">
          <p>
            <strong>{company.name}</strong> · {user.email}
          </p>
          <p>
            Plan: <strong>{current?.name ?? "Sin plan"}</strong>
            {current && <span className="text-tinta/70"> · {formatMoney(current.priceArs)} por mes</span>}
            {!isEmpresa && company.level && <span className="text-tinta/70"> · nivel {levelLabel(company.level).toLowerCase()}</span>}
          </p>
          {company.accessEnd && (
            <div className="mt-1"><AccessChip company={company} /></div>
          )}
          {info.status === "vencida" && company.accessEnd && (
            <p className="font-bold text-[#8a3a22]">Tu acceso venció el {formatDate(company.accessEnd, { year: true })}.</p>
          )}
        </div>

        {gateway ? (
          <div className="flex flex-col gap-3">
            <p className="font-bold">
              {info.status === "sin_activar" ? "Pagá el primer mes para activar tu cuenta:" : "Sumá un mes (se agrega al final de tu acceso actual):"}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(wanted ? [wanted, ...myPlans.filter((p) => p.id !== wanted.id)] : myPlans).map((p) => (
                <form key={p.id} action={payPlan.bind(null, p.id)} className={`rounded-2xl border-2 p-4 ${p.id === (wanted?.id ?? company.planId) ? "border-brand bg-brand/5" : "border-brand/10"}`}>
                  <p className="font-extrabold">{p.name}</p>
                  <p className="text-tinta/70">{formatMoney(p.priceArs)} · 1 mes</p>
                  <SubmitButton className="btn-primary mt-3 w-full" pendingText="Abriendo el pago…">
                    {p.id === company.planId ? (info.status === "sin_activar" ? "Pagar" : "Renovar") : "Cambiar a este plan"}
                  </SubmitButton>
                </form>
              ))}
            </div>
            <p className="text-sm text-tinta/60">Pago seguro con {gateway.label}: tarjeta, MODO o QR.</p>
          </div>
        ) : (
          wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp w-fit text-lg">Renovar por WhatsApp</a>
        )}
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">{isEmpresa ? "Pausas de tu equipo" : "Tus pausas"}</h2>
        <UsageSummary report={usage} who={company.kind} />
      </section>

      {isEmpresa && (
        <section className="card flex flex-col gap-4 p-6">
          <h2 className="text-xl font-extrabold">Logo de la empresa</h2>
          <p className="text-tinta/75">Aparece arriba en el portal, al lado de la profe.</p>
          <LogoForm current={repo.logoUrl(company.logoPath)} />
        </section>
      )}

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">Pagos</h2>
        {payments.length === 0 ? (
          <p className="text-tinta/70">Todavía no hay pagos.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-brand/10">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span>
                  <strong>{formatMoney(p.amountArs)}</strong>
                  <span className="text-tinta/60"> · {formatDateTime(p.paidAt ?? p.createdAt)} · {p.months} {p.months === 1 ? "mes" : "meses"}</span>
                </span>
                <span className={`chip ${PAY_STATUS[p.status].cls}`}>{PAY_STATUS[p.status].label}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isEmpresa && (
        <section className="card flex flex-col gap-4 p-6">
          <h2 className="text-xl font-extrabold">Mindfulness y pausas presenciales</h2>
          <p className="text-tinta/75">Pedí un pack de días y la profe va a tu empresa.</p>
          <ServiceRequestForm compact defaults={{ name: company.contactName, organization: company.name, email: user.email, phone: company.phone }} />
        </section>
      )}

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">Contraseña</h2>
        {isEmpresa && <p className="text-tinta/75">Si la cambiás, avisale al resto del equipo.</p>}
        <ChangePasswordForm />
      </section>
    </div>
  );
}
