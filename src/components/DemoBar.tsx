import { switchDemoUser } from "@/app/actions/auth";
import { getUser } from "@/lib/auth";
import { demoUsersForSwitcher } from "@/lib/repo/demo";
import { DemoSelect } from "./DemoSelect";

const STATUS = { activa: "activa", por_vencer: "por vencer", vencida: "vencida", pendiente: "sin empezar", sin_activar: "sin pagar" };

export async function DemoBar() {
  const user = await getUser();
  const options = demoUsersForSwitcher().map((u) => ({
    value: u.userId,
    label: u.status ? `${u.kind === "particular" ? "👤" : "🏢"} ${u.label} (${STATUS[u.status]})` : `🧑‍🏫 ${u.label}`,
  }));
  return (
    <form
      action={switchDemoUser}
      className="fixed bottom-24 left-1/2 md:bottom-3 z-50 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center gap-2 rounded-2xl bg-tinta/90 px-3 py-2 text-sm text-white shadow-lg backdrop-blur"
    >
      <span className="shrink-0 rounded-lg bg-manteca px-2 py-0.5 text-xs font-extrabold text-tinta">DEMO</span>
      <label htmlFor="demo-user" className="sr-only">Ver como</label>
      <DemoSelect id="demo-user" options={options} defaultValue={user?.userId ?? ""} />
    </form>
  );
}
