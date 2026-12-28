import Link from "next/link";
import { ProfeAvatar } from "@/components/ProfeAvatar";

export default function NotFound() {
  return (
    <section className="card mx-auto flex max-w-lg flex-col items-center gap-5 px-6 py-10 text-center">
      <ProfeAvatar size={96} />
      <h1 className="text-2xl font-extrabold text-brand">No encontramos esta cápsula</h1>
      <p className="text-lg text-tinta/80">Puede que no esté incluida en tu plan o que ya no esté disponible.</p>
      <Link href="/pausas" className="btn-primary text-lg">Ver mis cápsulas</Link>
    </section>
  );
}
