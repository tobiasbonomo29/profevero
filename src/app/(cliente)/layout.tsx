import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { BrandMark } from "@/components/BrandMark";
import { SiteFooter } from "@/components/SiteFooter";
import { requireCompanyUser } from "@/lib/auth";
import { IS_DEMO } from "@/lib/config";
import { repo } from "@/lib/repo";

export default async function ClienteLayout({ children }: LayoutProps<"/">) {
  const user = await requireCompanyUser();
  const company = await repo.getOwnCompany(user.companyId);
  const logo = company?.kind === "empresa" ? repo.logoUrl(company.logoPath) : null;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-brand/10 bg-crema/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark href="/pausas" />
            {logo && (
              <>
                <span className="hidden h-8 w-px bg-brand/15 sm:block" aria-hidden />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logo} alt={company?.name ?? "Logo"} className="hidden h-9 max-w-[120px] object-contain sm:block" />
              </>
            )}
          </div>
          <nav className="flex items-center gap-1 text-sm font-bold text-brand">
            <Link href="/pausas" className="rounded-xl px-3 py-2 hover:bg-brand/10">Pausas</Link>
            <Link href="/cuenta" className="rounded-xl px-3 py-2 hover:bg-brand/10">Mi cuenta</Link>
            <form action={logout}>
              <button className="rounded-xl px-3 py-2 hover:bg-brand/10">Salir</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">{children}</main>
      <SiteFooter />
      {IS_DEMO && <div className="h-16" />}
    </div>
  );
}
