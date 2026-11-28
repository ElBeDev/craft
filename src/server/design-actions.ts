"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { designs } from "@/db/schema";
import { MAX_DESIGN_BYTES, parseDesignData } from "@/editor/model";
import { CUSTOM_LIMITS, FORMATS, isPresetKind } from "@/lib/formats";
import { requireUserId } from "@/lib/session";
import { isDesignId } from "./designs";

export type ActionResult = { ok: true } | { ok: false; error: string };

const TITLE_MAX = 120;

function cleanTitle(raw: unknown) {
  const title = String(raw ?? "").trim().replace(/\s+/g, " ").slice(0, TITLE_MAX);
  return title || null;
}

/** Crea un diseño con un formato preestablecido o medidas personalizadas y lo abre. */
export async function createDesign(input: { kind: string; width?: number; height?: number }) {
  const userId = await requireUserId();

  let width: number;
  let height: number;
  let kind: string;
  if (isPresetKind(input.kind)) {
    ({ width, height } = FORMATS[input.kind]);
    kind = input.kind;
  } else if (input.kind === "custom") {
    width = Math.round(Number(input.width));
    height = Math.round(Number(input.height));
    const ok = (n: number) => Number.isFinite(n) && n >= CUSTOM_LIMITS.min && n <= CUSTOM_LIMITS.max;
    if (!ok(width) || !ok(height)) {
      return { ok: false, error: `Las medidas deben estar entre ${CUSTOM_LIMITS.min} y ${CUSTOM_LIMITS.max} px.` } satisfies ActionResult;
    }
    kind = "custom";
  } else {
    return { ok: false, error: "Formato desconocido." } satisfies ActionResult;
  }

  const [row] = await db.insert(designs).values({ userId, kind, width, height }).returning({ id: designs.id });
  redirect(`/design/${row.id}`);
}

/**
 * Guarda el contenido del lienzo (autoguardado). Valida la forma y el tamaño;
 * no llama a refresh() para no re-renderizar el editor en cada guardado.
 */
export async function saveDesignContent(id: string, data: unknown): Promise<ActionResult & { savedAt?: string }> {
  const userId = await requireUserId();
  if (!isDesignId(id)) return { ok: false, error: "Diseño no encontrado." };
  const parsed = parseDesignData(data);
  if (!parsed) return { ok: false, error: "El contenido del diseño no es válido." };
  if (JSON.stringify(parsed).length > MAX_DESIGN_BYTES) return { ok: false, error: "El diseño es demasiado grande." };
  const updated = await db
    .update(designs)
    .set({ data: parsed, updatedAt: sql`now()` })
    .where(and(eq(designs.id, id), eq(designs.userId, userId)))
    .returning({ updatedAt: designs.updatedAt });
  if (!updated.length) return { ok: false, error: "Diseño no encontrado." };
  return { ok: true, savedAt: updated[0].updatedAt.toISOString() };
}

export async function renameDesign(id: string, rawTitle: string): Promise<ActionResult> {
  const userId = await requireUserId();
  const title = cleanTitle(rawTitle);
  if (!isDesignId(id)) return { ok: false, error: "Diseño no encontrado." };
  if (!title) return { ok: false, error: "El título no puede quedar vacío." };
  const updated = await db
    .update(designs)
    .set({ title, updatedAt: sql`now()` })
    .where(and(eq(designs.id, id), eq(designs.userId, userId)))
    .returning({ id: designs.id });
  if (!updated.length) return { ok: false, error: "Diseño no encontrado." };
  refresh();
  return { ok: true };
}

export async function duplicateDesign(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!isDesignId(id)) return { ok: false, error: "Diseño no encontrado." };
  const [src] = await db
    .select()
    .from(designs)
    .where(and(eq(designs.id, id), eq(designs.userId, userId)))
    .limit(1);
  if (!src) return { ok: false, error: "Diseño no encontrado." };
  await db.insert(designs).values({
    userId,
    title: `${src.title} (copia)`.slice(0, TITLE_MAX),
    kind: src.kind,
    width: src.width,
    height: src.height,
    data: src.data,
    // La miniatura se regenera al guardar (meta 5); así no comparten archivo.
    thumbnailUrl: null,
  });
  refresh();
  return { ok: true };
}

export async function deleteDesign(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!isDesignId(id)) return { ok: false, error: "Diseño no encontrado." };
  const deleted = await db
    .delete(designs)
    .where(and(eq(designs.id, id), eq(designs.userId, userId)))
    .returning({ id: designs.id });
  if (!deleted.length) return { ok: false, error: "Diseño no encontrado." };
  refresh();
  return { ok: true };
}
