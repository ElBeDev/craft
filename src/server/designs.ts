import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { designs } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";

/**
 * Capa de acceso a datos de diseños. Cada función resuelve el usuario de la
 * sesión en el servidor y filtra por su id; nunca recibe un userId de fuera.
 *
 * Sin `use cache` a propósito: la caché de servidor de Next vive por instancia
 * y un cambio podría no verse en otra. Estas consultas son pequeñas y rápidas.
 */

export type DesignSummary = {
  id: string;
  title: string;
  kind: string;
  width: number;
  height: number;
  thumbnailUrl: string | null;
  isTemplate: boolean;
  createdAt: string;
  updatedAt: string;
};

const summaryColumns = {
  id: designs.id,
  title: designs.title,
  kind: designs.kind,
  width: designs.width,
  height: designs.height,
  thumbnailUrl: designs.thumbnailUrl,
  isTemplate: designs.isTemplate,
  createdAt: designs.createdAt,
  updatedAt: designs.updatedAt,
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isDesignId = (id: string) => UUID.test(id);

function serialize<T extends { createdAt: Date; updatedAt: Date }>(row: T) {
  return { ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}

export async function listMyDesigns(): Promise<DesignSummary[]> {
  const user = await getCurrentUser();
  const rows = await db
    .select(summaryColumns)
    .from(designs)
    .where(and(eq(designs.userId, user.id), eq(designs.isTemplate, false)))
    .orderBy(desc(designs.updatedAt));
  return rows.map(serialize);
}

/** Plantillas propias (diseños con is_template). */
export async function listMyTemplates(): Promise<DesignSummary[]> {
  const user = await getCurrentUser();
  const rows = await db
    .select(summaryColumns)
    .from(designs)
    .where(and(eq(designs.userId, user.id), eq(designs.isTemplate, true)))
    .orderBy(desc(designs.updatedAt));
  return rows.map(serialize);
}

/** Devuelve el diseño solo si es del usuario actual; si no, null. */
export async function getMyDesign(id: string) {
  if (!isDesignId(id)) return null;
  const user = await getCurrentUser();
  const [row] = await db
    .select({ ...summaryColumns, data: designs.data, shareToken: designs.shareToken })
    .from(designs)
    .where(and(eq(designs.id, id), eq(designs.userId, user.id)))
    .limit(1);
  return row ? serialize(row) : null;
}
