import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { ProfeAvatar } from "@/components/ProfeAvatar";
import { SiteFooter } from "@/components/SiteFooter";
import { IS_DEMO } from "@/lib/config";

export default function EmpresaLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-brand/10 bg-crema/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <Link href="/" className="flex items-center gap-3">
            <ProfeAvatar size={40} className="ring-2" />
            <span className="leading-tight">
              <span className="block text-xs font-extrabold uppercase tracking-widest text-turquesa">Profe Veru</span>
              <span className="block font-extrabold text-brand">Pausas Activas</span>
            </span>
          </Link>
          <form action={logout}>
            <button className="rounded-xl px-3 py-2 text-sm font-bold text-brand hover:bg-brand/10">Salir</button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">{children}</main>
      <SiteFooter />
      {IS_DEMO && <div className="h-16" />}
    </div>
  );
}
