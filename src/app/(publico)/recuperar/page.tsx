import Link from "next/link";
import { ResetForm } from "./ResetForm";

export default async function RecuperarPage({ searchParams }: PageProps<"/recuperar">) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-5 py-12">
      <div className="card p-7">
        <h1 className="text-2xl font-extrabold text-brand">¿Olvidaste tu contraseña?</h1>
        <p className="mt-1 text-tinta/75">Escribí tu email y te mandamos un link para elegir una nueva.</p>
        {error && <p className="mt-4 rounded-2xl bg-durazno/30 p-3 font-bold text-[#8a3a22]">El link venció o ya se usó. Pedí uno nuevo.</p>}
        <div className="mt-6"><ResetForm /></div>
        <Link href="/login" className="mt-6 block font-bold text-brand hover:underline">← Volver a ingresar</Link>
      </div>
    </div>
  );
}
