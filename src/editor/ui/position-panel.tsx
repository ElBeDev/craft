"use client";

import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { findElement, type Element } from "../model";
import { useEditor, useEditorStoreApi, type AlignMode } from "../store";
import { NumberInput } from "./context-toolbar";

/** Panel "Posición" (derecha, plegable): medidas exactas, alinear y distribuir. */
export function PositionPanel({ onClose }: { onClose: () => void }) {
  const store = useEditorStoreApi();
  const selectedIds = useEditor((s) => s.selectedIds);
  const doc = useEditor((s) => s.doc);
  const selected = selectedIds.map((id) => findElement(doc.elements, id)).filter((e): e is Element => !!e);
  const one = selected.length === 1 ? selected[0] : null;
  const set = (patch: Partial<Element>) => store.getState().updateElements(selectedIds, () => patch);
  const measure = useEditor((s) => s.measure);
  // Un texto de ancho automático no guarda su ancho real: se mide en el lienzo.
  // Los hijos de un grupo guardan coordenadas relativas; el panel muestra las de la página.
  const nested = !!one && !doc.elements.includes(one);
  const pageRect = one && nested ? measure?.(one.id) : null;
  const shownX = one ? (pageRect ? pageRect.x : one.x) : 0;
  const shownY = one ? (pageRect ? pageRect.y : one.y) : 0;
  const shownWidth = one && "width" in one ? (one.type === "text" && one.autoWidth ? (measure?.(one.id)?.width ?? one.width) : one.width) : 0;

  const alignBtns: { mode: AlignMode; label: string; icon: ReactNode }[] = [
    { mode: "left", label: "Izquierda", icon: <AlignStartVertical size={17} /> },
    { mode: "hcenter", label: "Centro", icon: <AlignCenterVertical size={17} /> },
    { mode: "right", label: "Derecha", icon: <AlignEndVertical size={17} /> },
    { mode: "top", label: "Arriba", icon: <AlignStartHorizontal size={17} /> },
    { mode: "vcenter", label: "Medio", icon: <AlignCenterHorizontal size={17} /> },
    { mode: "bottom", label: "Abajo", icon: <AlignEndHorizontal size={17} /> },
  ];

  return (
    <aside aria-label="Posición" className="surface flex w-[260px] shrink-0 flex-col overflow-hidden">
      <header className="flex h-12 shrink-0 items-center justify-between px-4">
        <h2 className="text-[15px] font-medium">Posición</h2>
        <button type="button" aria-label="Cerrar panel" onClick={onClose} className="flex size-8 items-center justify-center rounded-control text-ink-soft hover:bg-surface-muted">
          <X size={16} />
        </button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
        {!selected.length ? (
          <p className="text-sm text-ink-faint">Selecciona uno o más elementos para ver su posición y alinearlos.</p>
        ) : (
          <>
            <section>
              <h3 className="mb-2 text-2xs font-semibold uppercase tracking-wider text-ink-faint">
                {selected.length === 1 ? "Alinear a la página" : "Alinear entre sí"}
              </h3>
              <div className="grid grid-cols-6 gap-1">
                {alignBtns.map((b) => (
                  <button
                    key={b.mode}
                    type="button"
                    aria-label={`Alinear: ${b.label}`}
                    title={b.label}
                    onClick={() => store.getState().align(b.mode)}
                    className="flex h-9 items-center justify-center rounded-control bg-surface-muted text-ink-soft hover:bg-surface-sunken hover:text-ink"
                  >
                    {b.icon}
                  </button>
                ))}
              </div>
              {selected.length >= 3 && (
                <div className="mt-2 grid grid-cols-2 gap-1">
                  <button type="button" onClick={() => store.getState().distribute("h")} className="flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-muted text-xs font-medium hover:bg-surface-sunken">
                    <AlignHorizontalSpaceAround size={16} /> Distribuir ↔
                  </button>
                  <button type="button" onClick={() => store.getState().distribute("v")} className="flex h-9 items-center justify-center gap-1.5 rounded-control bg-surface-muted text-xs font-medium hover:bg-surface-sunken">
                    <AlignVerticalSpaceAround size={16} /> Distribuir ↕
                  </button>
                </div>
              )}
            </section>

            {one && (
              <section>
                <h3 className="mb-2 text-2xs font-semibold uppercase tracking-wider text-ink-faint">Medidas (px)</h3>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="X" value={shownX} onCommit={(v) => set({ x: one.x + (v - shownX) })} />
                  <Field label="Y" value={shownY} onCommit={(v) => set({ y: one.y + (v - shownY) })} />
                  {(one.type === "rect" || one.type === "ellipse" || one.type === "text") && (
                    <Field label="An" value={shownWidth} min={1} onCommit={(v) => set(one.type === "text" ? ({ width: v, autoWidth: false } as Partial<Element>) : ({ width: v } as Partial<Element>))} />
                  )}
                  {(one.type === "rect" || one.type === "ellipse") && <Field label="Al" value={one.height} min={1} onCommit={(v) => set({ height: v } as Partial<Element>)} />}
                  <Field label="°" value={one.rotation} onCommit={(v) => set({ rotation: ((v % 360) + 360) % 360 })} />
                </div>
                {one.type === "text" && one.autoWidth && (
                  <p className="mt-2 text-xs text-ink-faint">Ancho automático: cambia el ancho para que el texto haga saltos de línea.</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

function Field({ label, value, onCommit, min }: { label: string; value: number; onCommit: (v: number) => void; min?: number }) {
  return (
    <label className="flex h-9 items-center gap-2 rounded-control border border-line bg-surface-muted px-2 focus-within:border-ink focus-within:bg-surface">
      <span className="w-5 shrink-0 text-xs text-ink-faint">{label}</span>
      <NumberInput label={label} value={Math.round(value * 100) / 100} min={min} onCommit={onCommit} className="w-full" />
    </label>
  );
}
