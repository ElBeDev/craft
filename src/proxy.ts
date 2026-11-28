import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Revisión optimista: solo mira si existe la cookie de sesión.
 * La validación real ocurre en el servidor (src/lib/session.ts).
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const url = new URL("/sign-in", request.url);
  if (pathname !== "/") url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Todo excepto /sign-in, la API de auth, lo compartido por enlace (/v y /api/share, meta 12),
  // los internos de Next y archivos estáticos.
  matcher: ["/((?!sign-in|api/auth|v/|api/share/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt)$).*)"],
};
