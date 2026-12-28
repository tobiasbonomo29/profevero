import Link from "next/link";
import { accessInfo, formatDate } from "@/lib/dates";
import type { Company } from "@/lib/types";
import { ProfeAvatar } from "./ProfeAvatar";

export function ExpiredScreen({
  company,
  whatsappHref,
  canPayOnline,
}: {
  company: Company;
  whatsappHref: string | null;
  canPayOnline: boolean;
}) {
  const { status } = accessInfo(company);
  const title =
    status === "pendiente"
      ? `Tu acceso empieza el ${formatDate(company.accessStart!)}`
      : status === "sin_activar"
        ? "Activá tu plan para empezar"
        : `Tu acceso finalizó el ${formatDate(company.accessEnd!)}`;
  const text =
    status === "pendiente"
      ? "Todavía no podés ver las cápsulas. ¡Falta poquito! Si creés que es un error, escribile a la profe."
      : status === "sin_activar"
        ? "Tu cuenta ya está creada. Pagá el primer mes y empezá a hacer tus pausas al instante."
        : company.kind === "empresa"
          ? "¡Gracias por moverte con nosotros! Para que tu equipo siga haciendo sus pausas, renová el acceso."
          : "¡Gracias por moverte con nosotros! Renová el acceso para seguir con tus pausas.";
  return (
    <section className="card mx-auto flex max-w-lg flex-col items-center gap-5 px-6 py-10 text-center">
      <ProfeAvatar size={112} />
      <h1 className="text-2xl font-extrabold text-brand">{title}</h1>
      <p className="text-lg text-tinta/80">{text}</p>
      {status !== "pendiente" && (
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          {canPayOnline && (
            <Link href="/cuenta#pagar" className="btn-primary text-lg">
              {status === "sin_activar" ? "Pagar el primer mes" : "Renovar online"}
            </Link>
          )}
          {whatsappHref && (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-whatsapp text-lg">
              Renovar por WhatsApp
            </a>
          )}
        </div>
      )}
    </section>
  );
}
