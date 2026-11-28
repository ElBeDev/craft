"use client";

import { createContext, useContext } from "react";
import { nanoid } from "nanoid";
import { createStore, useStore, type StoreApi } from "zustand";
import { DEFAULT_BRAND, type BrandKit } from "@/lib/brand";
import {
  cloneWithNewIds,
  findElement,
  mapElements,
  removeElements,
  MAX_PAGES,
  type DesignData,
  type Element,
  type Page,
} from "./model";

export type Tool = "select" | "hand" | "text" | "rect" | "ellipse" | "line";
export type Rect = { x: number; y: number; width: number; height: number };
export type ReorderMode = "forward" | "backward" | "front" | "back";
export type AlignMode = "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom";
export type View = { scale: number; x: number; y: number };

const HISTORY_LIMIT = 200;
/** Cambios con la misma clave en este intervalo cuentan como un solo paso (p. ej. empujar con flechas). */
const MERGE_WINDOW_MS = 800;

/** Instantánea del historial: todo el diseño y la página que se estaba viendo. */
type Snapshot = { design: DesignData; pageIndex: number };

export type ExportOptions = { mime: "image/png" | "image/jpeg"; pixelRatio: number; transparent?: boolean; quality?: number };

export type EditorState = {
  designId: string;
  userId: string;
  /** Kit de marca del usuario (meta 8). */
  brand: BrandKit;
  /** Tamaño de las páginas (todas miden lo mismo). */
  page: { width: number; height: number };
  /** Diseño completo (v2, con páginas). Es lo que se guarda. */
  design: DesignData;
  pageIndex: number;
  /** Página actual (atajo a design.pages[pageIndex]); el lienzo y los paneles trabajan sobre ella. */
  doc: Page;
  /** Se incrementa con cada cambio del documento; el autoguardado lo observa. */
  revision: number;
  selectedIds: string[];
  tool: Tool;
  view: View;
  /** Tamaño del área visible del lienzo, en px de pantalla. */
  viewport: { width: number; height: number };
  past: Snapshot[];
  future: Snapshot[];
  lastMerge: { key: string; at: number } | null;
  clipboard: Element[];
  /** El lienzo registra aquí cómo medir un elemento (caja visible, con rotación). */
  measure: ((id: string) => Rect | null) | null;
  /** El lienzo registra cómo exportar la página como imagen (data URL). */
  exportPage: ((opts: ExportOptions) => string | null) | null;
  /** Si hay una imagen marcada para reemplazar desde el panel Subidas. */
  replaceImageId: string | null;
  /** Imagen con el diálogo de recorte abierto. */
  cropImageId: string | null;
  /** Si es true, el autoguardado no escribe (p. ej. justo antes de redimensionar en el servidor). */
  saveLocked: boolean;
  /** Menú contextual abierto (coordenadas de pantalla). */
  contextMenu: { x: number; y: number } | null;
  /** Texto que se está editando en el lugar (textarea encima del lienzo). */
  editingTextId: string | null;

  /** Cambia la página actual y lo registra en el historial. */
  apply: (fn: (doc: Page) => Page, opts?: { mergeKey?: string }) => void;
  goToPage: (index: number) => void;
  addPage: () => void;
  duplicatePage: (index?: number) => void;
  deletePage: (index?: number) => void;
  movePage: (from: number, to: number) => void;
  updateElements: (ids: string[], patch: (e: Element) => Partial<Element>, opts?: { mergeKey?: string }) => void;
  addElements: (els: Element[], opts?: { select?: boolean }) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  copySelected: () => void;
  paste: () => void;
  nudge: (dx: number, dy: number) => void;
  setBackground: (color: string, opts?: { mergeKey?: string }) => void;
  reorder: (mode: ReorderMode) => void;
  align: (mode: AlignMode) => void;
  distribute: (axis: "h" | "v") => void;
  toggleLock: () => void;
  toggleHidden: () => void;
  group: () => void;
  ungroup: () => void;
  rename: (id: string, name: string) => void;
  /** Mueve un elemento de primer nivel a un índice (0 = fondo). */
  moveLayer: (id: string, toIndex: number) => void;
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

export function createEditorStore(init: { designId: string; userId: string; width: number; height: number; doc: DesignData; brand?: BrandKit }) {
  return createStore<EditorState>()((set, get) => {
    const snapshot = (): Snapshot => ({ design: get().design, pageIndex: get().pageIndex });

    /** Cambia la página actual. */
    const commit = (next: Page, mergeKey?: string) => {
      const { doc, design, pageIndex, past, lastMerge } = get();
      if (next === doc) return;
      const now = Date.now();
      const merge = mergeKey && lastMerge?.key === mergeKey && now - lastMerge.at < MERGE_WINDOW_MS;
      set({
        doc: next,
        design: { ...design, pages: design.pages.map((p, i) => (i === pageIndex ? next : p)) },
        revision: get().revision + 1,
        past: merge ? past : [...past, snapshot()].slice(-HISTORY_LIMIT),
        future: [],
        lastMerge: mergeKey ? { key: mergeKey, at: now } : null,
      });
    };

    /** Cambia la lista de páginas (agregar, borrar, mover) y la página visible. */
    const commitDesign = (pages: Page[], pageIndex: number) => {
      set({
        past: [...get().past, snapshot()].slice(-HISTORY_LIMIT),
        future: [],
        lastMerge: null,
        design: { ...get().design, pages },
        pageIndex,
        doc: pages[pageIndex],
        revision: get().revision + 1,
        selectedIds: [],
        editingTextId: null,
      });
    };

    const restore = (snap: Snapshot) => {
      const doc = snap.design.pages[snap.pageIndex];
      set({
        design: snap.design,
        pageIndex: snap.pageIndex,
        doc,
        revision: get().revision + 1,
        lastMerge: null,
        editingTextId: null,
        selectedIds: get().selectedIds.filter((id) => findElement(doc.elements, id)),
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
      userId: init.userId,
      brand: init.brand ?? DEFAULT_BRAND,
      exportPage: null,
      replaceImageId: null,
      cropImageId: null,
      page: { width: init.width, height: init.height },
      design: init.doc,
      pageIndex: 0,
      doc: init.doc.pages[0],
      revision: 0,
      selectedIds: [],
      tool: "select",
      view: { scale: 1, x: 0, y: 0 },
      viewport: { width: 0, height: 0 },
      past: [],
      future: [],
      lastMerge: null,
      clipboard: [],
      measure: null,
      contextMenu: null,
      saveLocked: false,
      editingTextId: null,

      apply: (fn, opts) => commit(fn(get().doc), opts?.mergeKey),

      goToPage: (index) => {
        const { design, pageIndex } = get();
        if (index < 0 || index >= design.pages.length || index === pageIndex) return;
        // Cambiar de página no es un paso del historial.
        set({ pageIndex: index, doc: design.pages[index], selectedIds: [], editingTextId: null, contextMenu: null });
      },

      addPage: () => {
        const { design, pageIndex, doc } = get();
        if (design.pages.length >= MAX_PAGES) return;
        const pages = [...design.pages];
        pages.splice(pageIndex + 1, 0, { id: newId(), background: doc.background, elements: [] });
        commitDesign(pages, pageIndex + 1);
      },

      duplicatePage: (index = get().pageIndex) => {
        const { design } = get();
        if (design.pages.length >= MAX_PAGES) return;
        const src = design.pages[index];
        if (!src) return;
        const copy: Page = { ...structuredClone(src), id: newId(), elements: src.elements.map((e) => cloneWithNewIds(e, newId)) };
        const pages = [...design.pages];
        pages.splice(index + 1, 0, copy);
        commitDesign(pages, index + 1);
      },

      deletePage: (index = get().pageIndex) => {
        const { design, pageIndex } = get();
        if (design.pages.length <= 1 || !design.pages[index]) return;
        const pages = design.pages.filter((_, i) => i !== index);
        commitDesign(pages, Math.min(index === pageIndex ? index : pageIndex > index ? pageIndex - 1 : pageIndex, pages.length - 1));
      },

      movePage: (from, to) => {
        const { design, pageIndex } = get();
        const n = design.pages.length;
        if (from === to || from < 0 || to < 0 || from >= n || to >= n) return;
        const pages = [...design.pages];
        const [moved] = pages.splice(from, 1);
        pages.splice(to, 0, moved);
        // La página que se estaba viendo sigue siendo la misma.
        const current = design.pages[pageIndex].id;
        commitDesign(pages, pages.findIndex((p) => p.id === current));
      },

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

      reorder: (mode) => {
        const ids = new Set(get().selectedIds);
        if (!ids.size) return;
        get().apply((doc) => {
          const els = [...doc.elements];
          const picked = els.filter((e) => ids.has(e.id));
          const rest = els.filter((e) => !ids.has(e.id));
          if (mode === "front") return { ...doc, elements: [...rest, ...picked] };
          if (mode === "back") return { ...doc, elements: [...picked, ...rest] };
          // Un nivel: mueve cada seleccionado una posición, respetando el orden.
          const order = mode === "forward" ? [...els.keys()].reverse() : [...els.keys()];
          for (const i of order) {
            const j = mode === "forward" ? i + 1 : i - 1;
            if (j < 0 || j >= els.length || !ids.has(els[i].id) || ids.has(els[j].id)) continue;
            [els[i], els[j]] = [els[j], els[i]];
          }
          return { ...doc, elements: els };
        });
      },

      align: (mode) => {
        const { selectedIds, measure, page } = get();
        if (!measure || !selectedIds.length) return;
        const rects = new Map(selectedIds.map((id) => [id, measure(id)] as const).filter((r): r is [string, Rect] => !!r[1]));
        if (!rects.size) return;
        // Un elemento: se alinea a la página. Varios: entre ellos.
        const all = [...rects.values()];
        const box: Rect =
          rects.size === 1
            ? { x: 0, y: 0, width: page.width, height: page.height }
            : (() => {
                const x = Math.min(...all.map((r) => r.x));
                const y = Math.min(...all.map((r) => r.y));
                return { x, y, width: Math.max(...all.map((r) => r.x + r.width)) - x, height: Math.max(...all.map((r) => r.y + r.height)) - y };
              })();
        get().updateElements([...rects.keys()], (e) => {
          const r = rects.get(e.id)!;
          const dx = mode === "left" ? box.x - r.x : mode === "right" ? box.x + box.width - (r.x + r.width) : mode === "hcenter" ? box.x + box.width / 2 - (r.x + r.width / 2) : 0;
          const dy = mode === "top" ? box.y - r.y : mode === "bottom" ? box.y + box.height - (r.y + r.height) : mode === "vcenter" ? box.y + box.height / 2 - (r.y + r.height / 2) : 0;
          return { x: Math.round((e.x + dx) * 100) / 100, y: Math.round((e.y + dy) * 100) / 100 };
        });
      },

      distribute: (axis) => {
        const { selectedIds, measure } = get();
        if (!measure || selectedIds.length < 3) return;
        const items = selectedIds.map((id) => ({ id, r: measure(id) })).filter((i): i is { id: string; r: Rect } => !!i.r);
        const pos = (r: Rect) => (axis === "h" ? r.x : r.y);
        const size = (r: Rect) => (axis === "h" ? r.width : r.height);
        items.sort((a, b) => pos(a.r) - pos(b.r));
        const first = items[0].r;
        const last = items.at(-1)!.r;
        const total = pos(last) + size(last) - pos(first);
        const gap = (total - items.reduce((sum, i) => sum + size(i.r), 0)) / (items.length - 1);
        const delta = new Map<string, number>();
        let cursor = pos(first);
        for (const i of items) {
          delta.set(i.id, cursor - pos(i.r));
          cursor += size(i.r) + gap;
        }
        get().updateElements([...delta.keys()], (e) =>
          axis === "h" ? { x: Math.round((e.x + delta.get(e.id)!) * 100) / 100 } : { y: Math.round((e.y + delta.get(e.id)!) * 100) / 100 },
        );
      },

      toggleLock: () => {
        const { selectedIds, doc } = get();
        if (!selectedIds.length) return;
        const lock = !selectedIds.every((id) => findElement(doc.elements, id)?.locked);
        get().updateElements(selectedIds, () => ({ locked: lock }));
        if (lock) set({ selectedIds: [] });
      },

      toggleHidden: () => {
        const { selectedIds, doc } = get();
        if (!selectedIds.length) return;
        const hide = !selectedIds.every((id) => findElement(doc.elements, id)?.hidden);
        get().updateElements(selectedIds, () => ({ hidden: hide }));
        if (hide) set({ selectedIds: [] });
      },

      group: () => {
        const { selectedIds, doc, measure } = get();
        const ids = new Set(selectedIds);
        const picked = doc.elements.filter((e) => ids.has(e.id));
        if (picked.length < 2) return;
        // El origen del grupo es la esquina de la caja que ocupa la selección.
        const rects = picked.map((e) => measure?.(e.id) ?? { x: e.x, y: e.y, width: 0, height: 0 });
        const gx = Math.round(Math.min(...rects.map((r) => r.x)));
        const gy = Math.round(Math.min(...rects.map((r) => r.y)));
        const group: Element = {
          id: newId(),
          type: "group",
          x: gx,
          y: gy,
          rotation: 0,
          opacity: 1,
          children: picked.map((e) => ({ ...e, x: e.x - gx, y: e.y - gy }) as Element),
        };
        // Queda en la posición de la capa más alta del grupo.
        const top = Math.max(...picked.map((e) => doc.elements.indexOf(e)));
        const elements: Element[] = [];
        doc.elements.forEach((e, i) => {
          if (i === top) elements.push(group);
          if (!ids.has(e.id)) elements.push(e);
        });
        get().apply((d) => ({ ...d, elements }));
        set({ selectedIds: [group.id] });
      },

      ungroup: () => {
        const { selectedIds, doc } = get();
        const groups = new Set(doc.elements.filter((e) => e.type === "group" && selectedIds.includes(e.id)).map((e) => e.id));
        if (!groups.size) return;
        const released: string[] = [];
        const elements = doc.elements.flatMap((e) => {
          if (e.type !== "group" || !groups.has(e.id)) return [e];
          // Lleva cada hijo a coordenadas de la página (aplicando la rotación del grupo).
          const rad = (e.rotation * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);
          return e.children.map((c) => {
            released.push(c.id);
            return {
              ...c,
              x: Math.round((e.x + c.x * cos - c.y * sin) * 100) / 100,
              y: Math.round((e.y + c.x * sin + c.y * cos) * 100) / 100,
              rotation: (c.rotation + e.rotation) % 360,
              opacity: Math.round(c.opacity * e.opacity * 100) / 100,
            } as Element;
          });
        });
        get().apply((d) => ({ ...d, elements }));
        set({ selectedIds: released });
      },

      rename: (id, name) => get().updateElements([id], () => ({ name: name.trim().slice(0, 120) || undefined })),

      moveLayer: (id, toIndex) => {
        const els = [...get().doc.elements];
        const from = els.findIndex((e) => e.id === id);
        if (from < 0) return;
        const [el] = els.splice(from, 1);
        const to = Math.max(0, Math.min(els.length, toIndex));
        if (to === from) return;
        els.splice(to, 0, el);
        get().apply((d) => ({ ...d, elements: els }));
      },

      undo: () => {
        const { past, future } = get();
        const prev = past.at(-1);
        if (!prev) return;
        const current = snapshot();
        set({ past: past.slice(0, -1), future: [current, ...future] });
        restore(prev);
      },

      redo: () => {
        const { past, future } = get();
        const next = future[0];
        if (!next) return;
        set({ past: [...past, snapshot()], future: future.slice(1) });
        restore(next);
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
        // Deja espacio para la barra contextual (arriba) y las herramientas (abajo).
        const padX = Math.min(64, viewport.width * 0.06);
        const padTop = 76;
        const padBottom = 72;
        const scale = clampZoom(Math.min((viewport.width - padX * 2) / page.width, (viewport.height - padTop - padBottom) / page.height));
        set({
          view: {
            scale,
            x: (viewport.width - page.width * scale) / 2,
            y: padTop + (viewport.height - padTop - padBottom - page.height * scale) / 2,
          },
        });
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
