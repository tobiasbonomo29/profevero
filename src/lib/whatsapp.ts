export function waLink(number: string, text: string): string | null {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Botón "Renovar por WhatsApp" del cliente hacia la profe. */
export function whatsappHref(number: string, clientName: string): string | null {
  return waLink(number, `¡Hola Veru! Te escribo de ${clientName}. Quiero renovar el acceso a las pausas activas.`);
}

/** Consulta general desde la portada. */
export function whatsappContact(number: string): string | null {
  return waLink(number, "¡Hola Veru! Vi las pausas activas en la web y quiero hacerte una consulta.");
}
