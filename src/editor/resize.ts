import type { DesignData, Element, Page } from "./model";

/**
 * Reacomoda un diseño a otro tamaño de página (meta 10), sin IA.
 * - Los elementos que se enciman forman un grupo visual que se mueve como
 *   unidad (conserva su composición). Todo se escala de forma uniforme por
 *   s = min(rx, ry) para no deformarse. Lo que está cerca de un borde
 *   conserva su margen; lo demás, su centro proporcional.
 * - Fondos a sangre (≥ 90 % de la página) se estiran para seguir cubriéndola;
 *   las imágenes a sangre se escalan hasta cubrir (sin deformar).
 * - Bandas horizontales o verticales (≥ 90 % del ancho o alto) se estiran en
 *   ese eje.
 * - Al final, lo que quepa se mete dentro de la página.
 */

type Box = { x: number; y: number; w: number; h: number };
type Size = { width: number; height: number };

const round = (n: number) => Math.round(n * 100) / 100;
const FULL = 0.9;

/** Caja aproximada de un elemento (sin rotación), en coordenadas de su contenedor. */
export function approxBox(e: Element): Box {
  switch (e.type) {
    case "rect":
    case "ellipse":
    case "image":
      return { x: e.x, y: e.y, w: e.width, h: e.height };
    case "line": {
      const xs = e.points.filter((_, i) => i % 2 === 0);
      const ys = e.points.filter((_, i) => i % 2 === 1);
      const pad = e.strokeWidth / 2;
      return { x: e.x + Math.min(...xs) - pad, y: e.y + Math.min(...ys) - pad, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * 2 };
    }
    case "text": {
      const lines = e.text.split("\n");
      const charW = e.fontSize * 0.55 + e.letterSpacing;
      const longest = Math.max(1, ...lines.map((l) => l.length)) * charW;
      const w = e.autoWidth ? longest : e.width;
      const rows = e.autoWidth ? lines.length : lines.reduce((n, l) => n + Math.max(1, Math.ceil((l.length * charW) / Math.max(1, e.width))), 0);
      return { x: e.x, y: e.y, w, h: rows * e.fontSize * e.lineHeight };
    }
    case "group": {
      if (!e.children.length) return { x: e.x, y: e.y, w: 0, h: 0 };
      const boxes = e.children.map(approxBox);
      const x0 = Math.min(...boxes.map((b) => b.x));
      const y0 = Math.min(...boxes.map((b) => b.y));
      const x1 = Math.max(...boxes.map((b) => b.x + b.w));
      const y1 = Math.max(...boxes.map((b) => b.y + b.h));
      return { x: e.x + x0, y: e.y + y0, w: x1 - x0, h: y1 - y0 };
    }
  }
}

/** Escala medidas internas de un elemento (no su posición). */
function scaleInner(e: Element, sx: number, sy: number): Element {
  const s = Math.min(sx, sy);
  switch (e.type) {
    case "rect":
      return { ...e, width: round(e.width * sx), height: round(e.height * sy), cornerRadius: round(e.cornerRadius * s), strokeWidth: round(e.strokeWidth * s) };
    case "ellipse":
      return { ...e, width: round(e.width * sx), height: round(e.height * sy), strokeWidth: round(e.strokeWidth * s) };
    case "image":
      return { ...e, width: round(e.width * sx), height: round(e.height * sy) };
    case "line":
      return { ...e, points: e.points.map((v, i) => round(v * (i % 2 === 0 ? sx : sy))), strokeWidth: round(Math.max(1, e.strokeWidth * s)) };
    case "text":
      return { ...e, width: round(e.width * s), fontSize: round(e.fontSize * s), letterSpacing: round(e.letterSpacing * s) };
    case "group":
      return { ...e, children: e.children.map((c) => ({ ...scaleInner(c, s, s), x: round(c.x * s), y: round(c.y * s) }) as Element) };
  }
}

