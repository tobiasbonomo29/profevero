import Image from "next/image";

/** Espacio para la caricatura de la profe. Reemplazá /public/img/profe-avatar.png para cambiarla. */
export function ProfeAvatar({ size = 56, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src="/img/profe-avatar.png"
      alt="Profe Veru"
      width={size}
      height={size}
      className={`shrink-0 rounded-full bg-manteca/40 object-cover ring-4 ring-white shadow-suave ${className}`}
      priority
    />
  );
}
