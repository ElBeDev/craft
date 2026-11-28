"use server";

import { randomBytes } from "node:crypto";
import { copy, del } from "@vercel/blob";
import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { designs } from "@/db/schema";
import { MAX_DESIGN_BYTES, parseDesignData } from "@/editor/model";
import { resizeDesign } from "@/editor/resize";
import { CUSTOM_LIMITS, FORMATS, isPresetKind, kindLabel } from "@/lib/formats";
import { requireUserId } from "@/lib/session";
import { STARTER_TEMPLATES } from "@/lib/starter-templates";
import { isDesignId } from "./designs";
import { getLibraryTemplate } from "./library";

/** Copia la miniatura de un diseño a otro (cada uno tiene su propio archivo). */
async function copyThumbnail(userId: string, fromId: string, fromUrl: string | null, toId: string) {
  if (!fromUrl) return null;
  const to = `thumbnails/${userId}/${toId}.png`;
  try {
    await copy(`thumbnails/${userId}/${fromId}.png`, to, { access: "private", contentType: "image/png", addRandomSuffix: false, allowOverwrite: true });
    return `/api/files/${to}?v=${Date.now()}`;
  } catch {
    return null;
  }
}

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
  const [row] = await db
    .insert(designs)
    .values({
      userId,
      title: `${src.title} (copia)`.slice(0, TITLE_MAX),
      kind: src.kind,
      width: src.width,
      height: src.height,
      data: src.data,
      isTemplate: src.isTemplate,
    })
    .returning({ id: designs.id });
  const thumb = await copyThumbnail(userId, src.id, src.thumbnailUrl, row.id);
  if (thumb) await db.update(designs).set({ thumbnailUrl: thumb }).where(eq(designs.id, row.id));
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
  await del(`thumbnails/${userId}/${id}.png`).catch(() => {});
  refresh();
  return { ok: true };
}

/** Guarda una copia del diseño como plantilla propia (el original no cambia). */
export async function saveAsTemplate(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!isDesignId(id)) return { ok: false, error: "Diseño no encontrado." };
  const [src] = await db.select().from(designs).where(and(eq(designs.id, id), eq(designs.userId, userId))).limit(1);
  if (!src) return { ok: false, error: "Diseño no encontrado." };
  const [row] = await db
    .insert(designs)
    .values({ userId, title: src.title, kind: src.kind, width: src.width, height: src.height, data: src.data, isTemplate: true })
    .returning({ id: designs.id });
  const thumb = await copyThumbnail(userId, src.id, src.thumbnailUrl, row.id);
  if (thumb) await db.update(designs).set({ thumbnailUrl: thumb }).where(eq(designs.id, row.id));
  refresh();
  return { ok: true };
}

/** Crea un diseño nuevo desde una plantilla propia o una de inicio, y lo abre. */
export async function createFromTemplate(input: { templateId: string } | { starter: string } | { library: string }) {
  const userId = await requireUserId();
  let values: { title: string; kind: string; width: number; height: number; data: typeof designs.$inferInsert.data };
  let fromTemplate: { id: string; thumbnailUrl: string | null } | null = null;

  if ("library" in input) {
    // Meta 14: plantilla de la biblioteca común (cualquier usuario con sesión).
    const t = isDesignId(input.library) ? await getLibraryTemplate(input.library) : null;
    if (!t) return { ok: false, error: "Plantilla no encontrada." } satisfies ActionResult;
    values = { title: t.title, kind: t.kind, width: t.width, height: t.height, data: t.data };
  } else if ("starter" in input) {
    const st = STARTER_TEMPLATES.find((t) => t.key === input.starter);
    if (!st) return { ok: false, error: "Plantilla no encontrada." } satisfies ActionResult;
    values = { title: st.title, kind: st.kind, width: st.width, height: st.height, data: st.data };
  } else {
    if (!isDesignId(input.templateId)) return { ok: false, error: "Plantilla no encontrada." } satisfies ActionResult;
    const [t] = await db
      .select()
      .from(designs)
      .where(and(eq(designs.id, input.templateId), eq(designs.userId, userId), eq(designs.isTemplate, true)))
      .limit(1);
    if (!t) return { ok: false, error: "Plantilla no encontrada." } satisfies ActionResult;
    values = { title: t.title, kind: t.kind, width: t.width, height: t.height, data: t.data };
    fromTemplate = { id: t.id, thumbnailUrl: t.thumbnailUrl };
  }

  const [row] = await db.insert(designs).values({ userId, ...values }).returning({ id: designs.id });
  if (fromTemplate) {
    const thumb = await copyThumbnail(userId, fromTemplate.id, fromTemplate.thumbnailUrl, row.id);
    if (thumb) await db.update(designs).set({ thumbnailUrl: thumb }).where(eq(designs.id, row.id));
  }
  redirect(`/design/${row.id}`);
}