/** Posición nueva de un bloque en un eje: borde cercano conserva su margen; si no, centro proporcional. */
function place(start: number, size: number, newSize: number, fromLen: number, toLen: number, ratio: number, s: number, full: boolean) {
  if (full) return (toLen - newSize) / 2;
  // Un bloque grande (≥ 50 % del eje) no se pega a un borde: conserva su centro proporcional.
  if (size >= fromLen * 0.5) return (start + size / 2) * ratio - newSize / 2;
  const near = fromLen * 0.15;
  const before = start;
  const after = fromLen - (start + size);
  if (before <= near && before <= after) return before * s;
  if (after <= near) return toLen - after * s - newSize;
  return (start + size / 2) * ratio - newSize / 2;
}

const clampAxis = (pos: number, size: number, len: number) => (size <= len ? Math.min(Math.max(0, pos), len - size) : pos);
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Fondo a sangre o banda: se estira en su eje y se centra en el otro. */
function resizeSpecial(e: Element, b: Box, from: Size, to: Size): Element {
  const rx = to.width / from.width;
  const ry = to.height / from.height;
  const s = Math.min(rx, ry);
  const fullW = b.w >= from.width * FULL;
  const fullH = b.h >= from.height * FULL;
  let sx = s;
  let sy = s;
  if (fullW && fullH) {
    if (e.type === "image") sx = sy = Math.max(rx, ry); // cubrir sin deformar
    else [sx, sy] = [rx, ry];
  } else if (fullW) sx = rx;
  else if (fullH) sy = ry;
  const scaled = scaleInner(e, sx, sy);
  const nb = approxBox({ ...scaled, x: 0, y: 0 } as Element);
  const x = clampAxis(place(b.x, b.w, nb.w, from.width, to.width, rx, s, fullW), nb.w, to.width);
  const y = clampAxis(place(b.y, b.h, nb.h, from.height, to.height, ry, s, fullH), nb.h, to.height);
  return { ...scaled, x: round(x - nb.x), y: round(y - nb.y) } as Element;
}

export function resizePage(page: Page, from: Size, to: Size): Page {
  const rx = to.width / from.width;
  const ry = to.height / from.height;
  const s = Math.min(rx, ry);
  const boxes = page.elements.map(approxBox);

  // Fondos a sangre y bandas (solo formas, líneas e imágenes a sangre) se tratan aparte.
  const special = page.elements.map((e, i) => {
    const b = boxes[i];
    const fullW = b.w >= from.width * FULL;
    const fullH = b.h >= from.height * FULL;
    const shape = e.type === "rect" || e.type === "ellipse" || e.type === "line";
    return (fullW && fullH && (shape || e.type === "image")) || (shape && (fullW || fullH));
  });

  // Agrupa los demás elementos que se tocan (unión de cajas que se enciman):
  // cada grupo visual se mueve como unidad y conserva su composición.
  const parent = page.elements.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++)
      if (!special[i] && !special[j] && overlaps(boxes[i], boxes[j])) parent[find(i)] = find(j);

  const clusters = new Map<number, number[]>();
  page.elements.forEach((_, i) => {
    if (special[i]) return;
    const root = find(i);
    clusters.set(root, [...(clusters.get(root) ?? []), i]);
  });

  const out: Element[] = page.elements.map((e, i) => (special[i] ? resizeSpecial(e, boxes[i], from, to) : e));
  for (const members of clusters.values()) {
    const x0 = Math.min(...members.map((i) => boxes[i].x));
    const y0 = Math.min(...members.map((i) => boxes[i].y));
    const w = Math.max(...members.map((i) => boxes[i].x + boxes[i].w)) - x0;
    const h = Math.max(...members.map((i) => boxes[i].y + boxes[i].h)) - y0;
    const nx = clampAxis(place(x0, w, w * s, from.width, to.width, rx, s, false), w * s, to.width);
    const ny = clampAxis(place(y0, h, h * s, from.height, to.height, ry, s, false), h * s, to.height);
    for (const i of members) {
      const e = page.elements[i];
      const scaled = scaleInner(e, s, s);
      // El origen del elemento respecto a la esquina del grupo, escalado.
      out[i] = { ...scaled, x: round(nx + (e.x - x0) * s), y: round(ny + (e.y - y0) * s) } as Element;
    }
  }
  return { ...page, elements: out };
}

export function resizeDesign(data: DesignData, from: Size, to: Size): DesignData {
  return { ...data, pages: data.pages.map((p) => resizePage(p, from, to)) };
}
