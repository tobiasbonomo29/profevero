// Crea (o promueve) el usuario de la profe. Uso: npm run supabase:admin -- email@dominio.com "contraseña"
import { adminClient } from "./supabase-env.mjs";

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error('Uso: npm run supabase:admin -- email@dominio.com "contraseña-de-8-o-más"');
  process.exit(1);
}
const sb = adminClient();

let userId;
const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true });
if (data?.user) {
  userId = data.user.id;
  console.log(`✓ Usuario creado: ${email}`);
} else if (error?.message.toLowerCase().includes("already")) {
  // Ya existía: buscarlo y actualizarle la contraseña.
  for (let page = 1; !userId; page++) {
    const { data: list } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (!list?.users.length) break;
    userId = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
  }
  if (!userId) throw new Error("El usuario existe pero no lo encontré.");
  await sb.auth.admin.updateUserById(userId, { password });
  console.log(`✓ El usuario ya existía: le actualicé la contraseña`);
} else {
  console.error(`✗ ${error?.message}`);
  process.exit(1);
}

const { error: pErr } = await sb
  .from("profiles")
  .upsert({ user_id: userId, role: "admin", company_id: null, email: email.toLowerCase() });
if (pErr) {
  console.error(`✗ No pude darle rol admin: ${pErr.message} (¿corriste la migración?)`);
  process.exit(1);
}
console.log("✓ Rol admin asignado. Ya puede entrar al panel.");