/**
 * Pasa un diseño a otro formato reacomodando sus elementos (meta 10).
 * mode "copy": crea un diseño nuevo y lo abre; "replace": cambia este diseño.
 */
export async function resizeDesignTo(id: string, target: { kind: string; width?: number; height?: number }, mode: "copy" | "replace") {
  const userId = await requireUserId();
  if (!isDesignId(id)) return { ok: false, error: "Diseño no encontrado." } satisfies ActionResult;

  let width: number;
  let height: number;
  let kind: string;
  if (isPresetKind(target.kind)) {
    ({ width, height } = FORMATS[target.kind]);
    kind = target.kind;
  } else if (target.kind === "custom") {
    width = Math.round(Number(target.width));
    height = Math.round(Number(target.height));
    const ok = (n: number) => Number.isFinite(n) && n >= CUSTOM_LIMITS.min && n <= CUSTOM_LIMITS.max;
    if (!ok(width) || !ok(height)) return { ok: false, error: `Las medidas deben estar entre ${CUSTOM_LIMITS.min} y ${CUSTOM_LIMITS.max} px.` } satisfies ActionResult;
    kind = "custom";
  } else {
    return { ok: false, error: "Formato desconocido." } satisfies ActionResult;
  }

  const [src] = await db.select().from(designs).where(and(eq(designs.id, id), eq(designs.userId, userId))).limit(1);
  if (!src) return { ok: false, error: "Diseño no encontrado." } satisfies ActionResult;
  const data = parseDesignData(src.data);
  if (!data) return { ok: false, error: "El contenido del diseño no es válido." } satisfies ActionResult;
  if (src.width === width && src.height === height) return { ok: false, error: "El diseño ya tiene ese tamaño." } satisfies ActionResult;

  const resized = resizeDesign(data, { width: src.width, height: src.height }, { width, height });
  if (!parseDesignData(resized)) return { ok: false, error: "No se pudo reacomodar el diseño." } satisfies ActionResult;

  if (mode === "copy") {
    const [row] = await db
      .insert(designs)
      .values({ userId, title: `${src.title} (${kindLabel(kind)})`.slice(0, TITLE_MAX), kind, width, height, data: resized, isTemplate: src.isTemplate })
      .returning({ id: designs.id });
    redirect(`/design/${row.id}`);
  }
  await db
    .update(designs)
    // La miniatura vieja ya no corresponde: se regenera al abrir el editor.
    .set({ kind, width, height, data: resized, thumbnailUrl: null, updatedAt: sql`now()` })
    .where(and(eq(designs.id, id), eq(designs.userId, userId)));
  await del(`thumbnails/${userId}/${id}.png`).catch(() => {});
  redirect(`/design/${id}?r=${Date.now()}`);
}

/**
 * Meta 12: activa o desactiva el enlace de solo lectura. Al activar se crea
 * un token nuevo (144 bits); al desactivar se borra y el enlace deja de
 * funcionar. Devuelve el token vigente (o null).
 */
export async function setDesignSharing(id: string, enabled: boolean): Promise<ActionResult & { token?: string | null }> {
  const userId = await requireUserId();
  if (!isDesignId(id)) return { ok: false, error: "Diseño no encontrado." };
  const where = and(eq(designs.id, id), eq(designs.userId, userId));
  if (enabled) {
    const [cur] = await db.select({ token: designs.shareToken }).from(designs).where(where).limit(1);
    if (!cur) return { ok: false, error: "Diseño no encontrado." };
    if (cur.token) return { ok: true, token: cur.token };
  }
  const token = enabled ? randomBytes(18).toString("base64url") : null;
  // No cambia updatedAt: compartir no es editar el diseño.
  const updated = await db.update(designs).set({ shareToken: token }).where(where).returning({ token: designs.shareToken });
  if (!updated.length) return { ok: false, error: "Diseño no encontrado." };
  return { ok: true, token: updated[0].token };
}
