"use server";

import { sql } from "drizzle-orm";
import { db } from "@/db";
import { brandKits } from "@/db/schema";
import { parseBrandKit, type BrandKit } from "@/lib/brand";
import { requireUserId } from "@/lib/session";

/** Guarda el kit completo (upsert). Valida colores, fuentes y que los logos sean del usuario. */
export async function saveBrand(kit: BrandKit): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const parsed = parseBrandKit(kit, userId);
  if (!parsed) return { ok: false, error: "El kit de marca no es válido." };
  await db
    .insert(brandKits)
    .values({ userId, data: parsed })
    .onConflictDoUpdate({ target: brandKits.userId, set: { data: parsed, updatedAt: sql`now()` } });
  return { ok: true };
}
