import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/AccessChip";
import { AdminLogoForm, DeleteClientButton, ManualPaymentForm } from "@/components/admin/ClientTools";
import { CompanyForm } from "@/components/admin/CompanyForm";
import { ExtendButtons } from "@/components/admin/ExtendButton";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { UsageSummary } from "@/components/UsageChart";
import { requireAdmin } from "@/lib/auth";
import { accessInfo, daysLeftLabel, formatDate, formatDateTime, formatMoney, todayAR } from "@/lib/dates";
import { repo } from "@/lib/repo";
import { waLink } from "@/lib/whatsapp";
import { manualPaymentAction, resetPasswordAction, setLogoAction, updateCompanyAction } from "../../actions";

const PROVIDER = { nave: "Nave", demo: "Demo", manual: "Manual" } as const;

export default async function ClientePage({ params }: PageProps<"/profe/clientes/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [company, plans, payments, usage] = await Promise.all([
    repo.getCompanyDetail(id),
    repo.listPlans(),
    repo.listCompanyPayments(id),
    repo.getUsageReport(id),
  ]);
  if (!company) notFound();
  const info = accessInfo(company);
  const myPlans = plans.filter((p) => p.audience === company.kind);
  const wa = company.phone ? waLink(company.phone, `¡Hola${company.contactName ? ` ${company.contactName.split(" ")[0]}` : ""}! Te escribe Veru, de Pausas Activas.`) : null;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/profe/clientes" className="w-fit font-bold text-brand hover:underline">← Clientes</Link>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-3xl" aria-hidden>{company.kind === "empresa" ? "🏢" : "🙋"}</span>
        <h1 className="text-3xl font-extrabold text-brand">{company.name}</h1>
        <StatusBadge company={company} />
      </div>

      <section className="card flex flex-col gap-4 p-6">
        <p className="text-lg">
          {company.accessEnd ? (
            <>
              {info.status === "vencida" ? "Venció el " : "Acceso hasta el "}
              <strong>{formatDate(company.accessEnd, { year: true })}</strong>
              {info.hasAccess && <span className="text-tinta/70"> · {daysLeftLabel(info.daysLeft)}</span>}
            </>
          ) : (
            "Todavía no pagó el primer mes."
          )}
        </p>
        <p className="text-tinta/70">{company.email} {company.phone && `· ${company.phone}`}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">Escribirle por WhatsApp</a>}
          <div className="sm:w-80"><ExtendButtons companyId={company.id} /></div>
        </div>
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">Registrar un pago manual</h2>
        <p className="text-tinta/70">Para transferencias o efectivo. Queda en el historial y extiende el acceso.</p>
        <ManualPaymentForm action={manualPaymentAction.bind(null, company.id)} plans={myPlans} planId={company.planId} />
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">Uso</h2>
        <UsageSummary report={usage} who="admin" />
      </section>

      <section className="card flex flex-col gap-4 p-6">
        <h2 className="text-xl font-extrabold">Pagos</h2>
        {payments.length === 0 ? (
          <p className="text-tinta/70">Sin pagos todavía.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-brand/10">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 py-3">
                <span>
                  <strong>{formatMoney(p.amountArs)}</strong>
                  <span className="text-tinta/60"> · {formatDateTime(p.paidAt ?? p.createdAt)} · {PROVIDER[p.provider]}{p.note && ` · ${p.note}`}</span>
                </span>
                <span className="font-bold capitalize">{p.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {company.kind === "empresa" && (
        <section className="card flex flex-col gap-4 p-6">
          <h2 className="text-xl font-extrabold">Logo</h2>
          <AdminLogoForm action={setLogoAction.bind(null, company.id)} current={repo.logoUrl(company.logoPath)} />
        </section>
      )}

      <h2 className="text-2xl font-extrabold text-brand">Datos</h2>
      <CompanyForm mode="edit" action={updateCompanyAction.bind(null, id)} plans={plans} today={todayAR()} initial={company} />
      <PasswordForm action={resetPasswordAction.bind(null, id)} />
      <DeleteClientButton id={company.id} name={company.name} />
    </div>
  );
}
