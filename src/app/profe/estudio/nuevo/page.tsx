import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { repo } from "@/lib/repo";
import { NewFromCapsuleButton } from "./NewFromCapsuleButton";

export default async function NuevoVideoPage({ searchParams }: PageProps<"/profe/estudio/nuevo">) {
  await requireAdmin();
  const sp = await searchParams;
  const id = typeof sp.capsula === "string" ? sp.capsula : "";
  const capsule = id ? await repo.getCapsule(id) : null;
  if (!capsule) notFound();
  const existing = capsule.aiProjectId ? await repo.getAiProject(capsule.aiProjectId) : null;

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <Link href={`/profe/capsulas/${capsule.id}`} className="font-bold text-turquesa">← Volver a la cápsula</Link>
      <h1 className="text-3xl font-extrabold text-brand">Video con IA para “{capsule.title}”</h1>
      {existing ? (
        <div className="card flex flex-col gap-3 p-5">
          <p className="text-lg">Esta cápsula ya tiene un video con IA.</p>
          <Link href={`/profe/estudio/${existing.id}`} className="btn-primary self-start">Abrir el video</Link>
        </div>
      ) : (
        <div className="card flex flex-col gap-4 p-5">
          <p className="text-lg text-tinta/80">
            La IA escribe un guion de unos 2 minutos con la descripción y los pasos de la cápsula, en tu estilo. Después lo podés corregir, grabar con tu voz y elegir las animaciones.
          </p>
          <NewFromCapsuleButton capsuleId={capsule.id} />
        </div>
      )}
    </div>
  );
}
