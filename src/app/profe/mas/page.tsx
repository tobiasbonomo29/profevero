import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

const ITEMS = [
  { href: "/profe/pagos", icon: "💳", label: "Pagos", text: "Cobros online y manuales" },
  { href: "/profe/pedidos", icon: "📩", label: "Pedidos presenciales", text: "Mindfulness y packs por día" },
  { href: "/profe/planes", icon: "🏷️", label: "Planes y precios", text: "Lo que se ve en la web" },
  { href: "/profe/ajustes", icon: "⚙️", label: "Ajustes", text: "WhatsApp, banner de la portada, textos" },
  { href: "/", icon: "🌐", label: "Ver la web", text: "Cómo la ven tus clientes" },
];

export default async function MasPage() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-extrabold text-brand">Más</h1>
      <ul className="flex flex-col gap-3">
        {ITEMS.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="card flex items-center gap-4 p-5">
              <span className="text-3xl" aria-hidden>{i.icon}</span>
              <span>
                <span className="block text-lg font-extrabold">{i.label}</span>
                <span className="text-tinta/65">{i.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
