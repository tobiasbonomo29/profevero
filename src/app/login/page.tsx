import Image from "next/image";
import { redirect } from "next/navigation";
import { ProfeAvatar } from "@/components/ProfeAvatar";
import { SiteFooter } from "@/components/SiteFooter";
import { getUser } from "@/lib/auth";
import { IS_DEMO } from "@/lib/config";
import { DEMO_PASSWORD } from "@/lib/repo/demo-data";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const user = await getUser();
  if (user) redirect(user.role === "admin" ? "/profe" : "/");

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-8 px-5 py-10 md:grid-cols-2">
        <div className="relative hidden h-[560px] overflow-hidden rounded-[2rem] shadow-suave md:block">
          <Image src="/img/profe-hero.jpg" alt="Ilustración de la Profe Veru" fill sizes="(min-width: 768px) 480px, 0px" className="object-cover" style={{ objectPosition: "50% 0%" }} priority />
        </div>
        <div className="card mx-auto w-full max-w-md p-7 sm:p-9">
          <div className="mb-7 flex flex-col items-center text-center">
            <ProfeAvatar size={96} />
            <p className="mt-4 text-sm font-extrabold uppercase tracking-widest text-turquesa">Profe Veru</p>
            <h1 className="mt-1 text-3xl font-extrabold text-brand">Pausas Activas</h1>
            <p className="mt-2 text-tinta/75">Entrá con el usuario de tu empresa y hacé una pausa. ¡Tu cuerpo te lo agradece!</p>
          </div>
          <LoginForm />
          {IS_DEMO && (
            <div className="mt-6 rounded-2xl bg-crema p-4 text-sm">
              <p className="font-bold">Cuentas de demo (contraseña: {DEMO_PASSWORD})</p>
              <ul className="mt-1 space-y-0.5 text-tinta/80">
                <li>equipo@estudiorios.com · acceso activo</li>
                <li>rrhh@logisticaandina.com · por vencer</li>
                <li>oficina@cafebruma.com · vencida</li>
                <li>profe@demo.com · panel de la profe</li>
              </ul>
              <p className="mt-2 text-xs text-tinta/60">
                Es una demo con datos de ejemplo: los cambios que hagas pueden reiniciarse en cualquier momento.
              </p>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
      {IS_DEMO && <div className="h-16" />}
    </div>
  );
}
