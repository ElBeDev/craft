// Prueba del conversor Figma → Craft (meta 14) con un frame de ejemplo.
// Uso: npx tsx scripts/test-figma-convert.mts
import assert from "node:assert/strict";
import { parseDesignData, type Element } from "../src/editor/model";
import { convertFrame, coverCrop, type FigmaNode } from "../src/lib/figma-convert";

const rot = (deg: number, tx: number, ty: number) => {
  const r = (deg * Math.PI) / 180;
  // Figma: [[cos, sin, tx], [-sin, cos, ty]] para un giro antihorario de `deg` (ángulo positivo en Figma).
  // Para la prueba usamos la matriz estándar [[a, c, tx], [b, d, ty]].
  return [[Math.cos(r), -Math.sin(r), tx], [Math.sin(r), Math.cos(r), ty]];
};
/** Lee un campo cualquiera de un elemento (la prueba revisa tipos distintos). */
const f = (e: Element, k: string) => (e as unknown as Record<string, unknown>)[k];
const kids = (e: Element) => (e.type === "group" ? e.children : []);
const solid = (r: number, g: number, b: number) => [{ type: "SOLID", color: { r, g, b, a: 1 } }];

const frame: FigmaNode = {
  id: "1:1", name: "Post vertical de prueba", type: "FRAME",
  absoluteBoundingBox: { x: 1000, y: 500, width: 540, height: 675 },
  fills: solid(1, 0.42, 0.3),
  children: [
    { id: "1:2", name: "Banda", type: "RECTANGLE", absoluteBoundingBox: { x: 1000, y: 500, width: 540, height: 100 }, size: { x: 540, y: 100 }, relativeTransform: rot(0, 0, 0), fills: solid(0.13, 0.14, 0.14), cornerRadius: 8 },
    { id: "1:3", name: "Título", type: "TEXT", absoluteBoundingBox: { x: 1040, y: 640, width: 300, height: 60 }, size: { x: 300, y: 60 }, relativeTransform: rot(0, 40, 140), fills: solid(1, 1, 1), characters: "OFERTA",
      style: { fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 48, textAlignHorizontal: "CENTER", lineHeightPx: 48, lineHeightUnit: "PIXELS", letterSpacing: 2, textCase: "UPPER", textAutoResize: "HEIGHT" } },
    { id: "1:4", name: "Grupo", type: "GROUP", absoluteBoundingBox: { x: 1100, y: 800, width: 200, height: 100 }, relativeTransform: rot(0, 100, 300),
      children: [
        { id: "1:5", name: "Círculo", type: "ELLIPSE", absoluteBoundingBox: { x: 1100, y: 800, width: 100, height: 100 }, size: { x: 100, y: 100 }, relativeTransform: rot(0, 100, 300), fills: solid(0.36, 0.54, 0.99) },
        { id: "1:6", name: "Foto", type: "RECTANGLE", absoluteBoundingBox: { x: 1200, y: 800, width: 100, height: 100 }, size: { x: 100, y: 100 }, relativeTransform: rot(0, 200, 300), fills: [{ type: "IMAGE", imageRef: "abc", scaleMode: "FILL" }] },
      ] },
    // Cuadrado de 100 girado 90°: su caja absoluta es la misma; el origen queda en la esquina superior derecha.
    { id: "1:7", name: "Girado", type: "RECTANGLE", absoluteBoundingBox: { x: 1300, y: 1000, width: 100, height: 100 }, size: { x: 100, y: 100 }, relativeTransform: rot(90, 400, 500), fills: solid(0.47, 0.98, 0.63) },
    { id: "1:8", name: "Estrella", type: "STAR", absoluteBoundingBox: { x: 1400, y: 600, width: 80, height: 80 }, fills: solid(1, 0.85, 0.3) },
    { id: "1:9", name: "Oculto", type: "RECTANGLE", visible: false, absoluteBoundingBox: { x: 1000, y: 500, width: 10, height: 10 }, fills: solid(0, 0, 0) },
  ],
};

const out = convertFrame(frame);
assert.equal(out.kind, "post-vertical");
assert.equal(out.scale, 2);
assert.equal(out.page.background, "#ff6b4d");
const [banda, titulo, grupo, girado, estrella] = out.page.elements;
assert.equal(out.page.elements.length, 5, "el nodo oculto se omite");
assert.deepEqual([banda.type, banda.x, banda.y, f(banda, "width"), f(banda, "cornerRadius")], ["rect", 0, 0, 1080, 16]);
assert.equal(titulo.type, "text");
assert.deepEqual([titulo.x, titulo.y, f(titulo, "fontSize"), f(titulo, "align"), f(titulo, "uppercase"), f(titulo, "letterSpacing")], [80, 280, 96, "center", true, 4]);
assert.equal(grupo.type, "group");
assert.equal(kids(grupo).length, 2);
assert.deepEqual([kids(grupo)[0].x, kids(grupo)[0].y], [200, 600]);
assert.equal(kids(grupo)[1].type, "image");
assert.equal(girado.rotation, 90);
assert.deepEqual([girado.x, girado.y], [800, 1000], "origen de un cuadrado girado 90° = esquina superior derecha de su caja");
assert.equal(estrella.type, "image", "la estrella se rasteriza");
assert.deepEqual(out.pending.map((p) => p.kind), ["fill", "render"]);
assert.deepEqual(coverCrop(2000, 1000, 100, 100), { x: 500, y: 0, width: 1000, height: 1000 });
assert.ok(parseDesignData({ version: 2, pages: [{ id: "p1", ...out.page }] }), "el resultado es válido para el modelo");
console.log("✓ conversor Figma → Craft:", out.page.elements.length, "elementos,", out.pending.length, "imágenes pendientes");
