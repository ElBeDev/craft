/**
 * Modelo del documento del editor (designs.data, version 1).
 * Es isomórfico: lo usan el cliente (editor) y el servidor (validación al guardar).
 */

export type Align = "left" | "center" | "right";

type Base = {
  id: string;
  name?: string;
  x: number;
  y: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  hidden?: boolean;
};

export type TextEl = Base & {
  type: "text";
  text: string;
  /** Ancho de la caja; con autoWidth se recalcula al editar. */
  width: number;
  autoWidth: boolean;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  fill: string;
  align: Align;
  lineHeight: number;
  letterSpacing: number;
  uppercase: boolean;
};

export type RectEl = Base & {
  type: "rect";
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  cornerRadius: number;
};

export type EllipseEl = Base & {
  type: "ellipse";
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
};

export type LineEl = Base & {
  type: "line";
  /** Puntos relativos a (x, y): [x1, y1, x2, y2, ...] */
  points: number[];
  stroke: string;
  strokeWidth: number;
  dash: boolean;
};

export type ImageFilters = {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  blur: number; // 0..40
  grayscale: boolean;
};

export type ImageEl = Base & {
  type: "image";
  /** Ruta propia: /api/files/uploads/<userId>/<archivo> */
  src: string;
  width: number;
  height: number;
  naturalWidth: number;
  naturalHeight: number;
  /** Recorte en px de la imagen original. */
  crop?: { x: number; y: number; width: number; height: number };
  filters?: ImageFilters;
};

export const NO_FILTERS: ImageFilters = { brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: false };

export type GroupEl = Base & {
  type: "group";
  children: Element[];
};

export type Element = TextEl | RectEl | EllipseEl | LineEl | ImageEl | GroupEl;
export type ElementType = Element["type"];

/** Una página del diseño (meta 9). */
export type Page = {
  id: string;
  name?: string;
  background: string;
  elements: Element[];
};

/** Formato guardado (v2). Los diseños v1 se migran al leerlos. */
export type DesignData = {
  version: 2;
  pages: Page[];
};

/** Formato anterior (una sola página), solo para migrar. */
export type DesignDataV1 = { version: 1; background: string; elements: Element[] };

export const MAX_PAGES = 50;
export const EMPTY_DESIGN: DesignData = { version: 2, pages: [{ id: "p1", background: "#ffffff", elements: [] }] };

/** Tamaño máximo del JSON guardado (bytes). */
export const MAX_DESIGN_BYTES = 2_000_000;
const MAX_ELEMENTS = 2000;

