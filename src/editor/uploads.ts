"use client";

import { upload } from "@vercel/blob/client";
import { registerUpload, type UploadItem } from "@/server/upload-actions";

export const ACCEPTED_IMAGES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_BYTES = 20 * 1024 * 1024;

/**
 * Sube una imagen directo a Vercel Blob (privado) y la registra en la cuenta.
 * El servidor solo acepta rutas uploads/<userId>/ y verifica el archivo.
 */
export async function uploadImage(file: File, userId: string): Promise<UploadItem> {
  if (!ACCEPTED_IMAGES.includes(file.type)) throw new Error(`«${file.name}»: usa PNG, JPG, WEBP o GIF.`);
  if (file.size > MAX_BYTES) throw new Error(`«${file.name}» pesa más de 20 MB.`);

  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  bitmap.close();

  const base = file.name.toLowerCase().replace(/\.[a-z0-9]+$/, "");
  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const safe = base.normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "imagen";

  const blob = await upload(`uploads/${userId}/${safe}.${ext}`, file, {
    access: "private",
    handleUploadUrl: "/api/upload",
    contentType: file.type,
  });
  const result = await registerUpload({ pathname: blob.pathname, name: file.name, width, height });
  if (!result.ok) throw new Error(result.error);
  return result.item;
}

// ---------- caché de imágenes para el lienzo ----------

const cache = new Map<string, HTMLImageElement | "error">();
const listeners = new Set<() => void>();
let version = 0;

export function subscribeImages(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export const getImagesVersion = () => version;

/** Devuelve la imagen si ya cargó; si no, la pide y avisa al terminar. */
export function loadImage(src: string): HTMLImageElement | null {
  const hit = cache.get(src);
  if (hit) return hit === "error" ? null : hit;
  if (typeof window === "undefined") return null;
  const img = new window.Image();
  cache.set(src, img);
  img.onload = () => {
    version++;
    listeners.forEach((l) => l());
  };
  img.onerror = () => {
    cache.set(src, "error");
    version++;
    listeners.forEach((l) => l());
  };
  img.src = src;
  return img.complete && img.naturalWidth ? img : null;
}

export function isImageReady(src: string) {
  const hit = cache.get(src);
  return !!hit && hit !== "error" && hit.complete && hit.naturalWidth > 0;
}
