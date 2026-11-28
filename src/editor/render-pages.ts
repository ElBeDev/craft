"use client";

import type { Element } from "./model";
import type { EditorStore, ExportOptions } from "./store";
import { isImageReady, loadImage } from "./uploads";

const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

function imageSources(els: Element[], out: string[] = []) {
  for (const e of els) {
    if (e.type === "image") out.push(e.src);
    if (e.type === "group") imageSources(e.children, out);
  }
  return out;
}

/**
 * Dibuja cada página (cambiando de página en el editor), espera sus imágenes y
 * la exporta. Al terminar regresa a la página original. Sirve para el PDF y el
 * modo presentación.
 */
export async function renderAllPages(store: EditorStore, opts: ExportOptions, onProgress?: (done: number, total: number) => void) {
  const s = store.getState();
  const original = s.pageIndex;
  s.select([]);
  s.setEditingText(null);
  const out: string[] = [];
  try {
    for (let i = 0; i < s.design.pages.length; i++) {
      store.getState().goToPage(i);
      // Espera a que las imágenes de la página estén listas (máx. ~5 s).
      const srcs = imageSources(store.getState().design.pages[i].elements);
      srcs.forEach(loadImage);
      for (let t = 0; t < 100 && !srcs.every(isImageReady); t++) await new Promise((r) => setTimeout(r, 50));
      await frame();
      await frame();
      const data = store.getState().exportPage?.(opts);
      if (!data) throw new Error("No se pudo dibujar la página");
      out.push(data);
      onProgress?.(i + 1, s.design.pages.length);
    }
  } finally {
    store.getState().goToPage(original);
  }
  return out;
}
