import { IMAGE_SRC } from "@/editor/model";
import { FONTS } from "@/editor/fonts-list";

/** Kit de marca (meta 8). Isomórfico: lo usan la página, el editor y el servidor. */
export type BrandFont = { family: string; weight: number };
export type BrandColor = { hex: string; name?: string };
export type BrandLogo = { src: string; width: number; height: number; name: string };
export type BrandStyle = "heading" | "subheading" | "body";

export type BrandKit = {
  colors: BrandColor[];
  fonts: Record<BrandStyle, BrandFont>;
  logos: BrandLogo[];
};

export const BRAND_STYLES: { key: BrandStyle; label: string; sample: string; size: number }[] = [
  { key: "heading", label: "Título", sample: "Agregar un título", size: 96 },
  { key: "subheading", label: "Subtítulo", sample: "Agregar un subtítulo", size: 56 },
  { key: "body", label: "Cuerpo", sample: "Agregar texto de cuerpo", size: 32 },
];

export const DEFAULT_BRAND: BrandKit = {
  colors: [],
  fonts: {
    heading: { family: "Inter", weight: 700 },
    subheading: { family: "Inter", weight: 600 },
    body: { family: "Inter", weight: 400 },
  },
  logos: [],
};

export const BRAND_LIMITS = { colors: 24, logos: 12 } as const;
const HEX = /^#[0-9a-f]{6}$/i;

/** Valida un kit. `userId` limita los logos a las subidas del propio usuario. */
export function parseBrandKit(raw: unknown, userId: string): BrandKit | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const colors = o.colors;
  const fonts = o.fonts as Record<string, unknown> | undefined;
  const logos = o.logos;
  if (!Array.isArray(colors) || colors.length > BRAND_LIMITS.colors) return null;
  if (!colors.every((c) => c && typeof c === "object" && HEX.test((c as BrandColor).hex) && ((c as BrandColor).name === undefined || (typeof (c as BrandColor).name === "string" && (c as BrandColor).name!.length <= 40)))) return null;
  if (!fonts || typeof fonts !== "object") return null;
  for (const key of ["heading", "subheading", "body"] as const) {
    const f = fonts[key] as BrandFont | undefined;
    if (!f || !(FONTS as readonly string[]).includes(f.family) || !Number.isInteger(f.weight) || f.weight < 100 || f.weight > 900) return null;
  }
  if (!Array.isArray(logos) || logos.length > BRAND_LIMITS.logos) return null;
  const prefix = `/api/files/uploads/${userId}/`;
  if (
    !logos.every(
      (l) =>
        l && typeof l === "object" && typeof (l as BrandLogo).src === "string" && IMAGE_SRC.test((l as BrandLogo).src) && (l as BrandLogo).src.startsWith(prefix) &&
        Number.isFinite((l as BrandLogo).width) && Number.isFinite((l as BrandLogo).height) && typeof (l as BrandLogo).name === "string",
    )
  )
    return null;
  return {
    colors: (colors as BrandColor[]).map((c) => ({ hex: c.hex.toLowerCase(), ...(c.name ? { name: c.name } : {}) })),
    fonts: { heading: fonts.heading as BrandFont, subheading: fonts.subheading as BrandFont, body: fonts.body as BrandFont },
    logos: (logos as BrandLogo[]).map((l) => ({ src: l.src, width: l.width, height: l.height, name: l.name.slice(0, 120) })),
  };
}
