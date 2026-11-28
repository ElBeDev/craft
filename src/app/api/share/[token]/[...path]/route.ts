import { get } from "@vercel/blob";
import { getSharedDesign } from "@/server/share";

/**
 * Imágenes de un diseño compartido (meta 12), sin sesión. Solo entrega el
 * archivo si el token es de un diseño compartido, la ruta es una subida del
 * dueño de ese diseño y el diseño de verdad usa esa imagen.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/share/[token]/[...path]">) {
  const { token, path } = await ctx.params;
  const notFound = () => new Response("No encontrado", { status: 404 });

  const design = await getSharedDesign(token);
  if (!design) return notFound();
  const pathname = path.map(decodeURIComponent).join("/");
  // Subidas del dueño o imágenes de la biblioteca común (meta 14).
  if (pathname.includes("..") || !(pathname.startsWith(`uploads/${design.userId}/`) || pathname.startsWith("library/"))) return notFound();
  if (!JSON.stringify(design.data).includes(`"/api/files/${pathname}"`)) return notFound();

  const result = await get(pathname, {
    access: "private",
    ifNoneMatch: request.headers.get("if-none-match") ?? undefined,
  });
  if (!result) return notFound();

  const headers = new Headers({
    etag: result.blob.etag,
    // Caché solo en el navegador de quien ve el enlace (nunca en la CDN), por si se desactiva.
    "cache-control": "private, max-age=3600",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
  });
  if (result.statusCode === 304) return new Response(null, { status: 304, headers });
  headers.set("content-type", result.blob.contentType);
  headers.set("content-length", String(result.blob.size));
  return new Response(result.stream, { headers });
}
