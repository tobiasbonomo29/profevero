export function whatsappHref(number: string, companyName: string): string | null {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  const text = `¡Hola Veru! Te escribo de ${companyName}. Queremos renovar el acceso a las pausas activas.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
