"use client";

import { createContext, useContext } from "react";
import { nanoid } from "nanoid";
import { createStore, useStore, type StoreApi } from "zustand";
import {
  cloneWithNewIds,
  findElement,
  mapElements,
  removeElements,
  type DesignData,
  type Element,
} from "./model";

export type Tool = "select" | "hand" | "text" | "rect" | "ellipse" | "line";
export type View = { scale: number; x: number; y: number };

const HISTORY_LIMIT = 200;
/** Cambios con la misma clave en este intervalo cuentan como un solo paso (p. ej. empujar con flechas). */
const MERGE_WINDOW_MS = 800;

export type EditorState = {
  designId: string;
  page: { width: number; height: number };
  doc: DesignData;
  /** Se incrementa con cada cambio del documento; el autoguardado lo observa. */
  revision: number;
  selectedIds: string[];
  tool: Tool;
  view: View;
  /** Tamaño del área visible del lienzo, en px de pantalla. */
  viewport: { width: number; height: number };
  past: DesignData[];
  future: DesignData[];
  lastMerge: { key: string; at: number } | null;
  clipboard: Element[];
  /** Texto que se está editando en el lugar (textarea encima del lienzo). */
  editingTextId: string | null;

  /** Cambia el documento y lo registra en el historial. */
  apply: (fn: (doc: DesignData) => DesignData, opts?: { mergeKey?: string }) => void;
  updateElements: (ids: string[], patch: (e: Element) => Partial<Element>, opts?: { mergeKey?: string }) => void;
  addElements: (els: Element[], opts?: { select?: boolean }) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  copySelected: () => void;
  paste: () => void;
  nudge: (dx: number, dy: number) => void;
  setBackground: (color: string, opts?: { mergeKey?: string }) => void;
  undo: () => void;
  redo: () => void;

  select: (ids: string[]) => void;
  toggleSelect: (id: string) => void;
  selectAll: () => void;
  setTool: (tool: Tool) => void;
  setEditingText: (id: string | null) => void;
  setView: (view: View) => void;
  setViewport: (size: { width: number; height: number }) => void;
  zoomTo: (scale: number, center?: { x: number; y: number }) => void;
  zoomBy: (factor: number, center?: { x: number; y: number }) => void;
  fitToScreen: () => void;
};

export const MIN_ZOOM = 0.05;
export const MAX_ZOOM = 8;
const clampZoom = (s: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, s));
export const newId = () => nanoid(10);

