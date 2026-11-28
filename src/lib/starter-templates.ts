import { makeEllipse, makeLine, makeRect, makeText, parseDesignData, type DesignData, type Element } from "@/editor/model";
import type { PresetKind } from "./formats";

/**
 * Plantillas de inicio que trae Craft. Solo texto y formas (las imágenes son
 * privadas de cada usuario). Se validan al cargar el módulo.
 */
export type StarterTemplate = {
  key: string;
  title: string;
  kind: PresetKind;
  width: number;
  height: number;
  data: DesignData;
};

let n = 0;
const id = (p: string) => `${p}${++n}`;
const doc = (background: string, elements: Element[]): DesignData => ({ version: 2, pages: [{ id: id("p"), background, elements }] });

const RAW: StarterTemplate[] = [
  {
    key: "post-oferta",
    title: "Oferta audaz",
    kind: "post",
    width: 1080,
    height: 1080,
    data: doc("#ff6a4d", [
      makeEllipse(id("e"), { x: 640, y: -160, width: 620, height: 620, fill: "#f7a4d4" }),
      makeEllipse(id("e"), { x: -180, y: 760, width: 460, height: 460, fill: "#ffd84d" }),
      makeText(id("t"), { x: 90, y: 300, width: 900, autoWidth: false, text: "50%\nOFF", fontFamily: "Archivo Black", fontSize: 230, fontWeight: 400, fill: "#ffffff", lineHeight: 0.9 }),
      makeText(id("t"), { x: 96, y: 760, width: 700, autoWidth: false, text: "Solo este fin de semana en toda la tienda", fontFamily: "Inter", fontSize: 44, fontWeight: 600, fill: "#222423", lineHeight: 1.15 }),
    ]),
  },
  {
    key: "post-cita",
    title: "Cita minimal",
    kind: "post",
    width: 1080,
    height: 1080,
    data: doc("#f7f5f2", [
      makeText(id("t"), { x: 140, y: 150, width: 200, autoWidth: false, text: "“", fontFamily: "Playfair Display", fontSize: 260, fontWeight: 700, fill: "#5c8afd", lineHeight: 1 }),
      makeText(id("t"), { x: 140, y: 390, width: 800, autoWidth: false, text: "Diseñar es pensar con las manos y decidir con los ojos.", fontFamily: "Playfair Display", italic: true, fontSize: 72, fontWeight: 500, fill: "#222423", lineHeight: 1.15 }),
      makeLine(id("l"), { x: 140, y: 820, points: [0, 0, 120, 0], stroke: "#222423", strokeWidth: 6 }),
      makeText(id("t"), { x: 140, y: 860, width: 800, autoWidth: false, text: "TU NOMBRE AQUÍ", fontFamily: "Inter", fontSize: 30, fontWeight: 600, letterSpacing: 6, fill: "#5d5f5c" }),
    ]),
  },
  {
    key: "post-anuncio",
    title: "Anuncio oscuro",
    kind: "post",
    width: 1080,
    height: 1080,
    data: doc("#222423", [
      makeRect(id("r"), { x: 90, y: 110, width: 210, height: 72, fill: "#f7a4d4", cornerRadius: 12 }),
      makeText(id("t"), { x: 90, y: 128, width: 210, autoWidth: false, text: "NUEVO", fontFamily: "Inter", fontSize: 34, fontWeight: 700, letterSpacing: 4, fill: "#222423", align: "center" }),
      makeText(id("t"), { x: 90, y: 330, width: 900, autoWidth: false, text: "Algo grande\nestá por llegar", fontFamily: "Space Grotesk", fontSize: 118, fontWeight: 700, fill: "#ffffff", lineHeight: 1 }),
      makeText(id("t"), { x: 94, y: 640, width: 760, autoWidth: false, text: "Únete a la lista y entérate primero. Lanzamiento el 1 de diciembre.", fontFamily: "Inter", fontSize: 40, fontWeight: 400, fill: "#dad1c3", lineHeight: 1.3 }),
      makeRect(id("r"), { x: 0, y: 980, width: 1080, height: 100, fill: "#79fba1" }),
    ]),
  },
  {
    key: "story-evento",
    title: "Evento",
    kind: "story",
    width: 1080,
    height: 1920,
    data: doc("#5c8afd", [
      makeEllipse(id("e"), { x: 300, y: -260, width: 1100, height: 1100, fill: "#f7a4d4", opacity: 0.85 }),
      makeText(id("t"), { x: 90, y: 760, width: 920, autoWidth: false, text: "SÁBADO\n14 DIC", fontFamily: "Bebas Neue", fontSize: 300, fontWeight: 400, fill: "#ffffff", lineHeight: 0.88, letterSpacing: 4 }),
      makeText(id("t"), { x: 96, y: 1340, width: 880, autoWidth: false, text: "Música en vivo · 8 p.m.\nForo Central", fontFamily: "Inter", fontSize: 58, fontWeight: 600, fill: "#222423", lineHeight: 1.25 }),
      makeRect(id("r"), { x: 96, y: 1640, width: 520, height: 110, fill: "#222423", cornerRadius: 55 }),
      makeText(id("t"), { x: 96, y: 1672, width: 520, autoWidth: false, text: "Aparta tu lugar", fontFamily: "Inter", fontSize: 42, fontWeight: 600, fill: "#ffffff", align: "center" }),
    ]),
  },
  {
    key: "story-lanzamiento",
    title: "Lanzamiento",
    kind: "story",
    width: 1080,
    height: 1920,
    data: doc("#dad1c3", [
      makeText(id("t"), { x: 90, y: 180, width: 900, autoWidth: false, text: "NUEVA\nCOLECCIÓN", fontFamily: "Anton", fontSize: 190, fontWeight: 400, fill: "#222423", lineHeight: 1 }),
      makeRect(id("r"), { x: 90, y: 700, width: 900, height: 760, fill: "#ffffff", cornerRadius: 36 }),
      makeEllipse(id("e"), { x: 290, y: 820, width: 500, height: 500, fill: "#79fba1" }),
      makeText(id("t"), { x: 90, y: 1540, width: 900, autoWidth: false, text: "Disponible desde el viernes", fontFamily: "DM Sans", fontSize: 56, fontWeight: 500, fill: "#222423", align: "center" }),
    ]),
  },
  {
    key: "pres-portada",
    title: "Portada de presentación",
    kind: "presentation",
    width: 1920,
    height: 1080,
    data: doc("#222423", [
      makeRect(id("r"), { x: 140, y: 300, width: 16, height: 420, fill: "#79fba1" }),
      makeText(id("t"), { x: 200, y: 290, width: 1400, autoWidth: false, text: "Plan de proyecto 2027", fontFamily: "Montserrat", fontSize: 130, fontWeight: 700, fill: "#ffffff", lineHeight: 1.05 }),
      makeText(id("t"), { x: 204, y: 600, width: 1200, autoWidth: false, text: "Objetivos, tiempos y responsables", fontFamily: "Inter", fontSize: 52, fontWeight: 400, fill: "#dad1c3" }),
      makeText(id("t"), { x: 204, y: 900, width: 1200, autoWidth: false, text: "EQUIPO · DICIEMBRE 2026", fontFamily: "Inter", fontSize: 30, fontWeight: 600, letterSpacing: 6, fill: "#8f8d88" }),
    ]),
  },
  {
    key: "pres-seccion",
    title: "Sección",
    kind: "presentation",
    width: 1920,
    height: 1080,
    data: doc("#f7f5f2", [
      makeText(id("t"), { x: 140, y: 200, width: 700, autoWidth: false, text: "01", fontFamily: "Space Grotesk", fontSize: 420, fontWeight: 700, fill: "#f7a4d4", lineHeight: 1 }),
      makeText(id("t"), { x: 150, y: 660, width: 1400, autoWidth: false, text: "Dónde estamos hoy", fontFamily: "Space Grotesk", fontSize: 110, fontWeight: 700, fill: "#222423" }),
      makeLine(id("l"), { x: 150, y: 830, points: [0, 0, 1620, 0], stroke: "#222423", strokeWidth: 4 }),
    ]),
  },
  {
    key: "yt-miniatura",
    title: "Miniatura llamativa",
    kind: "youtube-thumb",
    width: 1280,
    height: 720,
    data: doc("#ffd84d", [
      makeRect(id("r"), { x: 760, y: 0, width: 520, height: 720, fill: "#222423" }),
      makeEllipse(id("e"), { x: 860, y: 160, width: 400, height: 400, fill: "#ff6a4d" }),
      makeText(id("t"), { x: 60, y: 120, width: 760, autoWidth: false, text: "CÓMO LO\nHICE EN\n7 DÍAS", fontFamily: "Anton", fontSize: 150, fontWeight: 400, fill: "#222423", lineHeight: 0.95 }),
    ]),
  },
];

export const STARTER_TEMPLATES: StarterTemplate[] = RAW.map((t) => {
  if (!parseDesignData(t.data)) throw new Error(`Plantilla de inicio inválida: ${t.key}`);
  return t;
});
