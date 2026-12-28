import Link from "next/link";
import { ProfeAvatar } from "./ProfeAvatar";

export function BrandMark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3">
      <ProfeAvatar size={40} className="ring-2" />
      <span className="leading-tight">
        <span className="block text-xs font-extrabold uppercase tracking-widest text-turquesa">Profe Veru</span>
        <span className="block font-extrabold text-brand">Pausas Activas</span>
      </span>
    </Link>
  );
}
