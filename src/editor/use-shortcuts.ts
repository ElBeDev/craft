"use client";

import { useEffect } from "react";
import { tinykeys } from "tinykeys";
import { findElement } from "./model";
import type { EditorStore, Tool } from "./store";

const isField = (a: EventTarget | null) =>
  a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement || a instanceof HTMLSelectElement || (a instanceof HTMLElement && a.isContentEditable);

/**
 * ¿Se está escribiendo? Revisa el foco y también dónde nació la tecla: un campo
 * que se desenfoca con Enter (p. ej. el de rotación) ya no tiene el foco cuando
 * el evento llega a la ventana, y su Enter no debe activar el atajo.
 */
const isTyping = (e: KeyboardEvent) => isField(document.activeElement) || isField(e.target);

/** Atajos del editor (ver plan/04-editor-investigacion.md). */
export function useShortcuts(store: EditorStore, extra: { onShowHelp?: () => void } = {}) {
  useEffect(() => {
    const s = () => store.getState();
    // Envuelve: ignora si se escribe en un campo y bloquea la acción del navegador.
    const k = (fn: (e: KeyboardEvent) => void, { allowWhileTyping = false } = {}) => (e: KeyboardEvent) => {
      if (!allowWhileTyping && isTyping(e)) return;
      if (s().editingTextId) return;
      e.preventDefault();
      fn(e);
    };
    const tool = (t: Tool) => k(() => s().setTool(t));
    const nudge = (dx: number, dy: number) => k(() => s().nudge(dx, dy));

    return tinykeys(window, {
      "$mod+KeyZ": k(() => s().undo()),
      "$mod+Shift+KeyZ": k(() => s().redo()),
      "$mod+KeyY": k(() => s().redo()),
      "$mod+KeyD": k(() => s().duplicateSelected()),
      "$mod+KeyC": k(() => s().copySelected()),
      "$mod+KeyV": k(() => s().paste()),
      "$mod+KeyX": k(() => {
        s().copySelected();
        s().deleteSelected();
      }),
      "$mod+KeyA": k(() => s().selectAll()),
      Backspace: k(() => s().deleteSelected()),
      Delete: k(() => s().deleteSelected()),
      Escape: k(() => {
        s().select([]);
        s().setTool("select");
      }),
      Enter: k(() => {
        const { selectedIds, doc } = s();
        const el = selectedIds.length === 1 ? findElement(doc.elements, selectedIds[0]) : undefined;
        // También dentro de un grupo (el editor de texto calcula su posición en la página).
        if (el?.type === "text") s().setEditingText(el.id);
        // Entrar al grupo: selecciona sus hijos.
        if (el?.type === "group") s().select(el.children.map((c) => c.id));
      }),
      "Shift+Enter": k(() => {
        const { selectedIds, doc } = s();
        const parent = doc.elements.find((e) => e.type === "group" && e.children.some((c) => selectedIds.includes(c.id)));
        if (parent) s().select([parent.id]);
      }),
      ArrowLeft: nudge(-1, 0),
      ArrowRight: nudge(1, 0),
      ArrowUp: nudge(0, -1),
      ArrowDown: nudge(0, 1),
      "Shift+ArrowLeft": nudge(-10, 0),
      "Shift+ArrowRight": nudge(10, 0),
      "Shift+ArrowUp": nudge(0, -10),
      "Shift+ArrowDown": nudge(0, 10),
      "$mod+BracketRight": k(() => s().reorder("forward")),
      "$mod+BracketLeft": k(() => s().reorder("backward")),
      "$mod+Alt+BracketRight": k(() => s().reorder("front")),
      "$mod+Alt+BracketLeft": k(() => s().reorder("back")),
      "$mod+Shift+KeyL": k(() => s().toggleLock()),
      "$mod+Shift+KeyH": k(() => s().toggleHidden()),
      "$mod+KeyG": k(() => s().group()),
      "$mod+Shift+KeyG": k(() => s().ungroup()),
      "$mod+Shift+Period": k(() => s().updateElements(s().selectedIds, (e) => (e.type === "text" ? { fontSize: e.fontSize + 2 } : {}), { mergeKey: "fontsize" })),
      "$mod+Shift+Comma": k(() => s().updateElements(s().selectedIds, (e) => (e.type === "text" ? { fontSize: Math.max(1, e.fontSize - 2) } : {}), { mergeKey: "fontsize" })),
      "Alt+ArrowDown": k(() => s().goToPage(s().pageIndex + 1)),
      "Alt+ArrowUp": k(() => s().goToPage(s().pageIndex - 1)),
      "Shift+Digit1": k(() => s().fitToScreen()),
      "Shift+Digit0": k(() => s().zoomTo(1)),
      "$mod+Equal": k(() => s().zoomBy(1.25)),
      "$mod+Minus": k(() => s().zoomBy(0.8)),
      "$mod+Digit0": k(() => s().fitToScreen()),
      KeyV: tool("select"),
      KeyH: tool("hand"),
      KeyT: tool("text"),
      KeyR: tool("rect"),
      KeyO: tool("ellipse"),
      KeyL: tool("line"),
      "Shift+Slash": k(() => extra.onShowHelp?.()),
    }, {
      // Por defecto tinykeys ignora teclas mantenidas (event.repeat); aquí sí
      // las queremos (empujar manteniendo una flecha). Los campos se filtran en k().
      ignore: (e) => e.isComposing,
    });
  }, [store, extra]);
}
