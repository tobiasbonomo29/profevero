import Link from "next/link";
import { notFound } from "next/navigation";
import { CapsuleForm } from "@/components/admin/CapsuleForm";
import { requireAdmin } from "@/lib/auth";
import { IS_DEMO } from "@/lib/config";
import { repo } from "@/lib/repo";
import { saveCapsuleAction } from "../../actions";

export default async function EditarCapsulaPage({ params }: PageProps<"/profe/capsulas/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const [capsule, companies] = await Promise.all([repo.getCapsule(id), repo.listCompanies()]);
  if (!capsule) notFound();
  return (
    <div className="flex flex-col gap-6">
      <Link href="/profe/capsulas" className="w-fit font-bold text-brand hover:underline">← Cápsulas</Link>
      <h1 className="text-3xl font-extrabold text-brand">Editar cápsula</h1>
      <CapsuleForm
        action={saveCapsuleAction.bind(null, id)}
        companies={companies.map((c) => ({ id: c.id, label: c.name }))}
        initial={capsule}
        canUpload={!IS_DEMO}
      />
    </div>
  );
}
