import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { designs } from "@/db/schema";

/**
 * Meta 12: lectura pública de un diseño compartido por enlace. No usa la
 * sesión: el token (144 bits aleatorios) es la llave. Sin caché, para que el
 * enlace siempre muestre lo último guardado y deje de funcionar al desactivarlo.
 */

const TOKEN = /^[A-Za-z0-9_-]{24}$/;
export const isShareToken = (token: string) => TOKEN.test(token);

export async function getSharedDesign(token: string) {
  if (!isShareToken(token)) return null;
  const [row] = await db
    .select({ userId: designs.userId, title: designs.title, width: designs.width, height: designs.height, data: designs.data })
    .from(designs)
    .where(eq(designs.shareToken, token))
    .limit(1);
  return row ?? null;
}
