"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/profe", label: "Inicio", icon: "🏠", mobile: true, match: (p: string) => p === "/profe" },
  { href: "/profe/clientes", label: "Clientes", icon: "👥", mobile: true, match: (p: string) => p.startsWith("/profe/clientes") },
  { href: "/profe/capsulas", label: "Cápsulas", icon: "🎬", mobile: true, match: (p: string) => p.startsWith("/profe/capsulas") },
  { href: "/profe/estudio", label: "Estudio IA", icon: "✨", mobile: true, match: (p: string) => p.startsWith("/profe/estudio") },
  { href: "/profe/pagos", label: "Pagos", icon: "💳", mobile: false, match: (p: string) => p.startsWith("/profe/pagos") },
  { href: "/profe/pedidos", label: "Pedidos", icon: "📩", mobile: false, match: (p: string) => p.startsWith("/profe/pedidos") },
  { href: "/profe/planes", label: "Planes", icon: "🏷️", mobile: false, match: (p: string) => p.startsWith("/profe/planes") },
  { href: "/profe/ajustes", label: "Ajustes", icon: "⚙️", mobile: false, match: (p: string) => p.startsWith("/profe/ajustes") },
];
const MORE = (p: string) => ["/profe/pagos", "/profe/pedidos", "/profe/planes", "/profe/ajustes", "/profe/mas"].some((x) => p.startsWith(x));

/** Escritorio: barra arriba con todo. Celular: barra fija abajo con lo principal + "Más". */
export function AdminNav({ newRequests }: { newRequests: number }) {
  const path = usePathname();
  const badge = (href: string) =>
    href === "/profe/pedidos" && newRequests > 0 ? (
      <span className="ml-1 rounded-full bg-durazno px-1.5 text-xs text-tinta">{newRequests}</span>
    ) : null;
  return (
    <>
      <nav className="mx-auto hidden max-w-5xl flex-wrap gap-2 px-5 pb-4 md:flex">
        {LINKS.map((l) => {
          const active = l.match(path);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 font-extrabold ${active ? "bg-brand text-white" : "bg-crema text-brand hover:bg-brand/10"}`}
            >
              <span aria-hidden>{l.icon}</span>
              {l.label}
              {badge(l.href)}
            </Link>
          );
        })}
      </nav>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-brand/10 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {[...LINKS.filter((l) => l.mobile), { href: "/profe/mas", label: "Más", icon: "☰", match: MORE }].map((l) => {
          const active = l.match(path);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center gap-0.5 py-2.5 text-xs font-extrabold ${active ? "text-brand" : "text-tinta/60"}`}
            >
              <span aria-hidden className={`text-xl ${active ? "" : "grayscale"}`}>{l.icon}</span>
              {l.label}
              {l.href === "/profe/mas" && newRequests > 0 && (
                <span className="absolute right-[28%] top-1.5 size-2.5 rounded-full bg-durazno" aria-label={`${newRequests} pedidos nuevos`} />
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
