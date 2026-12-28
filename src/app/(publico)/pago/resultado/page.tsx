import Link from "next/link";
import { ProfeAvatar } from "@/components/ProfeAvatar";
import { getUser } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { syncPayment } from "@/lib/payments";
import { repo } from "@/lib/repo";

export default async function PagoResultadoPage({ searchParams }: PageProps<"/pago/resultado">) {
  const { id } = await searchParams;
  const user = await getUser();
  const payment = typeof id === "string" && user ? await repo.getPayment(id) : null;
  // Por si el webhook todavía no llegó: consultamos a la pasarela.
  const status = payment ? await syncPayment(payment) : null;
  const company = user?.companyId ? await repo.getOwnCompany(user.companyId) : null;

  const view =
    status === "aprobado"
      ? {
          title: "¡Pago aprobado! 🎉",
          text: company?.accessEnd
            ? `Tu acceso quedó activo hasta el ${formatDate(company.accessEnd, { year: true })}.`
            : "Tu acceso ya está activo.",
          cta: <Link href="/pausas" className="btn-primary text-lg">Empezar mis pausas</Link>,
        }
      : status === "rechazado"
        ? {
            title: "El pago no se pudo completar",
            text: "No se cobró nada. Podés intentar de nuevo con otro medio de pago.",
            cta: <Link href="/cuenta" className="btn-primary text-lg">Intentar de nuevo</Link>,
          }
        : status === "pendiente"
          ? {
              title: "Estamos esperando la confirmación",
              text: "Puede tardar unos minutos. Apenas se acredite, se activa tu acceso automáticamente.",
              cta: <Link href="/cuenta" className="btn-soft text-lg">Ver mi cuenta</Link>,
            }
          : {
              title: "No encontramos el pago",
              text: "Ingresá con tu usuario para ver el estado de tu cuenta.",
              cta: <Link href="/login?volver=/cuenta" className="btn-primary text-lg">Ingresar</Link>,
            };

  return (
    <div className="mx-auto max-w-lg px-5 py-12">
      <section className="card flex flex-col items-center gap-5 px-6 py-10 text-center">
        <ProfeAvatar size={104} />
        <h1 className="text-2xl font-extrabold text-brand">{view.title}</h1>
        <p className="text-lg text-tinta/80">{view.text}</p>
        {view.cta}
      </section>
    </div>
  );
}
