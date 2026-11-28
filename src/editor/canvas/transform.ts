import type Konva from "konva";
import type { Element } from "../model";

const r = (n: number) => Math.round(n * 100) / 100;

/** Escala un elemento (y sus hijos) aplicando el factor a medidas y posiciones. */
function scaleElement(e: Element, sx: number, sy: number): Element {
  switch (e.type) {
    case "rect":
    case "ellipse":
    case "image":
      return { ...e, width: Math.max(1, r(e.width * sx)), height: Math.max(1, r(e.height * sy)) };
    case "line":
      return { ...e, points: e.points.map((v, i) => r(i % 2 === 0 ? v * sx : v * sy)) };
    case "text":
      return { ...e, width: Math.max(8, r(e.width * sx)), fontSize: Math.max(1, r(e.fontSize * sy)) };
    case "group":
      return { ...e, children: e.children.map((c) => scaleElement({ ...c, x: r(c.x * sx), y: r(c.y * sy) }, sx, sy)) };
  }
}

/**
 * Convierte el estado final de un nodo transformado en un parche del modelo y
 * deja el nodo con escala 1 (las medidas viven en el modelo, no en la escala).
 * Para texto: asas laterales = ancho; esquinas = escalan la fuente.
 */
export function patchFromNode(el: Element, node: Konva.Node, anchor: string | null): Element {
  const sx = node.scaleX();
  const sy = node.scaleY();
  node.scaleX(1);
  node.scaleY(1);
  const base = { x: r(node.x()), y: r(node.y()), rotation: r(node.rotation()) };

  if (el.type === "text") {
    const side = anchor === "middle-left" || anchor === "middle-right";
    if (side) {
      // El ancho ya se aplicó en vivo durante la transformación.
      return { ...el, ...base, width: Math.max(8, r((node as Konva.Text).width())), autoWidth: false };
    }
    if (sx === 1 && sy === 1) return { ...el, ...base };
    return { ...scaleElement(el, sx, sy), ...base, autoWidth: el.autoWidth } as Element;
  }
  return { ...scaleElement(el, sx, sy), ...base } as Element;
}
