import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-md p-8 text-center">
      <h1 className="text-2xl font-extrabold text-brand">No encontramos esta cápsula</h1>
      <p className="mt-2 text-tinta/75">Puede que no esté asignada a tu empresa.</p>
      <Link href="/" className="btn-primary mt-6">Volver al inicio</Link>
    </div>
  );
}
