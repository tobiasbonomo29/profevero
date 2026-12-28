import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { DEMO_COOKIE, IS_DEMO } from "@/lib/config";
import { demoMedia } from "@/lib/media";

/** Solo demo: sirve los archivos guardados en memoria (logos, voces, música, clips). */
export async function GET(_req: Request, ctx: RouteContext<"/api/media/[...path]">) {
  if (!IS_DEMO) return new NextResponse(null, { status: 404 });
  const { path } = await ctx.params;
  const [bucket] = path;
  if (bucket === "videos" && !(await cookies()).get(DEMO_COOKIE)) return new NextResponse(null, { status: 401 });
  const file = demoMedia().get(path.join("/"));
  if (!file) return new NextResponse(null, { status: 404 });
  return new NextResponse(file.bytes as BodyInit, {
    headers: { "Content-Type": file.type, "Cache-Control": "private, max-age=3600" },
  });
}
