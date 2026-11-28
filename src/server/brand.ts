import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { brandKits } from "@/db/schema";
import { DEFAULT_BRAND, parseBrandKit, type BrandKit } from "@/lib/brand";
import { getCurrentUser } from "@/lib/session";

/** Kit de marca del usuario actual (o el de por defecto si aún no tiene). */
export async function getMyBrand(): Promise<BrandKit> {
  const user = await getCurrentUser();
  const [row] = await db.select({ data: brandKits.data }).from(brandKits).where(eq(brandKits.userId, user.id)).limit(1);
  return (row && parseBrandKit(row.data, user.id)) || DEFAULT_BRAND;
}
