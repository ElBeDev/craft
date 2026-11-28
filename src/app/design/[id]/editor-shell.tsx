"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Tag } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { kindColor, kindLabel } from "@/lib/formats";
import { renameDesign } from "@/server/design-actions";

type Props = {
  design: { id: string; title: string; kind: string; width: number; height: number; updatedAt: string };
};

/**
 * Estructura del editor (meta 3): barra con título editable y el lienzo en
 * blanco del tamaño correcto. Las herramientas llegan en la meta 4.
 */
export function EditorShell({ design }: Props) {
  const [title, setTitle] = useState(design.title);
  const savedTitle = useRef(design.title);
  const [isSaving, startTransition] = useTransition();

  function saveTitle() {
    const next = title.trim();
    if (!next) return setTitle(savedTitle.current);
    if (next === savedTitle.current) return;
    startTransition(async () => {
      const result = await renameDesign(design.id, next);
      if (result.ok) savedTitle.current = next;
      else {
        toast(result.error, "error");
        setTitle(savedTitle.current);
      }
    });
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas-soft">
      <header className="surface relative z-10 m-2.5 flex h-12 shrink-0 items-center gap-2 px-2">
        <Link href="/dashboard" className={buttonClasses({ variant: "ghost", size: "sm" })}>
          <span aria-hidden>←</span> Mis diseños
        </Link>

        <div className="absolute left-1/2 flex w-[min(420px,45vw)] -translate-x-1/2 items-center">
          <label htmlFor="design-title" className="sr-only">Título del diseño</label>
          <input
            id="design-title"
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                setTitle(savedTitle.current);
                e.currentTarget.blur();
              }
            }}
            className="h-8 w-full truncate rounded-control bg-transparent px-2 text-center text-[15px] font-medium hover:bg-surface-muted focus:bg-surface-muted focus:outline-none"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-xs text-ink-faint sm:inline" aria-live="polite">
            {isSaving ? "Guardando…" : "Guardado"}
          </span>
          <Tag color={kindColor(design.kind)} className="hidden md:inline-flex">
            {kindLabel(design.kind)}
          </Tag>
          <button type="button" disabled title="Llega en la meta 5" className={buttonClasses({ size: "sm" })}>
            Exportar
          </button>
        </div>
      </header>

      <Artboard width={design.width} height={design.height} />
    </div>
  );
}

/** Lienzo en blanco escalado para caber en la pantalla, con el % de zoom. */
function Artboard({ width, height }: { width: number; height: number }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const update = () => {
      const pad = 48;
      setScale(Math.min((area.clientWidth - pad * 2) / width, (area.clientHeight - pad * 2) / height, 1));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(area);
    return () => ro.disconnect();
  }, [width, height]);

  return (
    <main ref={areaRef} className="relative min-h-0 flex-1">
      {scale !== null && (
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white shadow-pop"
          style={{ width: width * scale, height: height * scale }}
          aria-label={`Lienzo de ${width} × ${height} px`}
        />
      )}
      <div className="surface absolute bottom-2.5 left-2.5 flex h-9 items-center gap-3 px-3 text-xs text-ink-soft">
        <span className="tabular-nums">{width} × {height} px</span>
        <span aria-hidden className="h-4 w-px bg-line" />
        <span className="tabular-nums">{scale !== null ? Math.round(scale * 100) : "–"} %</span>
      </div>
      <div className="surface absolute bottom-2.5 right-2.5 hidden max-w-xs px-4 py-3 text-xs text-ink-soft md:block">
        Las herramientas de edición (texto, formas, capas) llegan en la meta 4.
      </div>
    </main>
  );
}