export function createEditorStore(init: { designId: string; width: number; height: number; doc: DesignData }) {
  return createStore<EditorState>()((set, get) => {
    const commit = (next: DesignData, mergeKey?: string) => {
      const { doc, past, lastMerge } = get();
      if (next === doc) return;
      const now = Date.now();
      const merge = mergeKey && lastMerge?.key === mergeKey && now - lastMerge.at < MERGE_WINDOW_MS;
      set({
        doc: next,
        revision: get().revision + 1,
        past: merge ? past : [...past, doc].slice(-HISTORY_LIMIT),
        future: [],
        lastMerge: mergeKey ? { key: mergeKey, at: now } : null,
      });
    };

    const selectableIds = (ids: string[]) => {
      const { doc } = get();
      return ids.filter((id) => {
        const el = findElement(doc.elements, id);
        return el && !el.locked && !el.hidden;
      });
    };

    return {
      designId: init.designId,
      page: { width: init.width, height: init.height },
      doc: init.doc,
      revision: 0,
      selectedIds: [],
      tool: "select",
      view: { scale: 1, x: 0, y: 0 },
      viewport: { width: 0, height: 0 },
      past: [],
      future: [],
      lastMerge: null,
      clipboard: [],
      editingTextId: null,

      apply: (fn, opts) => commit(fn(get().doc), opts?.mergeKey),

      updateElements: (ids, patch, opts) => {
        if (!ids.length) return;
        const set_ = new Set(ids);
        get().apply((doc) => ({ ...doc, elements: mapElements(doc.elements, set_, (e) => ({ ...e, ...patch(e) }) as Element) }), opts);
      },

      addElements: (els, opts) => {
        get().apply((doc) => ({ ...doc, elements: [...doc.elements, ...els] }));
        if (opts?.select !== false) set({ selectedIds: els.map((e) => e.id), tool: "select" });
      },

      deleteSelected: () => {
        const ids = get().selectedIds;
        if (!ids.length) return;
        get().apply((doc) => ({ ...doc, elements: removeElements(doc.elements, new Set(ids)) }));
        set({ selectedIds: [] });
      },

      duplicateSelected: () => {
        const { doc, selectedIds } = get();
        const copies = selectedIds
          .map((id) => findElement(doc.elements, id))
          .filter((e): e is Element => !!e)
          .map((e) => ({ ...cloneWithNewIds(e, newId), x: e.x + 24, y: e.y + 24 }) as Element);
        if (copies.length) get().addElements(copies);
      },

      copySelected: () => {
        const { doc, selectedIds } = get();
        const els = selectedIds.map((id) => findElement(doc.elements, id)).filter((e): e is Element => !!e);
        if (els.length) set({ clipboard: structuredClone(els) });
      },

      paste: () => {
        const { clipboard } = get();
        if (!clipboard.length) return;
        const copies = clipboard.map((e) => ({ ...cloneWithNewIds(e, newId), x: e.x + 24, y: e.y + 24 }) as Element);
        // El siguiente pegado se desplaza otra vez.
        set({ clipboard: copies.map((c) => structuredClone(c)) });
        get().addElements(copies);
      },

      nudge: (dx, dy) => {
        const ids = get().selectedIds;
        get().updateElements(ids, (e) => ({ x: e.x + dx, y: e.y + dy }), { mergeKey: `nudge:${ids.join(",")}` });
      },

      setBackground: (color, opts) => get().apply((doc) => ({ ...doc, background: color }), opts),

      undo: () => {
        const { past, future, doc, selectedIds } = get();
        const prev = past.at(-1);
        if (!prev) return;
        set({
          doc: prev,
          past: past.slice(0, -1),
          future: [doc, ...future],
          revision: get().revision + 1,
          lastMerge: null,
          selectedIds: selectedIds.filter((id) => findElement(prev.elements, id)),
        });
      },

      redo: () => {
        const { past, future, doc, selectedIds } = get();
        const next = future[0];
        if (!next) return;
        set({
          doc: next,
          past: [...past, doc],
          future: future.slice(1),
          revision: get().revision + 1,
          lastMerge: null,
          selectedIds: selectedIds.filter((id) => findElement(next.elements, id)),
        });
      },

      select: (ids) => set({ selectedIds: selectableIds(ids) }),
      toggleSelect: (id) => {
        const { selectedIds } = get();
        set({ selectedIds: selectedIds.includes(id) ? selectedIds.filter((s) => s !== id) : selectableIds([...selectedIds, id]) });
      },
      selectAll: () => set({ selectedIds: selectableIds(get().doc.elements.map((e) => e.id)) }),
      setTool: (tool) => set({ tool }),
      setEditingText: (id) => set({ editingTextId: id, ...(id ? { selectedIds: [id] } : {}) }),
      setView: (view) => set({ view }),
      setViewport: (viewport) => {
        const first = get().viewport.width === 0;
        set({ viewport });
        if (first && viewport.width > 0) get().fitToScreen();
      },

      zoomTo: (scale, center) => {
        const { view, viewport } = get();
        const c = center ?? { x: viewport.width / 2, y: viewport.height / 2 };
        const next = clampZoom(scale);
        // Mantiene fijo el punto del mundo que está bajo `c`.
        const wx = (c.x - view.x) / view.scale;
        const wy = (c.y - view.y) / view.scale;
        set({ view: { scale: next, x: c.x - wx * next, y: c.y - wy * next } });
      },
      zoomBy: (factor, center) => get().zoomTo(get().view.scale * factor, center),

      fitToScreen: () => {
        const { viewport, page } = get();
        if (!viewport.width) return;
        const pad = Math.min(80, viewport.width * 0.08);
        const scale = clampZoom(Math.min((viewport.width - pad * 2) / page.width, (viewport.height - pad * 2) / page.height));
        set({ view: { scale, x: (viewport.width - page.width * scale) / 2, y: (viewport.height - page.height * scale) / 2 } });
      },
    };
  });
}

export type EditorStore = StoreApi<EditorState>;
export const EditorStoreContext = createContext<EditorStore | null>(null);

export function useEditorStoreApi() {
  const store = useContext(EditorStoreContext);
  if (!store) throw new Error("useEditor debe usarse dentro de <EditorStoreContext>");
  return store;
}

export function useEditor<T>(selector: (s: EditorState) => T): T {
  return useStore(useEditorStoreApi(), selector);
}
