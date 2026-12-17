export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

/** Sin Supabase configurado, la app corre en modo demo con datos de ejemplo. */
export const IS_DEMO = !SUPABASE_URL || !SUPABASE_ANON_KEY;

export const DEMO_COOKIE = "demo_session";
