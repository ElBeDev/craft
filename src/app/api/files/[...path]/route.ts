import { get } from "@vercel/blob";
import { auth } from "@/lib/auth";

/**
 * Sirve archivos del store privado de Blob solo a su dueño:
 * uploads/<userId>/… y thumbnails/<userId>/…
 * La biblioteca común (library/…, meta 14) la ve cualquier usuario con sesión.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/files/[...path]">) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return new Response("No autorizado", { status: 401 });

  const { path } = await ctx.params;
  const pathname = path.map(decodeURIComponent).join("/");
  const [kind, owner] = path;
  const allowed = kind === "library" || ((kind === "uploads" || kind === "thumbnails") && owner === session.user.id);
  if (!allowed || pathname.includes("..")) {
    return new Response("No encontrado", { status: 404 });
  }

  const result = await get(pathname, {
    access: "private",
    ifNoneMatch: request.headers.get("if-none-match") ?? undefined,
  });
  if (!result) return new Response("No encontrado", { status: 404 });

  const headers = new Headers({
    etag: result.blob.etag,
    // Las subidas tienen nombre único (inmutables); las miniaturas cambian (se usa ?v=).
    "cache-control": kind === "thumbnails" ? "private, max-age=60" : "private, max-age=31536000, immutable",
    "x-content-type-options": "nosniff",
  });
  if (result.statusCode === 304) return new Response(null, { status: 304, headers });
  headers.set("content-type", result.blob.contentType);
  headers.set("content-length", String(result.blob.size));
  return new Response(result.stream, { headers });
}
