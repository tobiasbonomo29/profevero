import Link from "next/link";
import { CapsuleForm } from "@/components/admin/CapsuleForm";
import { requireAdmin } from "@/lib/auth";
import { IS_DEMO } from "@/lib/config";
import { repo } from "@/lib/repo";
import { saveCapsuleAction } from "../../actions";

export default async function NuevaCapsulaPage() {
  await requireAdmin();
  const companies = await repo.listCompanies();
  return (
    <div className="flex flex-col gap-6">
      <Link href="/profe/capsulas" className="w-fit font-bold text-brand hover:underline">← Cápsulas</Link>
      <h1 className="text-3xl font-extrabold text-brand">Nueva cápsula</h1>
      <CapsuleForm
        action={saveCapsuleAction.bind(null, null)}
        companies={companies.map((c) => ({ id: c.id, label: c.name }))}
        canUpload={!IS_DEMO}
      />
    </div>
  );
}
