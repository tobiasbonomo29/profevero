import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_COOKIE, IS_DEMO, SUPABASE_ANON_KEY, SUPABASE_URL } from "./lib/config";

// Chequeo optimista: refresca la sesión de Supabase y manda al login si no hay sesión.
// El control real (rol, vencimiento) se hace en cada página/acción y en la base con RLS.
export async function proxy(request: NextRequest) {
  const isLogin = request.nextUrl.pathname.startsWith("/login");

  if (IS_DEMO) {
    if (!isLogin && !request.cookies.get(DEMO_COOKIE)) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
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

  if (!data.user && !isLogin) {
    const redirect = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|img/|.*\\.(?:png|jpg|jpeg|svg|webp)$).*)"],
};
