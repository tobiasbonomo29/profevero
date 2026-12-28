import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { SiteFooter } from "@/components/SiteFooter";
import { getUser, homeFor } from "@/lib/auth";
import { IS_DEMO } from "@/lib/config";

export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const user = await getUser();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-brand/10 bg-crema/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <BrandMark />
          <nav className="flex items-center gap-1 text-sm font-bold text-brand sm:gap-2">
            <Link href="/#planes" className="hidden rounded-xl px-3 py-2 hover:bg-brand/10 sm:block">Planes</Link>
            <Link href="/#presencial" className="hidden rounded-xl px-3 py-2 hover:bg-brand/10 sm:block">Presencial</Link>
            <Link href="/#preguntas" className="hidden rounded-xl px-3 py-2 hover:bg-brand/10 md:block">Preguntas</Link>
            {user ? (
              <Link href={homeFor(user)} className="btn-primary px-4 py-2 text-sm">
                {user.role === "admin" ? "Mi panel" : "Mis pausas"}
              </Link>
            ) : (
              <Link href="/login" className="btn-primary px-4 py-2 text-sm">Ingresar</Link>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <SiteFooter />
      {IS_DEMO && <div className="h-16" />}
    </div>
  );
}
