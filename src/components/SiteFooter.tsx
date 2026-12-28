import Link from "next/link";
import { repo } from "@/lib/repo";
import { whatsappContact } from "@/lib/whatsapp";

export async function SiteFooter() {
  const settings = await repo.getSettings();
  const wa = whatsappContact(settings.whatsappNumber);
  return (
    <footer className="mt-auto border-t border-brand/10 px-5 py-8 text-center text-sm text-tinta/70">
      <p className="mx-auto max-w-2xl">{settings.disclaimer}</p>
      <nav className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 font-bold text-brand">
        <Link href="/terminos" className="hover:underline">Términos y condiciones</Link>
        <Link href="/privacidad" className="hover:underline">Privacidad</Link>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="hover:underline">
            WhatsApp
          </a>
        )}
      </nav>
      <p className="mt-3 text-xs text-tinta/50">© {new Date().getFullYear()} Profe Veru · profeveru.com</p>
    </footer>
  );
}
