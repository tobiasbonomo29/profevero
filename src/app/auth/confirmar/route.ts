import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { IS_DEMO } from "@/lib/config";
import { createSupabaseServer } from "@/lib/supabase/server";

/** Link del mail de "olvidé mi contraseña": valida el token y abre la sesión. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("siguiente") ?? "/cuenta/clave";
  const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/cuenta/clave";

  if (!IS_DEMO && tokenHash && type) {
    const sb = await createSupabaseServer();
    const { error } = await sb.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(safe, request.url));
  }
  return NextResponse.redirect(new URL("/recuperar?error=1", request.url));
}
