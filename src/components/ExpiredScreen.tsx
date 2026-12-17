import { accessInfo, formatDate } from "@/lib/dates";
import type { Company } from "@/lib/types";
import { ProfeAvatar } from "./ProfeAvatar";

export function ExpiredScreen({ company, whatsappHref }: { company: Company; whatsappHref: string | null }) {
  const pending = accessInfo(company).status === "pendiente";
  return (
    <section className="card mx-auto flex max-w-lg flex-col items-center gap-5 px-6 py-10 text-center">
      <ProfeAvatar size={112} />
      <h1 className="text-2xl font-extrabold text-brand">
        {pending
          ? `Tu acceso empieza el ${formatDate(company.accessStart)}`
          : `Tu acceso finalizó el ${formatDate(company.accessEnd)}`}
      </h1>
      <p className="text-lg text-tinta/80">
        {pending
          ? "Todavía no podés ver las cápsulas. ¡Falta poquito! Si creés que es un error, escribile a la profe."
          : "¡Gracias por moverte con nosotros! Para que tu equipo siga haciendo sus pausas, renová el acceso escribiéndole a la profe."}
      </p>
      {whatsappHref && (
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-whatsapp w-full text-lg sm:w-auto">
          Renovar por WhatsApp
        </a>
      )}
    </section>
  );
}
