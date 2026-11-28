import type { Element, Page, TextEl } from "@/editor/model";

// Ancho medio aproximado de un carácter (en em) según la fuente: sirve para
// hacer saltos de línea en la vista previa sin medir el texto.
const NARROW = ["Bebas Neue", "Anton", "Oswald"];
const WIDE = ["Archivo Black", "Montserrat", "Poppins", "Space Mono"];

/** Mide el ancho de un texto con la fuente real (solo en el navegador). */
export type MeasureText = (text: string, el: TextEl) => number;

let ctx: CanvasRenderingContext2D | null = null;
export const canvasMeasure: MeasureText = (text, el) => {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return text.length * el.fontSize * 0.53;
  ctx.font = `${el.italic ? "italic " : ""}${el.fontWeight} ${el.fontSize}px "${el.fontFamily}"`;
  return ctx.measureText(text).width + el.letterSpacing * text.length;
};

function estimate(text: string, el: TextEl) {
  const em = (NARROW.includes(el.fontFamily) ? 0.42 : WIDE.includes(el.fontFamily) ? 0.62 : 0.53) + (el.uppercase ? 0.08 : 0);
  return text.length * (el.fontSize * em + el.letterSpacing);
}

function wrapLines(el: TextEl, measure: MeasureText = estimate): string[] {
  const text = el.uppercase ? el.text.toLocaleUpperCase("es") : el.text;
  const lines = text.split("\n");
  if (el.autoWidth) return lines;
  return lines.flatMap((line) => {
    const out: string[] = [];
    let cur = "";
    for (const word of line.split(" ")) {
      const next = cur ? `${cur} ${word}` : word;
      if (cur && measure(next, el) > el.width) {
        out.push(cur);
        cur = word;
      } else cur = next;
    }
    out.push(cur);
    return out;
  });
}

/**
 * Vista previa en SVG de un documento (sin Konva): texto, formas, líneas,
 * imágenes y grupos. Ligera y nítida a cualquier tamaño.
 */
export function DesignPreview({
  page,
  width,
  height,
  className,
  measure,
}: {
  /** Página a dibujar (fondo y elementos). */
  page: Pick<Page, "background" | "elements">;
  width: number;
  height: number;
  className?: string;
  /** En el navegador, pasa `canvasMeasure` para saltos de línea exactos. */
  measure?: MeasureText;
}) {
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} role="img" aria-hidden preserveAspectRatio="xMidYMid meet">
      <rect width={width} height={height} fill={page.background} />
      {page.elements.map((e) => (
        <Node key={e.id} el={e} measure={measure} />
      ))}
    </svg>
  );
}

function Node({ el, measure }: { el: Element; measure?: MeasureText }) {
  if (el.hidden) return null;
  const rot = el.rotation ? `rotate(${el.rotation} ${el.x} ${el.y})` : undefined;
  switch (el.type) {
    case "rect":
      return (
        <rect
          x={el.x}
          y={el.y}
          width={el.width}
          height={el.height}
          rx={el.cornerRadius}
          fill={el.fill}
          stroke={el.stroke === "transparent" ? undefined : el.stroke}
          strokeWidth={el.strokeWidth}
          opacity={el.opacity}
          transform={rot}
        />
      );
    case "ellipse":
      return (
        <ellipse
          cx={el.x + el.width / 2}
          cy={el.y + el.height / 2}
          rx={el.width / 2}
          ry={el.height / 2}
          fill={el.fill}
          stroke={el.stroke === "transparent" ? undefined : el.stroke}
          strokeWidth={el.strokeWidth}
          opacity={el.opacity}
          transform={rot}
        />
      );
    case "line": {
      const pts = [];
      for (let i = 0; i < el.points.length; i += 2) pts.push(`${el.x + el.points[i]},${el.y + el.points[i + 1]}`);
      return (
        <polyline
          points={pts.join(" ")}
          fill="none"
          stroke={el.stroke}
          strokeWidth={el.strokeWidth}
          strokeLinecap="round"
          strokeDasharray={el.dash ? `${el.strokeWidth * 2} ${el.strokeWidth * 1.5}` : undefined}
          opacity={el.opacity}
          transform={rot}
        />
      );
    }
    case "text": {
      const lines = wrapLines(el, measure);
      const anchor = el.autoWidth || el.align === "left" ? "start" : el.align === "center" ? "middle" : "end";
      const ax = el.autoWidth || el.align === "left" ? el.x : el.align === "center" ? el.x + el.width / 2 : el.x + el.width;
      const lh = el.fontSize * el.lineHeight;
      return (
        <text
          x={ax}
          y={el.y}
          fill={el.fill}
          fontFamily={`"${el.fontFamily}", sans-serif`}
          fontSize={el.fontSize}
          fontWeight={el.fontWeight}
          fontStyle={el.italic ? "italic" : undefined}
          letterSpacing={el.letterSpacing || undefined}
          textDecoration={el.underline ? "underline" : undefined}
          textAnchor={anchor}
          opacity={el.opacity}
          transform={rot}
        >
          {lines.map((line, i) => (
            // Konva dibuja desde arriba de la caja; en SVG se baja a la línea base.
            <tspan key={i} x={ax} dy={i === 0 ? lh / 2 + el.fontSize * 0.35 : lh}>
              {line || " "}
            </tspan>
          ))}
        </text>
      );
    }
    case "image":
      return (
        <image href={el.src} x={el.x} y={el.y} width={el.width} height={el.height} preserveAspectRatio="xMidYMid slice" opacity={el.opacity} transform={rot} />
      );
    case "group":
      return (
        <g transform={`translate(${el.x} ${el.y})${el.rotation ? ` rotate(${el.rotation})` : ""}`} opacity={el.opacity}>
          {el.children.map((c) => (
            <Node key={c.id} el={c} measure={measure} />
          ))}
        </g>
      );
  }
}
