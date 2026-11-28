"use server";

import { del, head, put } from "@vercel/blob";
import { and, desc, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { designs, uploads } from "@/db/schema";
import { requireUserId } from "@/lib/session";
import { isDesignId } from "./designs";

export type UploadItem = {
  id: string;
  src: string;
  name: string;
  width: number;
  height: number;
  size: number;
  createdAt: string;
};

const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const toSrc = (pathname: string) => `/api/files/${pathname}`;

function serialize(r: typeof uploads.$inferSelect): UploadItem {
  return { id: r.id, src: toSrc(r.pathname), name: r.name, width: r.width, height: r.height, size: r.size, createdAt: r.createdAt.toISOString() };
}

/**
 * Registra una imagen que el navegador ya subió a Blob. Verifica en Blob que
 * el archivo exista y sea del usuario, y toma de ahí el tipo y el tamaño reales.
 */
export async function registerUpload(input: { pathname: string; name: string; width: number; height: number }): Promise<{ ok: true; item: UploadItem } | { ok: false; error: string }> {
  const userId = await requireUserId();
  const { pathname } = input;
  if (typeof pathname !== "string" || !pathname.startsWith(`uploads/${userId}/`) || pathname.includes("..")) {
    return { ok: false, error: "Archivo no válido." };
  }
  const width = Math.round(Number(input.width));
  const height = Math.round(Number(input.height));
  if (!(width > 0 && width <= 20000 && height > 0 && height <= 20000)) return { ok: false, error: "Medidas de imagen no válidas." };

  let meta: Awaited<ReturnType<typeof head>>;
  try {
    meta = await head(pathname);
  } catch {
    return { ok: false, error: "No se encontró el archivo subido." };
  }
  if (!ALLOWED.includes(meta.contentType)) return { ok: false, error: "Formato no permitido." };

  const [row] = await db
    .insert(uploads)
    .values({ userId, pathname, name: String(input.name ?? "imagen").slice(0, 120), contentType: meta.contentType, size: meta.size, width, height })
    .onConflictDoNothing()
    .returning();
  if (!row) return { ok: false, error: "La imagen ya estaba registrada." };
  return { ok: true, item: serialize(row) };
}

export async function listMyUploads(): Promise<UploadItem[]> {
  const userId = await requireUserId();
  const rows = await db.select().from(uploads).where(eq(uploads.userId, userId)).orderBy(desc(uploads.createdAt)).limit(200);
  return rows.map(serialize);
}

export async function deleteUpload(id: string): Promise<{ ok: boolean; error?: string }> {
  const userId = await requireUserId();
  if (!isDesignId(id)) return { ok: false, error: "No encontrada." };
  const [row] = await db.delete(uploads).where(and(eq(uploads.id, id), eq(uploads.userId, userId))).returning();
  if (!row) return { ok: false, error: "No encontrada." };
  await del(row.pathname).catch(() => {});
  return { ok: true };
}

/** Guarda la miniatura del diseño (PNG pequeño generado en el navegador). */
export async function saveThumbnail(designId: string, dataUrl: string): Promise<{ ok: boolean }> {
  const userId = await requireUserId();
  if (!isDesignId(designId) || typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/png;base64,")) return { ok: false };
  const bytes = Buffer.from(dataUrl.slice("data:image/png;base64,".length), "base64");
  if (bytes.length > 600_000) return { ok: false };
  // Debe ser un diseño del usuario.
  const [owned] = await db.select({ id: designs.id }).from(designs).where(and(eq(designs.id, designId), eq(designs.userId, userId))).limit(1);
  if (!owned) return { ok: false };

  const pathname = `thumbnails/${userId}/${designId}.png`;
  await put(pathname, bytes, { access: "private", contentType: "image/png", addRandomSuffix: false, allowOverwrite: true });
  await db
    .update(designs)
    .set({ thumbnailUrl: `/api/files/${pathname}?v=${Date.now()}`, updatedAt: sql`${designs.updatedAt}` })
    .where(and(eq(designs.id, designId), eq(designs.userId, userId)));
  return { ok: true };
}

/** Para el panel: refresca la vista de Mis diseños al salir del editor. */
export async function refreshDashboard() {
  await requireUserId();
  refresh();
}
