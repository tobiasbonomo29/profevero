// Verifica que la migración esté aplicada y que exista la profe. Uso: npm run supabase:check
import { adminClient } from "./supabase-env.mjs";

const sb = adminClient();
let ok = true;
const check = (cond, good, bad) => {
  console.log(cond ? `✓ ${good}` : `✗ ${bad}`);
  if (!cond) ok = false;
};

for (const t of ["companies", "profiles", "capsules", "company_capsules", "capsule_views", "app_settings"]) {
  const { error } = await sb.from(t).select("*", { head: true, count: "exact" });
  check(!error, `tabla ${t}`, `tabla ${t}: ${error?.message} → corré la migración en el SQL Editor`);
}

const { data: buckets, error: bErr } = await sb.storage.listBuckets();
if (bErr) check(false, "", `no pude leer Storage: ${bErr.message}`);
else {
  const videos = buckets.find((b) => b.id === "videos");
  const thumbs = buckets.find((b) => b.id === "thumbnails");
  check(videos && !videos.public, "bucket videos (privado)", "falta el bucket videos privado");
  check(thumbs && thumbs.public, "bucket thumbnails (público)", "falta el bucket thumbnails");
}

const { count: caps } = await sb.from("capsules").select("*", { head: true, count: "exact" });
console.log(`· cápsulas cargadas: ${caps ?? 0}`);

const { data: admins } = await sb.from("profiles").select("email").eq("role", "admin");
check(admins?.length, `profe admin: ${admins?.map((a) => a.email).join(", ")}`, "no hay usuario admin → npm run supabase:admin -- email contraseña");

const { data: s } = await sb.from("app_settings").select("whatsapp_number").eq("id", 1).maybeSingle();
console.log(s?.whatsapp_number ? `✓ WhatsApp: ${s.whatsapp_number}` : "· WhatsApp sin cargar (se carga desde Panel → Ajustes)");

process.exit(ok ? 0 : 1);
