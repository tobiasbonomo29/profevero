import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_COOKIE, IS_DEMO, SUPABASE_ANON_KEY, SUPABASE_URL } from "./lib/config";

// Chequeo optimista: refresca la sesión de Supabase y manda al login si una página privada
// no tiene sesión. El control real (rol, vencimiento) se hace en cada página/acción y en la base con RLS.
const PRIVATE = ["/pausas", "/cuenta", "/profe"];

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isPrivate = PRIVATE.some((p) => path === p || path.startsWith(`${p}/`));
  const toLogin = () => {
    const url = new URL("/login", request.url);
    url.searchParams.set("volver", path);
    return NextResponse.redirect(url);
  };

  if (IS_DEMO) {
    return isPrivate && !request.cookies.get(DEMO_COOKIE) ? toLogin() : NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();

  if (!data.user && isPrivate) {
    const redirect = toLogin();
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|img/|api/pagos/webhook|.*\\.(?:png|jpg|jpeg|svg|webp|mp4|mp3)$).*)"],
};
