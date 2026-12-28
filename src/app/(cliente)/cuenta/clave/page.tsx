import { requireCompanyUser } from "@/lib/auth";
import { ChangePasswordForm } from "../forms";

export default async function ClavePage() {
  await requireCompanyUser();
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6">
      <h1 className="text-3xl font-extrabold text-brand">Elegí tu nueva contraseña</h1>
      <div className="card p-6"><ChangePasswordForm /></div>
    </div>
  );
}