// ---------- validación ----------

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown, max = 5000): v is string => typeof v === "string" && v.length <= max;
const isColor = (v: unknown): v is string => typeof v === "string" && /^(#[0-9a-f]{3,8}|transparent)$/i.test(v);
const isBool = (v: unknown): v is boolean => typeof v === "boolean";
/** Solo imágenes servidas por nuestra ruta de archivos: subidas del usuario o la biblioteca común (meta 14). */
export const IMAGE_SRC = /^\/api\/files\/(uploads\/[A-Za-z0-9_-]{1,64}|library\/[A-Za-z0-9_-]{1,64})\/[A-Za-z0-9._-]{1,200}$/;

function checkBase(e: Record<string, unknown>) {
  return (
    isStr(e.id, 64) &&
    (e.name === undefined || isStr(e.name, 120)) &&
    isNum(e.x) &&
    isNum(e.y) &&
    isNum(e.rotation) &&
    isNum(e.opacity) &&
    (e.locked === undefined || isBool(e.locked)) &&
    (e.hidden === undefined || isBool(e.hidden))
  );
}

function checkElement(e: unknown, depth: number, count: { n: number }): e is Element {
  if (!e || typeof e !== "object" || depth > 8 || ++count.n > MAX_ELEMENTS) return false;
  const o = e as Record<string, unknown>;
  if (!checkBase(o)) return false;
  switch (o.type) {
    case "text":
      return (
        isStr(o.text, 20000) && isNum(o.width) && isBool(o.autoWidth) && isStr(o.fontFamily, 100) && isNum(o.fontSize) &&
        isNum(o.fontWeight) && isBool(o.italic) && isBool(o.underline) && isColor(o.fill) &&
        (o.align === "left" || o.align === "center" || o.align === "right") && isNum(o.lineHeight) &&
        isNum(o.letterSpacing) && isBool(o.uppercase)
      );
    case "rect":
      return isNum(o.width) && isNum(o.height) && isColor(o.fill) && isColor(o.stroke) && isNum(o.strokeWidth) && isNum(o.cornerRadius);
    case "ellipse":
      return isNum(o.width) && isNum(o.height) && isColor(o.fill) && isColor(o.stroke) && isNum(o.strokeWidth);
    case "line":
      return Array.isArray(o.points) && o.points.length >= 4 && o.points.length <= 1000 && o.points.every(isNum) && isColor(o.stroke) && isNum(o.strokeWidth) && isBool(o.dash);
    case "image": {
      const c = o.crop as Record<string, unknown> | undefined;
      const f = o.filters as Record<string, unknown> | undefined;
      return (
        typeof o.src === "string" && IMAGE_SRC.test(o.src) && isNum(o.width) && isNum(o.height) && isNum(o.naturalWidth) && isNum(o.naturalHeight) &&
        (c === undefined || (isNum(c.x) && isNum(c.y) && isNum(c.width) && isNum(c.height))) &&
        (f === undefined || (isNum(f.brightness) && isNum(f.contrast) && isNum(f.saturation) && isNum(f.blur) && isBool(f.grayscale)))
      );
    }
    case "group":
      return Array.isArray(o.children) && o.children.every((c) => checkElement(c, depth + 1, count));
    default:
      return false;
  }
}

function checkPage(p: unknown, count: { n: number }): p is Page {
  if (!p || typeof p !== "object") return false;
  const o = p as Record<string, unknown>;
  return (
    isStr(o.id, 64) &&
    (o.name === undefined || isStr(o.name, 120)) &&
    isColor(o.background) &&
    Array.isArray(o.elements) &&
    o.elements.every((e) => checkElement(e, 0, count))
  );
}

/**
 * Valida un documento y lo devuelve en formato v2. Acepta v1 (una página) y lo
 * migra. Devuelve null si no es válido.
 */
export function parseDesignData(raw: unknown): DesignData | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const count = { n: 0 };
  if (o.version === 1) {
    if (!isColor(o.background) || !Array.isArray(o.elements) || !o.elements.every((e) => checkElement(e, 0, count))) return null;
    return { version: 2, pages: [{ id: "p1", background: o.background, elements: o.elements as Element[] }] };
  }
  if (o.version !== 2 || !Array.isArray(o.pages) || o.pages.length < 1 || o.pages.length > MAX_PAGES) return null;
  if (!o.pages.every((p) => checkPage(p, count))) return null;
  // Ids de página únicos.
  if (new Set((o.pages as Page[]).map((p) => p.id)).size !== o.pages.length) return null;
  return o as DesignData;
}

// ---------- utilidades de árbol ----------

export function findElement(elements: Element[], id: string): Element | undefined {
  for (const e of elements) {
    if (e.id === id) return e;
    if (e.type === "group") {
      const found = findElement(e.children, id);
      if (found) return found;
    }
  }
}

/**
 * Posición y rotación de un elemento en coordenadas de página: compone las
 * transformaciones de los grupos que lo contienen (trasladar y luego rotar,
 * como Konva). Para un elemento de primer nivel es su propio x, y y rotation.
 */
export function pagePlacement(elements: Element[], id: string): { x: number; y: number; rotation: number } | null {
  for (const e of elements) {
    if (e.id === id) return { x: e.x, y: e.y, rotation: e.rotation };
    if (e.type !== "group") continue;
    const inner = pagePlacement(e.children, id);
    if (!inner) continue;
    const r = (e.rotation * Math.PI) / 180;
    return {
      x: e.x + inner.x * Math.cos(r) - inner.y * Math.sin(r),
      y: e.y + inner.x * Math.sin(r) + inner.y * Math.cos(r),
      rotation: e.rotation + inner.rotation,
    };
  }
  return null;
}

