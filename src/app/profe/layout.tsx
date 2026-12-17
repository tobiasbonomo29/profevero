import { logout } from "@/app/actions/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { ProfeAvatar } from "@/components/ProfeAvatar";
import { requireAdmin } from "@/lib/auth";
import { IS_DEMO } from "@/lib/config";

export default async function ProfeLayout({ children }: LayoutProps<"/profe">) {
  await requireAdmin();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-brand/10 bg-white">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-5 py-4">
          <ProfeAvatar size={48} />
          <div className="flex-1 leading-tight">
            <p className="text-xl font-extrabold text-brand">¡Hola, Veru!</p>
            <p className="text-sm text-tinta/70">Tu panel de pausas activas</p>
          </div>
          <form action={logout}>
            <button className="rounded-xl px-3 py-2 font-bold text-brand hover:bg-brand/10">Salir</button>
          </form>
        </div>
        <AdminNav />
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">{children}</main>
      {IS_DEMO && <div className="h-16" />}
    </div>
  );
}
