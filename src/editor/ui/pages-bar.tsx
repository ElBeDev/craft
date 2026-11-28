"use client";

import { ChevronLeft, ChevronRight, Copy, LayoutGrid, Plus, Trash2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { canvasMeasure, DesignPreview } from "@/components/design-preview";
import { cn } from "@/lib/cn";
import { getFontsVersion, subscribeFonts } from "../fonts";
import { MAX_PAGES } from "../model";
import { useEditor, useEditorStoreApi } from "../store";

const DRAG = "application/x-craft-page";
const btn = "flex h-8 min-w-8 items-center justify-center rounded-control px-1.5 text-ink-soft transition hover:bg-surface-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";

/**
 * Navegación de páginas (abajo a la izquierda) y tira de miniaturas: ir,
 * agregar, duplicar, borrar y reordenar arrastrando.
 */
export function PagesBar() {
  const store = useEditorStoreApi();
  const pages = useEditor((s) => s.design.pages);
  const index = useEditor((s) => s.pageIndex);
  const size = useEditor((s) => s.page);
  const [open, setOpen] = useState(false);
  const [drop, setDrop] = useState<number | null>(null);
  const fontsVersion = useSyncExternalStore(subscribeFonts, getFontsVersion, () => 0);
  const s = () => store.getState();

  return (
    <>
      <div className="surface absolute bottom-2.5 left-2.5 z-10 flex items-center gap-0.5 p-1">
        <button type="button" className={btn} aria-label="Página anterior (⌥↑)" title="Página anterior (⌥↑)" disabled={index === 0} onClick={() => s().goToPage(index - 1)}>
          <ChevronLeft size={16} />
        </button>
        <span className="min-w-14 text-center text-xs font-medium tabular-nums" aria-live="polite">
          {index + 1} / {pages.length}
        </span>
        <button type="button" className={btn} aria-label="Página siguiente (⌥↓)" title="Página siguiente (⌥↓)" disabled={index === pages.length - 1} onClick={() => s().goToPage(index + 1)}>
          <ChevronRight size={16} />
        </button>
        <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
        <button type="button" className={btn} aria-label="Agregar página" title="Agregar página después de esta" disabled={pages.length >= MAX_PAGES} onClick={() => s().addPage()}>
          <Plus size={16} />
        </button>
        <button type="button" className={cn(btn, open && "bg-ink text-on-ink hover:bg-ink hover:text-on-ink")} aria-pressed={open} aria-label="Ver todas las páginas" title="Ver todas las páginas" onClick={() => setOpen((o) => !o)}>
          <LayoutGrid size={16} />
        </button>
      </div>

      {open && (
        <div className="surface absolute bottom-[60px] left-2.5 right-2.5 z-10 p-2.5">
          <ol
            className="flex items-end gap-2.5 overflow-x-auto pb-1"
            aria-label="Páginas"
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDrop(null)}
            onDrop={(e) => {
              e.preventDefault();
              const from = Number(e.dataTransfer.getData(DRAG));
              if (drop !== null && Number.isInteger(from)) s().movePage(from, drop > from ? drop - 1 : drop);
              setDrop(null);
            }}
          >
            {pages.map((p, i) => (
              <li
                key={p.id}
                className="group relative shrink-0"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(DRAG, String(i));
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (!e.dataTransfer.types.includes(DRAG)) return;
                  e.preventDefault();
                  const r = e.currentTarget.getBoundingClientRect();
                  setDrop(e.clientX < r.left + r.width / 2 ? i : i + 1);
                }}
              >
                {drop === i && <span aria-hidden className="absolute -left-1.5 top-0 h-full w-0.5 rounded bg-blue" />}
                <button
                  type="button"
                  onClick={() => s().goToPage(i)}
                  aria-label={`Ir a la página ${i + 1}`}
                  aria-current={i === index ? "page" : undefined}
                  className={cn("block overflow-hidden rounded-[6px] bg-surface-muted outline-offset-2 transition", i === index ? "outline outline-2 outline-blue" : "hover:outline hover:outline-2 hover:outline-line")}
                >
                  <DesignPreview key={fontsVersion} page={p} width={size.width} height={size.height} measure={canvasMeasure} className="block h-24 w-auto" />
                </button>
                <span className="mt-1 flex items-center justify-between gap-1 text-2xs text-ink-faint">
                  <span className="tabular-nums">{i + 1}</span>
                  <span className="flex opacity-0 transition focus-within:opacity-100 group-hover:opacity-100">
                    <button type="button" aria-label={`Duplicar página ${i + 1}`} title="Duplicar" onClick={() => s().duplicatePage(i)} disabled={pages.length >= MAX_PAGES} className="flex size-6 items-center justify-center rounded hover:bg-surface-muted hover:text-ink">
                      <Copy size={12} />
                    </button>
                    <button type="button" aria-label={`Borrar página ${i + 1}`} title="Borrar" onClick={() => s().deletePage(i)} disabled={pages.length <= 1} className="flex size-6 items-center justify-center rounded hover:bg-surface-muted hover:text-danger disabled:opacity-30">
                      <Trash2 size={12} />
                    </button>
                  </span>
                </span>
              </li>
            ))}
            {drop === pages.length && <span aria-hidden className="h-24 w-0.5 shrink-0 rounded bg-blue" />}
            <li className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  // Se agrega después de la última página.
                  s().goToPage(pages.length - 1);
                  s().addPage();
                }}
                disabled={pages.length >= MAX_PAGES}
                className="flex h-24 w-16 items-center justify-center rounded-[6px] border border-dashed border-line-strong/30 text-ink-soft hover:bg-surface-muted"
                aria-label="Agregar página al final"
                title="Agregar página al final"
              >
                <Plus size={18} />
              </button>
              <span className="mt-1 block text-2xs text-transparent">+</span>
            </li>
          </ol>
        </div>
      )}
    </>
  );
}