/** Aplica fn a los elementos con esos ids (en cualquier nivel). */
export function mapElements(elements: Element[], ids: Set<string>, fn: (e: Element) => Element): Element[] {
  return elements.map((e) => {
    const next = ids.has(e.id) ? fn(e) : e;
    return next.type === "group" ? { ...next, children: mapElements(next.children, ids, fn) } : next;
  });
}

export function removeElements(elements: Element[], ids: Set<string>): Element[] {
  return elements
    .filter((e) => !ids.has(e.id))
    .map((e) => (e.type === "group" ? { ...e, children: removeElements(e.children, ids) } : e));
}

/** Copia profunda con ids nuevos (duplicar, pegar). */
export function cloneWithNewIds(e: Element, newId: () => string): Element {
  const copy = { ...e, id: newId() } as Element;
  if (copy.type === "group") copy.children = copy.children.map((c) => cloneWithNewIds(c, newId));
  return copy;
}

/** Colores usados en la página (para el selector de color). */
export function documentColors(doc: Pick<Page, "background" | "elements">): string[] {
  const set = new Set<string>([doc.background]);
  const walk = (els: Element[]) =>
    els.forEach((e) => {
      if ("fill" in e && e.fill !== "transparent") set.add(e.fill.toLowerCase());
      if ("stroke" in e && e.stroke !== "transparent") set.add(e.stroke.toLowerCase());
      if (e.type === "group") walk(e.children);
    });
  walk(doc.elements);
  return [...set];
}

// ---------- fábricas ----------

export const TEXT_PRESETS = {
  heading: { label: "Agregar un título", fontSize: 96, fontWeight: 700, text: "Agregar un título" },
  subheading: { label: "Agregar un subtítulo", fontSize: 56, fontWeight: 600, text: "Agregar un subtítulo" },
  body: { label: "Agregar texto de cuerpo", fontSize: 32, fontWeight: 400, text: "Agregar un poco de texto" },
} as const;

export const DEFAULT_FONT = "Inter";

export function makeText(id: string, props: Partial<TextEl> & Pick<TextEl, "x" | "y">): TextEl {
  return {
    id,
    type: "text",
    text: "Escribe algo",
    width: 400,
    autoWidth: true,
    fontFamily: DEFAULT_FONT,
    fontSize: 48,
    fontWeight: 400,
    italic: false,
    underline: false,
    fill: "#222423",
    align: "left",
    lineHeight: 1.2,
    letterSpacing: 0,
    uppercase: false,
    rotation: 0,
    opacity: 1,
    ...props,
  };
}

export function makeRect(id: string, props: Partial<RectEl> & Pick<RectEl, "x" | "y">): RectEl {
  return { id, type: "rect", width: 300, height: 300, fill: "#5c8afd", stroke: "transparent", strokeWidth: 0, cornerRadius: 0, rotation: 0, opacity: 1, ...props };
}

export function makeEllipse(id: string, props: Partial<EllipseEl> & Pick<EllipseEl, "x" | "y">): EllipseEl {
  return { id, type: "ellipse", width: 300, height: 300, fill: "#f7a4d4", stroke: "transparent", strokeWidth: 0, rotation: 0, opacity: 1, ...props };
}

export function makeLine(id: string, props: Partial<LineEl> & Pick<LineEl, "x" | "y">): LineEl {
  return { id, type: "line", points: [0, 0, 400, 0], stroke: "#222423", strokeWidth: 8, dash: false, rotation: 0, opacity: 1, ...props };
}

export const TYPE_LABEL: Record<ElementType, string> = {
  text: "Texto",
  rect: "Rectángulo",
  ellipse: "Elipse",
  line: "Línea",
  image: "Imagen",
  group: "Grupo",
};

export function elementLabel(e: Element) {
  if (e.name) return e.name;
  if (e.type === "text") return e.text.split("\n")[0].slice(0, 40) || "Texto";
  return TYPE_LABEL[e.type];
}
