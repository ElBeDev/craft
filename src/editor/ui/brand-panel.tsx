"use client";

import Link from "next/link";
import { useEffect } from "react";
import { toast } from "@/components/ui/toast";
import { BRAND_STYLES, type BrandStyle } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { ensureFont } from "../fonts";
import { DND_UPLOAD, placeImage, viewCenter } from "../insert";
import { makeText, type Element } from "../model";
import { newId, useEditor, useEditorStoreApi } from "../store";
import { Swatch } from "./color-picker";

/** Panel Marca: colores, estilos de texto, aplicar fuentes y logos del kit. */
export function BrandPanel() {
  const store = useEditorStoreApi();
  const brand = useEditor((s) => s.brand);

  useEffect(() => {
    BRAND_STYLES.forEach((s) => ensureFont(brand.fonts[s.key].family));
  }, [brand.fonts]);

  /** Color a la selección (texto y formas: relleno; líneas: trazo); sin selección, al fondo. */
  const applyColor = (hex: string) => {
    const s = store.getState();
    if (!s.selectedIds.length) return s.setBackground(hex);
    s.updateElements(s.selectedIds, (e) => (e.type === "line" ? { stroke: hex } : "fill" in e ? { fill: hex } : {}));
  };

  const insertStyle = (key: BrandStyle) => {
    const s = store.getState();
    const style = BRAND_STYLES.find((b) => b.key === key)!;
    const font = s.brand.fonts[key];
    const unit = Math.min(s.page.width, s.page.height) / 1080;
    const fontSize = Math.round(style.size * unit);
    const at = viewCenter(s);
    const el = makeText(newId(), {
      x: 0,
      y: 0,
      text: style.sample,
      fontFamily: font.family,
      fontWeight: font.weight,
      fontSize,
      fill: s.brand.colors[0]?.hex ?? "#222423",
    });
    // Centrado aproximado (el ancho real lo mide Konva).
    const approxW = style.sample.length * fontSize * 0.55;
    s.addElements([{ ...el, x: Math.round(at.x - approxW / 2), y: Math.round(at.y - fontSize * 0.6) }]);
  };

  /** Clasifica cada texto por tamaño (respecto a la página) y le pone la fuente de su estilo. */
  const applyFonts = () => {
    const s = store.getState();
    const side = Math.min(s.page.width, s.page.height);
    const ids: string[] = [];
    const walk = (els: Element[]) =>
      els.forEach((e) => {
        if (e.type === "text") ids.push(e.id);
        if (e.type === "group") walk(e.children);
      });
    walk(s.doc.elements);
    if (!ids.length) return toast("Este diseño no tiene textos.", "error");
    s.updateElements(ids, (e) => {
      if (e.type !== "text") return {};
      const ratio = e.fontSize / side;
      const f = s.brand.fonts[ratio >= 0.07 ? "heading" : ratio >= 0.04 ? "subheading" : "body"];
      return { fontFamily: f.family, fontWeight: f.weight };
    });
    toast(`Fuentes de marca aplicadas a ${ids.length} ${ids.length === 1 ? "texto" : "textos"}`);
  };

  const empty = !brand.colors.length && !brand.logos.length;

  return (
    <div className="flex flex-col gap-5">
      {empty && (
        <p className="rounded-card bg-surface-muted px-3 py-3 text-sm text-ink-soft">
          Tu kit está vacío. <Link href="/brand" className="font-medium text-ink underline underline-offset-2">Agrega tus colores y logos</Link> y aparecerán aquí.
        </p>
      )}

      {brand.colors.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">Colores</h3>
          <div className="flex flex-wrap gap-2">
            {brand.colors.map((c, i) => (
              <button key={`${c.hex}${i}`} type="button" title={`${c.name ? `${c.name} · ` : ""}${c.hex} — aplica a la selección (o al fondo)`} aria-label={`Aplicar ${c.name || c.hex}`} onClick={() => applyColor(c.hex)} className="rounded-full ring-blue ring-offset-2 focus-visible:ring-2">
                <Swatch color={c.hex} className="size-9" />
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-faint">Clic: color a lo seleccionado; sin selección, al fondo.</p>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">Textos de marca</h3>
        <div className="flex flex-col gap-2">
          {BRAND_STYLES.map((st) => {
            const f = brand.fonts[st.key];
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => insertStyle(st.key)}
                className="w-full truncate rounded-card bg-surface-muted px-4 py-3 text-left transition hover:bg-surface-sunken"
                style={{ fontFamily: `"${f.family}"`, fontWeight: f.weight, fontSize: st.key === "heading" ? 24 : st.key === "subheading" ? 18 : 14 }}
              >
                {st.sample}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={applyFonts} className="mt-2 h-9 w-full rounded-control border border-line-strong text-sm font-medium hover:bg-surface-muted">
          Aplicar fuentes de marca a este diseño
        </button>
      </section>

      {brand.logos.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">Logos</h3>
          <div className="grid grid-cols-2 gap-2">
            {brand.logos.map((l) => (
              <button
                key={l.src}
                type="button"
                draggable
                title={`${l.name} — clic para agregar o arrastra al lienzo`}
                onDragStart={(e) => {
                  e.dataTransfer.setData(DND_UPLOAD, JSON.stringify({ src: l.src, width: l.width, height: l.height }));
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => placeImage({ ...store.getState(), replaceImageId: null }, l)}
                className={cn("flex aspect-square items-center justify-center rounded-card p-3 transition hover:bg-surface-sunken", "bg-[repeating-conic-gradient(#f0ece6_0_25%,#fff_0_50%)] bg-[length:14px_14px]")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.src} alt={l.name} className="max-h-full max-w-full object-contain" />
              </button>
            ))}
          </div>
        </section>
      )}

      <Link href="/brand" className="text-center text-sm font-medium text-ink-soft underline underline-offset-2 hover:text-ink">
        Editar kit de marca
      </Link>
    </div>
  );
}
