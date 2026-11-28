"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { findElement, type Element } from "../model";
import { useEditor, useEditorStoreApi } from "../store";

type Item = { label: string; keys?: string; run: () => void; danger?: boolean; disabled?: boolean } | "sep";

/** Menú de clic derecho, según la selección (patrón de Figma/Kittl). */
export function ContextMenu() {
  const store = useEditorStoreApi();
  const pos = useEditor((s) => s.contextMenu);
  const selectedIds = useEditor((s) => s.selectedIds);
  const doc = useEditor((s) => s.doc);
  const hasClipboard = useEditor((s) => s.clipboard.length > 0);
  const ref = useRef<HTMLDivElement>(null);

  const close = () => store.setState({ contextMenu: null });

  useEffect(() => {
    if (!pos) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", close, { passive: true });
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", close);
      window.removeEventListener("blur", close);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos]);

  // Mantiene el menú dentro de la ventana.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !pos) return;
    el.style.left = `${Math.min(pos.x, window.innerWidth - el.offsetWidth - 8)}px`;
    el.style.top = `${Math.min(pos.y, window.innerHeight - el.offsetHeight - 8)}px`;
  }, [pos]);

  if (!pos) return null;

  const s = () => store.getState();
  const selected = selectedIds.map((id) => findElement(doc.elements, id)).filter((e): e is Element => !!e);
  const any = selected.length > 0;
  const topLevel = selected.filter((e) => doc.elements.includes(e));
  const items: Item[] = any
    ? [
        { label: "Copiar", keys: "⌘C", run: () => s().copySelected() },
        { label: "Pegar", keys: "⌘V", run: () => s().paste(), disabled: !hasClipboard },
        { label: "Duplicar", keys: "⌘D", run: () => s().duplicateSelected() },
        "sep",
        { label: "Traer al frente", keys: "⌥⌘]", run: () => s().reorder("front") },
        { label: "Subir un nivel", keys: "⌘]", run: () => s().reorder("forward") },
        { label: "Bajar un nivel", keys: "⌘[", run: () => s().reorder("backward") },
        { label: "Enviar al fondo", keys: "⌥⌘[", run: () => s().reorder("back") },
        "sep",
        ...(topLevel.length >= 2 ? [{ label: "Agrupar", keys: "⌘G", run: () => s().group() }] : []),
        ...(topLevel.some((e) => e.type === "group") ? [{ label: "Desagrupar", keys: "⇧⌘G", run: () => s().ungroup() }] : []),
        { label: "Bloquear", keys: "⇧⌘L", run: () => s().toggleLock() },
        { label: "Ocultar", keys: "⇧⌘H", run: () => s().toggleHidden() },
        "sep",
        { label: "Eliminar", keys: "⌫", run: () => s().deleteSelected(), danger: true },
      ]
    : [
        { label: "Pegar", keys: "⌘V", run: () => s().paste(), disabled: !hasClipboard },
        { label: "Seleccionar todo", keys: "⌘A", run: () => s().selectAll(), disabled: !doc.elements.length },
        "sep",
        { label: "Ajustar a la pantalla", keys: "⇧1", run: () => s().fitToScreen() },
        { label: "Zoom al 100 %", keys: "⇧0", run: () => s().zoomTo(1) },
      ];

  return (
    <div
      className="fixed inset-0 z-40"
      onPointerDown={(e) => e.target === e.currentTarget && close()}
      onContextMenu={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div ref={ref} role="menu" aria-label="Acciones" className="surface fixed w-60 p-1.5 shadow-pop" style={{ left: pos.x, top: pos.y }}>
        {items.map((it, i) =>
          it === "sep" ? (
            <hr key={i} className="my-1 border-line" />
          ) : (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              disabled={it.disabled}
              onClick={() => {
                close();
                it.run();
              }}
              className={cn(
                "flex h-8 w-full items-center justify-between rounded-control px-2.5 text-left text-sm hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-40",
                it.danger && "text-danger",
              )}
            >
              {it.label}
              {it.keys && <span className="font-mono text-2xs text-ink-faint">{it.keys}</span>}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
