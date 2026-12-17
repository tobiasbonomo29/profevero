import { requireAdmin } from "@/lib/auth";
import { repo } from "@/lib/repo";
import { SettingsForm } from "./SettingsForm";

export default async function AjustesPage() {
  await requireAdmin();
  const settings = await repo.getSettings();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold text-brand">Ajustes</h1>
      <SettingsForm whatsappNumber={settings.whatsappNumber} />
    </div>
  );
}
