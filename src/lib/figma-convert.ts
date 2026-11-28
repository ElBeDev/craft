/**
 * Meta 14: conversor de un frame de Figma (API REST, `geometry=paths`) al
 * formato de Craft. Es puro: no descarga nada. Las imágenes quedan como
 * pendientes (`pending`) con un src provisional; el script de importación
 * las descarga, las sube y completa src, medidas naturales y recorte.
 *
 * - Rectángulos, elipses, líneas, textos y grupos → elementos editables.
 * - Rellenos con foto → imagen con recorte "cubrir".
 * - Lo que Craft no dibuja (vectores, degradados, sombras, máscaras,
 *   booleanas, mezclas) → se rasteriza con la API de Figma.
 */
import type { Align, Element, GroupEl, ImageEl, Page } from "@/editor/model";
import { makeEllipse, makeLine, makeRect, makeText } from "@/editor/model";
import { FORMATS } from "./formats";

// ---------- tipos mínimos de la API de Figma ----------

type Color = { r: number; g: number; b: number; a: number };
export type FigmaPaint = {
  type: string;
  visible?: boolean;
  opacity?: number;
  color?: Color;
  imageRef?: string;
  scaleMode?: string;
  gradientStops?: { color: Color; position: number }[];
  blendMode?: string;
};
type Box = { x: number; y: number; width: number; height: number };
export type FigmaNode = {
  id: string;
  name: string;
  type: string;
  visible?: boolean;
  children?: FigmaNode[];
  absoluteBoundingBox?: Box | null;
  absoluteRenderBounds?: Box | null;
  relativeTransform?: number[][];
  size?: { x: number; y: number };
  fills?: FigmaPaint[];
  strokes?: FigmaPaint[];
  strokeWeight?: number;
  cornerRadius?: number;
  rectangleCornerRadii?: number[];
  opacity?: number;
  effects?: { type: string; visible?: boolean }[];
  isMask?: boolean;
  clipsContent?: boolean;
  blendMode?: string;
  arcData?: { startingAngle: number; endingAngle: number; innerRadius: number };
  characters?: string;
  characterStyleOverrides?: number[];
  style?: {
    fontFamily?: string;
    fontWeight?: number;
    fontSize?: number;
    italic?: boolean;
    textAlignHorizontal?: string;
    letterSpacing?: number;
    lineHeightPx?: number;
    lineHeightUnit?: string;
    textCase?: string;
    textDecoration?: string;
    textAutoResize?: string;
  };
};

export type PendingImage =
  /** Relleno de imagen de Figma: se descarga por su imageRef. */
  | { kind: "fill"; elementId: string; imageRef: string }
  /** Nodo rasterizado con `/v1/images`. */
  | { kind: "render"; elementId: string; nodeId: string };

export type ConvertedFrame = {
  title: string;
  kind: string;
  width: number;
  height: number;
  /** Escala aplicada (p. ej. 2 si el frame medía 540 y el formato 1080). */
  scale: number;
  page: Pick<Page, "background" | "elements">;
  pending: PendingImage[];
  /** Fuentes usadas (para revisar que existan en Google Fonts). */
  fonts: string[];
};

// ---------- utilidades ----------

const FRAMES = new Set(["FRAME", "COMPONENT", "INSTANCE", "COMPONENT_SET", "SECTION"]);
const RASTER_TYPES = new Set(["VECTOR", "STAR", "POLYGON", "REGULAR_POLYGON", "BOOLEAN_OPERATION"]);

