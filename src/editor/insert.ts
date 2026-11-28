"use client";

import { makeEllipse, makeLine, makeRect, makeText, NO_FILTERS, TEXT_PRESETS, type Element, type ImageEl } from "./model";
import { newId, type EditorState } from "./store";

/** Clave del arrastre desde los paneles al lienzo. */
export const DND_TYPE = "application/x-craft-item";
/** Arrastre de una imagen del panel Subidas (JSON de UploadItem). */
export const DND_UPLOAD = "application/x-craft-upload";

export type ImageSource = { src: string; width: number; height: number };

/** Imagen nueva centrada en `at`, ocupando como mucho el 60 % de la página. */
export function makeImage(img: ImageSource, at: { x: number; y: number }, page: { width: number; height: number }): ImageEl {
  const k = Math.min(1, (page.width * 0.6) / img.width, (page.height * 0.6) / img.height);
  const width = Math.round(img.width * k);
  const height = Math.round(img.height * k);
  return {
    id: newId(),
    type: "image",
    src: img.src,
    x: Math.round(at.x - width / 2),
    y: Math.round(at.y - height / 2),
    width,
    height,
    naturalWidth: img.width,
    naturalHeight: img.height,
    rotation: 0,
    opacity: 1,
  };
}

/**
 * Inserta una imagen; si hay una marcada para reemplazar, cambia su archivo
 * conservando la caja (recorta al centro para llenar sin deformar).
 */
export function placeImage(s: EditorState, img: ImageSource, at?: { x: number; y: number }) {
  const target = s.replaceImageId ? s.doc.elements.find((e) => e.id === s.replaceImageId) : undefined;
  if (target?.type === "image") {
    const boxRatio = target.width / target.height;
    const imgRatio = img.width / img.height;
    const crop =
      imgRatio > boxRatio
        ? { width: img.height * boxRatio, height: img.height, x: (img.width - img.height * boxRatio) / 2, y: 0 }
        : { width: img.width, height: img.width / boxRatio, x: 0, y: (img.height - img.width / boxRatio) / 2 };
    s.updateElements([target.id], () => ({ src: img.src, naturalWidth: img.width, naturalHeight: img.height, crop, filters: NO_FILTERS }));
    s.select([target.id]);
    return;
  }
  s.addElements([makeImage(img, at ?? viewCenter(s), s.page)]);
}

export type InsertKey =
  | "heading"
  | "subheading"
  | "body"
  | "combo-sale"
  | "combo-event"
  | "combo-quote"
  | "rect"
  | "rounded"
  | "circle"
  | "ellipse"
  | "line"
  | "dashed";

/** Centro de la parte visible de la página, en coordenadas del diseño. */
export function viewCenter(s: EditorState) {
  const { view, viewport } = s;
  return { x: (viewport.width / 2 - view.x) / view.scale, y: (viewport.height / 2 - view.y) / view.scale };
}

/**
 * Crea los elementos de un ítem del panel, centrados en `at`.
 * Los tamaños se escalan al tamaño de la página para que se vean bien en
 * cualquier formato (post, historia, carta…).
 */
export function buildItem(key: InsertKey, at: { x: number; y: number }, page: { width: number; height: number }): Element[] {
  const unit = Math.min(page.width, page.height) / 1080; // 1 en un post de 1080
  const s = (n: number) => Math.round(n * unit);

  const centered = <T extends Element & { width: number; height?: number }>(el: T, h = el.height ?? 0): T => ({
    ...el,
    x: Math.round(at.x - el.width / 2),
    y: Math.round(at.y - h / 2),
  });

  const text = (preset: keyof typeof TEXT_PRESETS) => {
    const p = TEXT_PRESETS[preset];
    const fontSize = s(p.fontSize);
    const width = s(p.fontSize * p.text.length * 0.55);
    return centered(makeText(newId(), { x: 0, y: 0, text: p.text, fontSize, fontWeight: p.fontWeight, width, align: "center" }), fontSize * 1.2);
  };

  switch (key) {
    case "heading":
    case "subheading":
    case "body":
      return [text(key)];
    case "combo-sale": {
      const a = makeText(newId(), { x: 0, y: 0, text: "OFERTA", fontFamily: "Archivo Black", fontSize: s(150), fontWeight: 400, fill: "#ff6a4d", width: s(900), autoWidth: false, align: "center", lineHeight: 1 });
      const b = makeText(newId(), { x: 0, y: 0, text: "50% de descuento esta semana", fontSize: s(40), fontWeight: 500, width: s(900), autoWidth: false, align: "center" });
      return [
        { ...a, x: Math.round(at.x - a.width / 2), y: Math.round(at.y - s(110)) },
        { ...b, x: Math.round(at.x - b.width / 2), y: Math.round(at.y + s(60)) },
      ];
    }
    case "combo-event": {
      const a = makeText(newId(), { x: 0, y: 0, text: "SÁBADO 14", fontFamily: "Bebas Neue", fontSize: s(170), fontWeight: 400, width: s(860), autoWidth: false, align: "left", lineHeight: 0.95, letterSpacing: s(2) });
      const b = makeText(newId(), { x: 0, y: 0, text: "Música en vivo · 8 p.m.", fontFamily: "Inter", fontSize: s(44), fontWeight: 600, fill: "#5c8afd", width: s(860), autoWidth: false });
      return [
        { ...a, x: Math.round(at.x - a.width / 2), y: Math.round(at.y - s(110)) },
        { ...b, x: Math.round(at.x - b.width / 2), y: Math.round(at.y + s(60)) },
      ];
    }
    case "combo-quote": {
      const a = makeText(newId(), { x: 0, y: 0, text: "“Diseñar es pensar con las manos.”", fontFamily: "Playfair Display", italic: true, fontSize: s(64), fontWeight: 500, width: s(860), autoWidth: false, align: "center", lineHeight: 1.15 });
      const b = makeText(newId(), { x: 0, y: 0, text: "— ALGUIEN SABIO", fontFamily: "Inter", fontSize: s(26), fontWeight: 600, letterSpacing: s(4), width: s(860), autoWidth: false, align: "center", fill: "#5d5f5c" });
      return [
        { ...a, x: Math.round(at.x - a.width / 2), y: Math.round(at.y - s(100)) },
        { ...b, x: Math.round(at.x - b.width / 2), y: Math.round(at.y + s(80)) },
      ];
    }
    case "rect":
      return [centered(makeRect(newId(), { x: 0, y: 0, width: s(360), height: s(360) }))];
    case "rounded":
      return [centered(makeRect(newId(), { x: 0, y: 0, width: s(360), height: s(360), cornerRadius: s(48), fill: "#79fba1" }))];
    case "circle":
      return [centered(makeEllipse(newId(), { x: 0, y: 0, width: s(360), height: s(360) }))];
    case "ellipse":
      return [centered(makeEllipse(newId(), { x: 0, y: 0, width: s(480), height: s(300), fill: "#ff6a4d" }))];
    case "line":
    case "dashed": {
      const len = s(480);
      return [makeLine(newId(), { x: Math.round(at.x - len / 2), y: Math.round(at.y), points: [0, 0, len, 0], strokeWidth: Math.max(2, s(8)), dash: key === "dashed" })];
    }
  }
}

export function insertItem(s: EditorState, key: InsertKey, at?: { x: number; y: number }) {
  s.addElements(buildItem(key, at ?? viewCenter(s), s.page));
}
