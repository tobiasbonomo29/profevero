import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { ProfeAvatar } from "@/components/ProfeAvatar";
import { requireAdmin } from "@/lib/auth";
import { IS_DEMO } from "@/lib/config";
import { repo } from "@/lib/repo";

export default async function ProfeLayout({ children }: LayoutProps<"/profe">) {
  await requireAdmin();
  const requests = await repo.listServiceRequests();
  const newRequests = requests.filter((r) => r.status === "nuevo").length;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-brand/10 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-4">
          <ProfeAvatar size={44} />
          <div className="flex-1 leading-tight">
            <p className="text-xl font-extrabold text-brand">¡Hola, Veru!</p>
            <p className="text-sm text-tinta/70">Tu panel de pausas activas</p>
          </div>
          <Link href="/" className="hidden rounded-xl px-3 py-2 font-bold text-brand hover:bg-brand/10 sm:block">Ver la web</Link>
          <form action={logout}>
            <button className="rounded-xl px-3 py-2 font-bold text-brand hover:bg-brand/10">Salir</button>
          </form>
        </div>
        <AdminNav newRequests={newRequests} />
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-6 pb-28 md:py-8">{children}</main>
      {IS_DEMO && <div className="h-16 md:h-16" />}
    </div>
  );
}
