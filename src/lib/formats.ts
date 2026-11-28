import type { Accent } from "@/components/ui/misc";

/**
 * Formatos preestablecidos (medidas de docs/08-plantillas).
 * Las medidas siempre se guardan en px; los impresos a 300 ppp.
 */
export const FORMATS = {
  post: { label: "Post cuadrado", width: 1080, height: 1080, size: "1080 × 1080", color: "pink" },
  "post-vertical": { label: "Post vertical", width: 1080, height: 1350, size: "1080 × 1350", color: "green" },
  story: { label: "Historia / Reel", width: 1080, height: 1920, size: "1080 × 1920", color: "blue" },
  presentation: { label: "Presentación", width: 1920, height: 1080, size: "1920 × 1080", color: "orange" },
  "youtube-thumb": { label: "Miniatura YouTube", width: 1280, height: 720, size: "1280 × 720", color: "ink" },
  letter: { label: "Carta", width: 2550, height: 3300, size: "8.5 × 11 in", color: "pink" },
} as const satisfies Record<string, { label: string; width: number; height: number; size: string; color: Accent }>;

export type PresetKind = keyof typeof FORMATS;
export type DesignKind = PresetKind | "custom";

export const CUSTOM_LIMITS = { min: 16, max: 8000 } as const;

export function isPresetKind(kind: string): kind is PresetKind {
  return Object.hasOwn(FORMATS, kind);
}

export function kindLabel(kind: string) {
  return isPresetKind(kind) ? FORMATS[kind].label : "Personalizado";
}

export function kindColor(kind: string): Accent {
  return isPresetKind(kind) ? FORMATS[kind].color : "blue";
}

/** Escala unas medidas para que quepan en una caja (px). */
export function fitBox(width: number, height: number, maxW: number, maxH: number) {
  const s = Math.min(maxW / width, maxH / height);
  return { width: Math.round(width * s), height: Math.round(height * s) };
}
