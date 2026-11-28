import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export type CurrentUser = {
  id: string;
  name: string;
  username: string;
};

/**
 * Usuario de la sesión para renderizar (capa de acceso a datos).
 * `use cache: private` puede leer headers() y solo se cachea en el navegador.
 * Debe llamarse dentro de un <Suspense> (Cache Components).
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  "use cache: private";
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const u = session.user as typeof session.user & { username?: string | null };
  return { id: u.id, name: u.name, username: u.username ?? "" };
}

/** Sesión opcional, sin caché (para /sign-in). */
export async function getOptionalUserId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}

/**
 * Para Server Actions y Route Handlers: siempre relee la sesión, sin caché,
 * para que cada acción se autorice sola.
 */
export async function requireUserId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  return session.user.id;
}