const hex2 = (n: number) => Math.round(Math.max(0, Math.min(1, n)) * 255).toString(16).padStart(2, "0");
export function toHex(c: Color, opacity = 1) {
  const a = (c.a ?? 1) * opacity;
  return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${a < 0.999 ? hex2(a) : ""}`;
}

const visiblePaints = (p?: FigmaPaint[]) => (p ?? []).filter((x) => x.visible !== false && (x.opacity ?? 1) > 0);
const hasEffects = (n: FigmaNode) => (n.effects ?? []).some((e) => e.visible !== false);
const oddBlend = (n: FigmaNode) => !!n.blendMode && n.blendMode !== "NORMAL" && n.blendMode !== "PASS_THROUGH";
const round = (n: number) => Math.round(n * 100) / 100;

type Matrix = [number, number, number, number, number, number]; // a b c d tx ty
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
const fromRel = (t?: number[][]): Matrix => (t ? [t[0][0], t[1][0], t[0][1], t[1][1], t[0][2], t[1][2]] : IDENTITY);
const mul = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];

/** Formato de Craft que corresponde a las medidas (misma proporción), o personalizado. */
export function detectKind(w: number, h: number) {
  for (const [kind, f] of Object.entries(FORMATS)) {
    if (Math.abs(w / h - f.width / f.height) < 0.01) return { kind, width: f.width, height: f.height, scale: f.width / w };
  }
  return { kind: "custom", width: Math.round(w), height: Math.round(h), scale: 1 };
}

// ---------- conversión ----------

export function convertFrame(root: FigmaNode, opts: { mapFont?: (family: string) => string } = {}): ConvertedFrame {
  const box = root.absoluteBoundingBox!;
  const fmt = detectKind(box.width, box.height);
  const S = fmt.scale;
  const pending: PendingImage[] = [];
  const fonts = new Set<string>();
  let seq = 0;
  const newId = (p: string) => `${p}${++seq}`;
  const mapFont = opts.mapFont ?? ((f: string) => f);

  /** Caja del nodo en coordenadas del frame raíz (ya escaladas). */
  const rel = (b: Box) => ({ x: round((b.x - box.x) * S), y: round((b.y - box.y) * S), width: round(b.width * S), height: round(b.height * S) });

  const imageEl = (b: Box, opacity: number): ImageEl => {
    const r = rel(b);
    // src provisional (válido para el modelo); el script lo reemplaza.
    return { id: newId("i"), type: "image", src: "/api/files/library/pending/pending.png", x: r.x, y: r.y, width: r.width, height: r.height, naturalWidth: 1, naturalHeight: 1, rotation: 0, opacity };
  };
  const render = (n: FigmaNode): Element => {
    const el = imageEl(n.absoluteRenderBounds ?? n.absoluteBoundingBox!, 1);
    el.name = n.name.slice(0, 120);
    pending.push({ kind: "render", elementId: el.id, nodeId: n.id });
    return el;
  };

  /**
   * Origen (x, y) y giro de un nodo en coordenadas del frame raíz. El giro sale
   * de la matriz; la posición, del centro de su caja absoluta (siempre fiable):
   * origen = centro − R(θ)·(ancho/2, alto/2), con medidas ya escaladas.
   */
  const placement = (n: FigmaNode, m: Matrix, w: number, h: number) => {
    const theta = Math.atan2(m[1], m[0]);
    const r = rel(n.absoluteBoundingBox!);
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    return { x: round(cx - (cos * w) / 2 + (sin * h) / 2), y: round(cy - (sin * w) / 2 - (cos * h) / 2), rotation: round((theta * 180) / Math.PI) };
  };

  /** ¿Algo dentro de este frame se sale de él (y lo recorta)? */
  const overflows = (n: FigmaNode) => {
    const b = n.absoluteBoundingBox;
    if (!b || !n.clipsContent) return false;
    const walk = (c: FigmaNode): boolean => {
      const cb = c.absoluteBoundingBox;
      if (c.visible !== false && cb && (cb.x < b.x - 0.5 || cb.y < b.y - 0.5 || cb.x + cb.width > b.x + b.width + 0.5 || cb.y + cb.height > b.y + b.height + 0.5)) return true;
      return (c.children ?? []).some(walk);
    };
    return (n.children ?? []).some(walk);
  };

  const needsRaster = (n: FigmaNode) =>
    RASTER_TYPES.has(n.type) ||
    hasEffects(n) ||
    oddBlend(n) ||
    (n.children ?? []).some((c) => c.isMask) ||
    (n.type === "ELLIPSE" && !!n.arcData && (n.arcData.innerRadius > 0 || Math.abs(n.arcData.endingAngle - n.arcData.startingAngle - Math.PI * 2) > 0.01));

  /**
   * Convierte un nodo. `frameM` es la matriz absoluta del frame que contiene
   * al nodo (los grupos no son contenedores de coordenadas en Figma).
   */
  const convert = (n: FigmaNode, frameM: Matrix): Element[] => {
    if (n.visible === false || !n.absoluteBoundingBox) return [];
    const m = mul(frameM, fromRel(n.relativeTransform));
    const opacity = n.opacity ?? 1;
    const fills = visiblePaints(n.fills);
    const strokes = visiblePaints(n.strokes);
    const w = (n.size?.x ?? n.absoluteBoundingBox.width) * S;
    const h = (n.size?.y ?? n.absoluteBoundingBox.height) * S;
    const solid = fills.length === 1 && fills[0].type === "SOLID" ? toHex(fills[0].color!, fills[0].opacity ?? 1) : fills.length === 0 ? "transparent" : null;
    const stroke = strokes.length === 1 && strokes[0].type === "SOLID" ? toHex(strokes[0].color!, strokes[0].opacity ?? 1) : strokes.length === 0 ? "transparent" : null;
    const strokeWidth = strokes.length ? round((n.strokeWeight ?? 1) * S) : 0;

    if (needsRaster(n)) return [render(n)];

    if (n.type === "GROUP") {
      const children = (n.children ?? []).flatMap((c) => convert(c, frameM));
      if (children.length <= 1) return children.map((c) => ({ ...c, opacity: c.opacity * opacity }));
      const g: GroupEl = { id: newId("g"), type: "group", name: n.name.slice(0, 120), x: 0, y: 0, rotation: 0, opacity, children };
      return [g];
    }

    if (FRAMES.has(n.type)) {
      if (overflows(n)) return [render(n)];
      const out: Element[] = [];
      // Fondo del frame anidado.
      if (fills.length) {
        const bg = convertBox(n, m, w, h, fills, solid, stroke, strokeWidth, 1);
        out.push(...bg);
      }
      out.push(...(n.children ?? []).flatMap((c) => convert(c, m)));
      if (out.length <= 1) return out.map((c) => ({ ...c, opacity: c.opacity * opacity }));
      return [{ id: newId("g"), type: "group", name: n.name.slice(0, 120), x: 0, y: 0, rotation: 0, opacity, children: out }];
    }

    if (n.type === "RECTANGLE") return convertBox(n, m, w, h, fills, solid, stroke, strokeWidth, opacity);

    if (n.type === "ELLIPSE") {
      if (solid === null || stroke === null) return [render(n)];
      const p = placement(n, m, w, h);
      return [makeEllipse(newId("e"), { ...p, width: round(w), height: round(h), fill: solid, stroke, strokeWidth, opacity, name: n.name.slice(0, 120) })];
    }

    if (n.type === "LINE") {
      if (stroke === null || stroke === "transparent") return stroke === null ? [render(n)] : [];
      const p = placement(n, m, w, h);
      const len = w;
      const rad = (p.rotation * Math.PI) / 180;
      return [makeLine(newId("l"), { x: p.x, y: p.y, points: [0, 0, round(len * Math.cos(rad)), round(len * Math.sin(rad))], stroke, strokeWidth: Math.max(1, strokeWidth), opacity, name: n.name.slice(0, 120) })];
    }

    if (n.type === "TEXT") {
      const st = n.style ?? {};
      if (solid === null || solid === "transparent") return [render(n)];
      const family = mapFont(st.fontFamily ?? "Inter");
      fonts.add(family);
      const fontSize = round((st.fontSize ?? 16) * S);
      const align: Align = st.textAlignHorizontal === "CENTER" ? "center" : st.textAlignHorizontal === "RIGHT" ? "right" : "left";
      const p = placement(n, m, w, h);
      return [
        makeText(newId("t"), {
          ...p,
          name: n.name.slice(0, 120),
          text: (n.characters ?? "").slice(0, 5000),
          width: round(w),
          autoWidth: st.textAutoResize === "WIDTH_AND_HEIGHT",
          fontFamily: family,
          fontSize,
          fontWeight: st.fontWeight ?? 400,
          italic: !!st.italic,
          underline: st.textDecoration === "UNDERLINE",
          fill: solid,
          align,
          lineHeight: st.lineHeightPx && st.fontSize && st.lineHeightUnit !== "INTRINSIC_%" ? round(st.lineHeightPx / st.fontSize) : 1.2,
          letterSpacing: round((st.letterSpacing ?? 0) * S),
          uppercase: st.textCase === "UPPER",
          opacity,
        }),
      ];
    }

    // Cualquier otro tipo con contenido visible se rasteriza; los vacíos se omiten.
    return n.absoluteBoundingBox.width > 0 && n.absoluteBoundingBox.height > 0 ? [render(n)] : [];
  };

  /** Rectángulo (o fondo de frame): color sólido, foto o rasterizado. */
  function convertBox(n: FigmaNode, m: Matrix, w: number, h: number, fills: FigmaPaint[], solid: string | null, stroke: string | null, strokeWidth: number, opacity: number): Element[] {
    const p = placement(n, m, w, h);
    const radii = n.rectangleCornerRadii;
    const cornerRadius = round((radii ? Math.max(...radii) : (n.cornerRadius ?? 0)) * S);
    // Foto sin bordes ni esquinas redondeadas y sin girar: imagen editable de Craft.
    if (fills.length === 1 && fills[0].type === "IMAGE" && fills[0].imageRef && cornerRadius === 0 && stroke === "transparent" && Math.abs(p.rotation) < 0.01) {
      const el = imageEl(n.absoluteBoundingBox!, opacity * (fills[0].opacity ?? 1));
      el.name = n.name.slice(0, 120);
      pending.push({ kind: "fill", elementId: el.id, imageRef: fills[0].imageRef });
      return [el];
    }
    if (solid === null || stroke === null) return [render(n)];
    if (solid === "transparent" && stroke === "transparent") return [];
    return [makeRect(newId("r"), { ...p, width: round(w), height: round(h), fill: solid, stroke, strokeWidth, cornerRadius, opacity, name: n.name.slice(0, 120) })];
  }

  // Fondo de la página: color sólido; foto → imagen a sangre; degradado → primer color.
  const rootFills = visiblePaints(root.fills);
  let background = "#ffffff";
  const elements: Element[] = [];
  const first = rootFills[0];
  if (first?.type === "SOLID") background = toHex(first.color!, first.opacity ?? 1);
  else if (first?.gradientStops?.length) background = toHex(first.gradientStops[0].color);
  else if (first?.type === "IMAGE" && first.imageRef) {
    const el = imageEl(root.absoluteBoundingBox!, first.opacity ?? 1);
    el.name = "Fondo";
    pending.push({ kind: "fill", elementId: el.id, imageRef: first.imageRef });
    elements.push(el);
  }
  // El frame raíz es el sistema de coordenadas: su matriz relativa a sí mismo es la identidad.
  for (const c of root.children ?? []) elements.push(...convert(c, IDENTITY));

  return {
    title: root.name.slice(0, 120),
    kind: fmt.kind,
    width: fmt.width,
    height: fmt.height,
    scale: S,
    page: { background, elements },
    pending,
    fonts: [...fonts],
  };
}

/** Recorte tipo "cubrir": la parte central de la imagen con la proporción de la caja. */
export function coverCrop(naturalW: number, naturalH: number, boxW: number, boxH: number) {
  const scale = Math.max(boxW / naturalW, boxH / naturalH);
  const w = boxW / scale;
  const h = boxH / scale;
  return { x: round((naturalW - w) / 2), y: round((naturalH - h) / 2), width: round(w), height: round(h) };
}
