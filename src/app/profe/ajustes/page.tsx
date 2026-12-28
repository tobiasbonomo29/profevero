import { resetDemo } from "@/app/actions/auth";
import { requireAdmin } from "@/lib/auth";
import { IS_DEMO } from "@/lib/config";
import { repo } from "@/lib/repo";
import { SettingsForm } from "./SettingsForm";

export default async function AjustesPage() {
  await requireAdmin();
  const [settings, projects] = await Promise.all([repo.getSettings(), repo.listAiProjects()]);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold text-brand">Ajustes</h1>
      <SettingsForm settings={settings} projects={projects.filter((p) => p.status === "listo").map((p) => ({ id: p.id, title: p.title }))} />
      {IS_DEMO && (
        <form action={resetDemo} className="card flex flex-col gap-3 p-6">
          <h2 className="text-xl font-extrabold">Demo</h2>
          <p className="text-tinta/75">Vuelve todos los datos de prueba a como estaban al principio.</p>
          <button className="btn-outline w-fit">Reiniciar la demo</button>
        </form>
      )}
    </div>
  );
}
