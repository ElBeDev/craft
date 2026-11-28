"use client";

/**
 * Carga de fuentes de Google Fonts bajo demanda. Konva dibuja en <canvas>, así
 * que hay que esperar a que la fuente cargue y volver a medir el texto.
 */

export const FONTS = [
  "Inter",
  "Roboto",
  "Montserrat",
  "Poppins",
  "Space Grotesk",
  "DM Sans",
  "Archivo Black",
  "Bebas Neue",
  "Anton",
  "Oswald",
  "Playfair Display",
  "DM Serif Display",
  "Lora",
  "Merriweather",
  "Libre Baskerville",
  "Caveat",
  "Pacifico",
  "Lobster",
  "Permanent Marker",
  "Space Mono",
] as const;

const requested = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

export function subscribeFonts(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export const getFontsVersion = () => version;

/** Pide la familia (todas las variantes comunes) y avisa cuando carga. */
export function ensureFont(family: string) {
  if (typeof document === "undefined" || requested.has(family)) return;
  requested.add(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap`;
  document.head.appendChild(link);
  link.onload = () => {
    Promise.allSettled(["400", "700", "italic 400"].map((v) => document.fonts.load(`${v} 32px "${family}"`))).then(() => {
      version++;
      listeners.forEach((l) => l());
    });
  };
}
