"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/profe", label: "Empresas", icon: "🏢", match: (p: string) => p === "/profe" || p.startsWith("/profe/empresas") },
  { href: "/profe/capsulas", label: "Cápsulas", icon: "🎬", match: (p: string) => p.startsWith("/profe/capsulas") },
  { href: "/profe/ajustes", label: "Ajustes", icon: "⚙️", match: (p: string) => p.startsWith("/profe/ajustes") },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="mx-auto grid max-w-4xl grid-cols-3 gap-2 px-5 pb-4">
      {LINKS.map((l) => {
        const active = l.match(path);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-2xl px-2 py-3 text-base font-extrabold sm:flex-row sm:justify-center sm:gap-2 ${
              active ? "bg-brand text-white" : "bg-crema text-brand hover:bg-brand/10"
            }`}
          >
            <span aria-hidden className="text-xl">{l.icon}</span>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
