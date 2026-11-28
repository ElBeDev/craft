"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Layer, Rect, Stage } from "react-konva";
import { ElementNode } from "@/editor/canvas/element-node";
import { ensureFont, getFontsVersion, subscribeFonts } from "@/editor/fonts";
import type { DesignData, Element, Page } from "@/editor/model";

/** Las imágenes privadas se piden por la ruta del enlace (no exige sesión). */
function sharedSources(els: Element[], token: string): Element[] {
  return els.map((e) => {
    if (e.type === "image" && e.src.startsWith("/api/files/")) return { ...e, src: `/api/share/${token}/${e.src.slice("/api/files/".length)}` };
    if (e.type === "group") return { ...e, children: sharedSources(e.children, token) };
    return e;
  });
}

function loadFonts(els: Element[]) {
  for (const e of els) {
    if (e.type === "text") ensureFont(e.fontFamily);
    if (e.type === "group") loadFonts(e.children);
  }
}

/**
 * Visor de solo lectura (meta 12): cada página se dibuja con los mismos
 * componentes del editor, así que se ve idéntica (recortes, filtros, fuentes).
 */
export default function SharedPages({ token, data, width, height }: { token: string; data: DesignData; width: number; height: number }) {
  const pages = useMemo(() => data.pages.map((p) => ({ ...p, elements: sharedSources(p.elements, token) })), [data, token]);
  useEffect(() => pages.forEach((p) => loadFonts(p.elements)), [pages]);
  const fontsVersion = useSyncExternalStore(subscribeFonts, getFontsVersion, () => 0);

  return (
    <div className="flex flex-col items-center gap-8">
      {pages.map((page, i) => (
        <figure
          key={page.id}
          className="flex w-full flex-col items-center gap-2"
          // La página cabe a lo ancho y, si es vertical, también a lo alto de la pantalla.
          style={{ maxWidth: `min(960px, calc((100dvh - 9rem) * ${width / height}))` }}
        >
          <PageStage page={page} width={width} height={height} fontsVersion={fontsVersion} />
          {pages.length > 1 && (
            <figcaption className="text-xs text-ink-faint">
              {page.name ? `${page.name} · ` : ""}
              {i + 1} de {pages.length}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

function PageStage({ page, width, height, fontsVersion }: { page: Page; width: number; height: number; fontsVersion: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const s = w / width;
  return (
    <div ref={box} className="w-full overflow-hidden rounded-card bg-surface shadow-pop" style={{ aspectRatio: `${width} / ${height}` }}>
      {w > 0 && (
        <Stage width={w} height={Math.round(height * s)} scaleX={s} scaleY={s} listening={false}>
          <Layer listening={false}>
            <Rect width={width} height={height} fill={page.background} />
            {page.elements.map((el) => (
              <ElementNode key={`${el.id}:${fontsVersion}`} el={el} draggable={false} />
            ))}
          </Layer>
        </Stage>
      )}
    </div>
  );
}
