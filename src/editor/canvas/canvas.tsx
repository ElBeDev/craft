"use client";

import Konva from "konva";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Group, Layer, Line, Rect, Stage, Transformer } from "react-konva";
import { getFontsVersion, subscribeFonts } from "../fonts";
import { DND_TYPE, DND_UPLOAD, insertItem, placeImage, type InsertKey } from "../insert";
import { ACCEPTED_IMAGES, uploadImage } from "../uploads";
import { toast } from "@/components/ui/toast";
import { findElement, makeEllipse, makeLine, makeRect, makeText, type Element } from "../model";
import { newId, useEditor, useEditorStoreApi } from "../store";
import { ElementNode } from "./element-node";
import { patchFromNode } from "./transform";

const ACCENT = "#5c8afd";

type Marquee = { x0: number; y0: number; x1: number; y1: number } | null;
type LiveInfo = { text: string; x: number; y: number } | null;

export default function EditorCanvas({ onEditText }: { onEditText?: (id: string) => void }) {
  const store = useEditorStoreApi();
  const doc = useEditor((s) => s.doc);
  const page = useEditor((s) => s.page);
  const view = useEditor((s) => s.view);
  const viewport = useEditor((s) => s.viewport);
  const selectedIds = useEditor((s) => s.selectedIds);
  const tool = useEditor((s) => s.tool);
  const editingId = useEditor((s) => s.editingTextId);
  const fontsVersion = useSyncExternalStore(subscribeFonts, getFontsVersion, () => 0);

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const anchorRef = useRef<string | null>(null);
  const dragCommitQueued = useRef(false);
  const [spaceDown, setSpaceDown] = useState(false);
  const [marquee, setMarquee] = useState<Marquee>(null);
  /** Arrastre de una herramienta de dibujo (T, R, O, L). */
  const [draft, setDraft] = useState<Marquee>(null);
  const [live, setLive] = useState<LiveInfo>(null);
  const [guides, setGuides] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const snapStops = useRef<{ v: number[]; h: number[] } | null>(null);
  const snapQueued = useRef(false);

  const panning = tool === "hand" || spaceDown;

  // Tamaño del área visible.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => store.getState().setViewport({ width: el.clientWidth, height: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [store]);

  // Registra cómo medir elementos (alinear y distribuir desde los paneles).
  useEffect(() => {
    store.setState({
      measure: (id) => {
        const stage = stageRef.current;
        const content = stage?.findOne<Konva.Group>("#content");
        const node = stage?.findOne(`#${CSS.escape(id)}`);
        if (!content || !node) return null;
        return node.getClientRect({ relativeTo: content, skipShadow: true });
      },
    });
    return () => store.setState({ measure: null });
  }, [store]);

  // Registra la exportación: renderiza solo la página, sin controles de selección.
  useEffect(() => {
    store.setState({
      exportPage: ({ mime, pixelRatio, transparent, quality }) => {
        const stage = stageRef.current;
        if (!stage) return null;
        const { page, view } = store.getState();
        const ui = stage.getLayers()[1];
        const bg = stage.findOne<Konva.Rect>(".page-bg");
        ui?.hide();
        const shadow = bg?.shadowEnabled();
        bg?.shadowEnabled(false);
        if (transparent) bg?.hide();
        try {
          return stage.toDataURL({
            x: view.x,
            y: view.y,
            width: page.width * view.scale,
            height: page.height * view.scale,
            pixelRatio: pixelRatio / view.scale,
            mimeType: mime,
            quality,
          });
        } finally {
          ui?.show();
          bg?.show();
          bg?.shadowEnabled(shadow ?? true);
        }
      },
    });
    return () => store.setState({ exportPage: null });
  }, [store]);

  // Espacio mantenido = mano temporal.
  useEffect(() => {
    const isTyping = () => {
      const a = document.activeElement;
      return a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement || (a as HTMLElement | null)?.isContentEditable;
    };
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && !e.repeat && !isTyping()) {
        e.preventDefault();
        setSpaceDown(true);
      }
    };
    const up = (e: KeyboardEvent) => e.code === "Space" && setSpaceDown(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  // Conecta el transformador con los nodos seleccionados.
  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const nodes = selectedIds
      .filter((id) => id !== editingId)
      .map((id) => stage.findOne(`#${CSS.escape(id)}`))
      .filter((n): n is Konva.Node => !!n);
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, doc, editingId, fontsVersion]);

  const selected = selectedIds.map((id) => findElement(doc.elements, id)).filter((e): e is Element => !!e);
  const onlyText = selected.length > 0 && selected.every((e) => e.type === "text");
  const onlyLine = selected.length === 1 && selected[0].type === "line";
  const onlyImage = selected.length > 0 && selected.every((e) => e.type === "image");

  // ---------- selección y arrastre ----------

  const onElementPointerDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (panning || store.getState().tool !== "select" || (e.evt instanceof MouseEvent && e.evt.button !== 0)) return;
      const id = e.currentTarget.id();
      const s = store.getState();
      // Si el clic cae sobre un hijo ya seleccionado (dentro de un grupo), se respeta.
      for (let n: Konva.Node | null = e.target; n && n !== e.currentTarget; n = n.getParent()) {
        if (s.selectedIds.includes(n.id())) return;
      }
      if (e.evt.shiftKey) s.toggleSelect(id);
      else if (!s.selectedIds.includes(id)) s.select([id]);
    },
    [panning, store],
  );

  /** Al soltar, guarda en un solo paso la posición de todos los nodos movidos. */
  const onElementDragEnd = useCallback(() => {
    if (dragCommitQueued.current) return;
    dragCommitQueued.current = true;
    requestAnimationFrame(() => {
      dragCommitQueued.current = false;
      const stage = stageRef.current;
      const s = store.getState();
      if (!stage) return;
      const positions = new Map<string, { x: number; y: number }>();
      for (const id of s.selectedIds) {
        const n = stage.findOne(`#${CSS.escape(id)}`);
        if (n) positions.set(id, { x: Math.round(n.x() * 100) / 100, y: Math.round(n.y() * 100) / 100 });
      }
      s.updateElements([...positions.keys()], (el) => positions.get(el.id) ?? {});
    });
  }, [store]);

  const onElementDblClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const s = store.getState();
      const el = findElement(s.doc.elements, e.currentTarget.id());
      if (el?.type === "text") onEditText?.(el.id);
      if (el?.type === "image") store.setState({ cropImageId: el.id });
      if (el?.type === "group") {
        // Entrar al grupo: selecciona el hijo directo bajo el cursor. Si ese hijo
        // ya estaba seleccionado y es un texto, el segundo doble clic lo edita.
        let n: Konva.Node | null = e.target;
        while (n && n.getParent() !== e.currentTarget) n = n.getParent();
        if (!n) return;
        const child = findElement(el.children, n.id());
        if (child?.type === "text" && s.selectedIds.length === 1 && s.selectedIds[0] === child.id) onEditText?.(child.id);
        else s.select([n.id()]);
      }
    },
    [onEditText, store],
  );

  // ---------- guías magnéticas ----------

  /** Bordes y centros de la página y de lo no seleccionado (al empezar a arrastrar o a redimensionar). */
  const collectSnapStops = useCallback(() => {
    const stage = stageRef.current;
    const content = stage?.findOne<Konva.Group>("#content");
    if (!stage || !content) return;
    const s = store.getState();
    const v = [0, s.page.width / 2, s.page.width];
    const h = [0, s.page.height / 2, s.page.height];
    for (const n of content.getChildren()) {
      if (s.selectedIds.includes(n.id()) || !n.visible()) continue;
      const r = n.getClientRect({ relativeTo: content, skipShadow: true });
      v.push(r.x, r.x + r.width / 2, r.x + r.width);
      h.push(r.y, r.y + r.height / 2, r.y + r.height);
    }
    snapStops.current = { v, h };
  }, [store]);
  const onElementDragStart = collectSnapStops;

  /**
   * Ajusta la selección completa a la guía más cercana. Corre en un microtask,
   * cuando Konva ya movió todos los nodos del cuadro, y antes de dibujar.
   */
  const onElementDragMove = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      if (snapQueued.current) return;
      snapQueued.current = true;
      const disabled = e.evt.ctrlKey || e.evt.metaKey;
      queueMicrotask(() => {
        snapQueued.current = false;
        const stage = stageRef.current;
        const content = stage?.findOne<Konva.Group>("#content");
        const stops = snapStops.current;
        if (!stage || !content || !stops) return;
        if (disabled) return setGuides({ v: [], h: [] });
        const nodes = store.getState().selectedIds.map((id) => stage.findOne(`#${CSS.escape(id)}`)).filter((n): n is Konva.Node => !!n);
        if (!nodes.length) return;
        const rects = nodes.map((n) => n.getClientRect({ relativeTo: content, skipShadow: true }));
        const x0 = Math.min(...rects.map((r) => r.x));
        const y0 = Math.min(...rects.map((r) => r.y));
        const x1 = Math.max(...rects.map((r) => r.x + r.width));
        const y1 = Math.max(...rects.map((r) => r.y + r.height));
        const threshold = 8 / store.getState().view.scale;
        const best = (edges: number[], candidates: number[]) => {
          let pick: { d: number; at: number } | null = null;
          for (const c of candidates)
            for (const edge of edges) {
              const d = c - edge;
              if (Math.abs(d) < threshold && (!pick || Math.abs(d) < Math.abs(pick.d))) pick = { d, at: c };
            }
          return pick;
        };
        const bx = best([x0, (x0 + x1) / 2, x1], stops.v);
        const by = best([y0, (y0 + y1) / 2, y1], stops.h);
        if (bx || by) {
          // Mueve todos los nodos en coordenadas absolutas (sirve también para hijos de grupo).
          const scale = store.getState().view.scale;
          for (const n of nodes) {
            const abs = n.getAbsolutePosition();
            n.setAbsolutePosition({ x: abs.x + (bx?.d ?? 0) * scale, y: abs.y + (by?.d ?? 0) * scale });
          }
        }
        setGuides({ v: bx ? [bx.at] : [], h: by ? [by.at] : [] });
      });
    },
    [store],
  );

  const onAnyDragEnd = useCallback(() => {
    snapStops.current = null;
    setGuides({ v: [], h: [] });
    onElementDragEnd();
  }, [onElementDragEnd]);

  const handlers = {
    onPointerDown: onElementPointerDown,
    onDragStart: onElementDragStart,
    onDragMove: onElementDragMove,
    onDragEnd: onAnyDragEnd,
    onDblClick: onElementDblClick,
  };
  const childHandlers = { onDragStart: onElementDragStart, onDragMove: onElementDragMove, onDragEnd: onAnyDragEnd };
  const selectedSet = new Set(selectedIds);

  // ---------- menú contextual ----------

  const onContextMenu = (e: Konva.KonvaEventObject<PointerEvent>) => {
    e.evt.preventDefault();
    const s = store.getState();
    let n: Konva.Node | null = e.target;
    while (n && n.getParent()?.id() !== "content") n = n.getParent();
    if (n && n.id() && !s.selectedIds.includes(n.id())) {
      const inside = s.selectedIds.some((id) => e.target.findAncestor(`#${CSS.escape(id)}`, true));
      if (!inside) s.select([n.id()]);
    } else if (!n) s.select([]);
    store.setState({ contextMenu: { x: e.evt.clientX, y: e.evt.clientY } });
  };

  // ---------- fondo: marco de selección ----------

  const isBackground = (t: Konva.Node) => t === stageRef.current || t.name() === "page-bg";

  const onStageMouseDown = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (panning) return;
    if (e.evt instanceof MouseEvent && e.evt.button !== 0) return;
    const p = stageRef.current?.getRelativePointerPosition();
    if (!p) return;
    if (tool !== "select") {
      setDraft({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
      return;
    }
    if (!isBackground(e.target)) return;
    setMarquee({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
    if (!e.evt.shiftKey) store.getState().select([]);
  };

  const onStageMouseMove = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (!marquee && !draft) return;
    const p = stageRef.current?.getRelativePointerPosition();
    if (!p) return;
    if (marquee) setMarquee({ ...marquee, x1: p.x, y1: p.y });
    if (draft) {
      // Shift: proporción 1:1 (o línea a 0/45/90°).
      let { x, y } = p;
      if (e.evt.shiftKey) {
        const dx = x - draft.x0;
        const dy = y - draft.y0;
        if (tool === "line") {
          const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
          const len = Math.hypot(dx, dy);
          x = draft.x0 + Math.cos(ang) * len;
          y = draft.y0 + Math.sin(ang) * len;
        } else {
          const m = Math.max(Math.abs(dx), Math.abs(dy));
          x = draft.x0 + Math.sign(dx || 1) * m;
          y = draft.y0 + Math.sign(dy || 1) * m;
        }
      }
      setDraft({ ...draft, x1: x, y1: y });
    }
  };

  /** Crea el elemento de la herramienta activa (clic = tamaño por defecto; arrastre = tamaño dibujado). */
  const finishDraft = (d: NonNullable<Marquee>) => {
    const s = store.getState();
    const dragged = Math.hypot(d.x1 - d.x0, d.y1 - d.y0) * view.scale > 4;
    const x = Math.min(d.x0, d.x1);
    const y = Math.min(d.y0, d.y1);
    const w = Math.abs(d.x1 - d.x0);
    const h = Math.abs(d.y1 - d.y0);
    const base = Math.round(Math.min(page.width, page.height) / 4);
    let el: Element;
    switch (tool) {
      case "text": {
        const fontSize = Math.max(16, Math.round(Math.min(page.width, page.height) / 18));
        el = dragged
          ? makeText(newId(), { x, y, width: Math.max(40, w), autoWidth: false, fontSize, text: "" })
          : makeText(newId(), { x: d.x0, y: d.y0 - fontSize / 2, fontSize, text: "" });
        break;
      }
      case "rect":
        el = dragged ? makeRect(newId(), { x, y, width: w, height: h }) : makeRect(newId(), { x: d.x0 - base / 2, y: d.y0 - base / 2, width: base, height: base });
        break;
      case "ellipse":
        el = dragged ? makeEllipse(newId(), { x, y, width: w, height: h }) : makeEllipse(newId(), { x: d.x0 - base / 2, y: d.y0 - base / 2, width: base, height: base });
        break;
      case "line":
        el = dragged
          ? makeLine(newId(), { x: d.x0, y: d.y0, points: [0, 0, d.x1 - d.x0, d.y1 - d.y0], strokeWidth: Math.max(2, Math.round(base / 40)) })
          : makeLine(newId(), { x: d.x0 - base, y: d.y0, points: [0, 0, base * 2, 0], strokeWidth: Math.max(2, Math.round(base / 40)) });
        break;
      default:
        return;
    }
    s.addElements([el]);
    if (el.type === "text") s.setEditingText(el.id);
  };

  const onStageMouseUp = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (draft) {
      setDraft(null);
      finishDraft(draft);
      return;
    }
    if (!marquee) return;
    const stage = stageRef.current;
    const box = {
      x: Math.min(marquee.x0, marquee.x1),
      y: Math.min(marquee.y0, marquee.y1),
      width: Math.abs(marquee.x1 - marquee.x0),
      height: Math.abs(marquee.y1 - marquee.y0),
    };
    setMarquee(null);
    if (!stage || box.width * view.scale < 3 || box.height * view.scale < 3) return;
    const content = stage.findOne<Konva.Group>("#content");
    const hits = (content?.getChildren() ?? [])
      .filter((n) => n.listening() && n.visible())
      .filter((n) => Konva.Util.haveIntersection(box, n.getClientRect({ relativeTo: content })))
      .map((n) => n.id());
    const s = store.getState();
    s.select(e.evt.shiftKey ? [...new Set([...s.selectedIds, ...hits])] : hits);
  };

  // ---------- zoom y paneo ----------

  const onWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const s = store.getState();
    if (e.evt.ctrlKey || e.evt.metaKey) {
      // Ctrl/⌘ + rueda, o pinch en trackpad (llega con ctrlKey).
      const pointer = stageRef.current?.getPointerPosition() ?? undefined;
      s.zoomBy(Math.exp(-e.evt.deltaY * 0.0075), pointer);
    } else {
      const dx = e.evt.shiftKey && !e.evt.deltaX ? e.evt.deltaY : e.evt.deltaX;
      const dy = e.evt.shiftKey && !e.evt.deltaX ? 0 : e.evt.deltaY;
      s.setView({ ...s.view, x: s.view.x - dx, y: s.view.y - dy });
    }
  };

  // ---------- transformación ----------

  const showLive = (text: string) => {
    const tr = trRef.current;
    if (!tr) return;
    const rect = tr.getClientRect();
    setLive({ text, x: rect.x + rect.width / 2, y: rect.y + rect.height + 10 });
  };

  const onTransform = () => {
    const tr = trRef.current;
    if (!tr) return;
    const anchor = anchorRef.current;
    // Texto con asa lateral: cambia el ancho en vivo en vez de deformar.
    if (anchor === "middle-left" || anchor === "middle-right") {
      tr.nodes().forEach((n) => {
        if (n instanceof Konva.Text) {
          n.width(Math.max(8, n.width() * n.scaleX()));
          n.scaleX(1);
        }
      });
    }
    if (anchor === "rotater") {
      const rot = Math.round(tr.rotation());
      showLive(`${((rot % 360) + 360) % 360}°`);
    } else {
      const nodes = tr.nodes();
      const rect = nodes.length === 1 ? null : tr.getClientRect({ relativeTo: stageRef.current?.findOne("#content") ?? undefined });
      const w = nodes.length === 1 ? nodes[0].width() * nodes[0].scaleX() : rect!.width;
      const h = nodes.length === 1 ? nodes[0].height() * nodes[0].scaleY() : rect!.height;
      showLive(`${Math.round(w)} × ${Math.round(h)}`);
    }
  };

  /**
   * Guías magnéticas al redimensionar: el asa que se arrastra se ajusta a los
   * bordes y centros cercanos (solo en los ejes que mueve esa asa). Sin efecto
   * al girar, con la selección girada, o con ⌘/Ctrl.
   */
  const snapAnchor = (oldPos: Konva.Vector2d, newPos: Konva.Vector2d, evt: MouseEvent | undefined) => {
    const tr = trRef.current;
    const content = stageRef.current?.findOne<Konva.Group>("#content");
    const anchor = tr?.getActiveAnchor();
    const clear = () => setGuides((g) => (g.v.length || g.h.length ? { v: [], h: [] } : g));
    if (!tr || !content || !anchor || anchor === "rotater" || Math.abs(tr.rotation() % 360) > 0.01 || evt?.metaKey || evt?.ctrlKey) {
      clear();
      return newPos;
    }
    if (!snapStops.current) collectSnapStops();
    const stops = snapStops.current;
    if (!stops) return newPos;
    const toPage = content.getAbsoluteTransform().copy().invert();
    const p = toPage.point(newPos);
    const threshold = 8 / store.getState().view.scale;
    const nearest = (value: number, list: number[]) => {
      let pick: number | null = null;
      for (const c of list) if (Math.abs(c - value) < threshold && (pick === null || Math.abs(c - value) < Math.abs(pick - value))) pick = c;
      return pick;
    };
    const gx = /left|right/.test(anchor) ? nearest(p.x, stops.v) : null;
    const gy = /top|bottom/.test(anchor) ? nearest(p.y, stops.h) : null;
    setGuides((g) => {
      const v = gx === null ? [] : [gx];
      const h = gy === null ? [] : [gy];
      return g.v[0] === v[0] && g.h[0] === h[0] && g.v.length === v.length && g.h.length === h.length ? g : { v, h };
    });
    if (gx === null && gy === null) return newPos;
    return content.getAbsoluteTransform().point({ x: gx ?? p.x, y: gy ?? p.y });
  };

  const onTransformEnd = () => {
    const tr = trRef.current;
    setLive(null);
    snapStops.current = null;
    setGuides({ v: [], h: [] });
    if (!tr) return;
    const s = store.getState();
    const patches = new Map<string, Element>();
    for (const node of tr.nodes()) {
      const el = findElement(s.doc.elements, node.id());
      if (el) patches.set(el.id, patchFromNode(el, node, anchorRef.current));
    }
    anchorRef.current = null;
    s.updateElements([...patches.keys()], (el) => patches.get(el.id) ?? {});
  };

  const cursor = panning ? "grab" : tool === "select" ? "default" : "crosshair";

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden"
      style={{ cursor }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(DND_TYPE) || e.dataTransfer.types.includes(DND_UPLOAD) || e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }
      }}
      onDrop={async (e) => {
        const stage = stageRef.current;
        if (!stage) return;
        e.preventDefault();
        // Coloca el elemento donde se soltó.
        stage.setPointersPositions(e.nativeEvent);
        const p = stage.getRelativePointerPosition() ?? undefined;
        const key = e.dataTransfer.getData(DND_TYPE) as InsertKey;
        if (key) return insertItem(store.getState(), key, p);
        const upload = e.dataTransfer.getData(DND_UPLOAD);
        if (upload) return placeImage({ ...store.getState(), replaceImageId: null }, JSON.parse(upload), p);
        // Archivos desde la computadora: se suben y se insertan donde se soltaron.
        const files = [...e.dataTransfer.files].filter((f) => ACCEPTED_IMAGES.includes(f.type));
        if (!files.length) return toast("Solo se pueden soltar imágenes PNG, JPG, WEBP o GIF.", "error");
        toast(files.length === 1 ? "Subiendo imagen…" : `Subiendo ${files.length} imágenes…`);
        for (const [i, file] of files.entries()) {
          try {
            const item = await uploadImage(file, store.getState().userId);
            const at = p ? { x: p.x + i * 30, y: p.y + i * 30 } : undefined;
            placeImage({ ...store.getState(), replaceImageId: null }, item, at);
          } catch (err) {
            toast(err instanceof Error ? err.message : "No se pudo subir la imagen.", "error");
          }
        }
      }}
    >
      {viewport.width > 0 && (
        <Stage
          ref={stageRef}
          width={viewport.width}
          height={viewport.height}
          scaleX={view.scale}
          scaleY={view.scale}
          x={view.x}
          y={view.y}
          draggable={panning}
          onDragEnd={(e) => {
            if (e.target === stageRef.current) store.getState().setView({ scale: view.scale, x: e.target.x(), y: e.target.y() });
          }}
          onWheel={onWheel}
          onMouseDown={onStageMouseDown}
          onTouchStart={onStageMouseDown}
          onMouseMove={onStageMouseMove}
          onTouchMove={onStageMouseMove}
          onMouseUp={onStageMouseUp}
          onTouchEnd={onStageMouseUp}
          onContextMenu={onContextMenu}
        >
          <Layer>
            {/* Página: sombra + fondo */}
            <Rect
              name="page-bg"
              x={0}
              y={0}
              width={page.width}
              height={page.height}
              fill={doc.background}
              shadowColor="#222423"
              shadowOpacity={0.18}
              shadowBlur={24 / view.scale}
              shadowOffsetY={6 / view.scale}
            />
            <Group id="content" clipX={0} clipY={0} clipWidth={page.width} clipHeight={page.height}>
              {doc.elements.map((el) => (
                <ElementNode
                  key={`${el.id}:${fontsVersion}`}
                  el={el}
                  draggable={!panning && tool === "select"}
                  handlers={handlers}
                  childHandlers={childHandlers}
                  selected={selectedSet}
                  editingId={editingId}
                />
              ))}
            </Group>
          </Layer>

          <Layer>
            <Transformer
              ref={trRef}
              rotateEnabled
              flipEnabled={false}
              ignoreStroke
              keepRatio={onlyText || onlyImage}
              enabledAnchors={
                onlyLine
                  ? ["middle-left", "middle-right"]
                  : onlyText
                    ? ["top-left", "top-right", "bottom-left", "bottom-right", "middle-left", "middle-right"]
                    : undefined
              }
              anchorSize={9}
              anchorCornerRadius={3}
              anchorStroke={ACCENT}
              anchorFill="#ffffff"
              borderStroke={ACCENT}
              borderStrokeWidth={1.5}
              rotateAnchorOffset={28}
              rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
              rotationSnapTolerance={4}
              boundBoxFunc={(oldBox, newBox) => (Math.abs(newBox.width) < 4 || Math.abs(newBox.height) < 4 ? oldBox : newBox)}
              onTransformStart={() => {
                anchorRef.current = trRef.current?.getActiveAnchor() ?? null;
                collectSnapStops();
              }}
              anchorDragBoundFunc={snapAnchor}
              onTransform={onTransform}
              onTransformEnd={onTransformEnd}
            />
            {draft && tool !== "line" && (
              <Rect
                x={Math.min(draft.x0, draft.x1)}
                y={Math.min(draft.y0, draft.y1)}
                width={Math.abs(draft.x1 - draft.x0)}
                height={Math.abs(draft.y1 - draft.y0)}
                cornerRadius={tool === "ellipse" ? 9999 : 0}
                stroke={ACCENT}
                strokeWidth={1.5 / view.scale}
                dash={[6 / view.scale, 4 / view.scale]}
                listening={false}
              />
            )}
            {draft && tool === "line" && (
              <Line points={[draft.x0, draft.y0, draft.x1, draft.y1]} stroke={ACCENT} strokeWidth={2 / view.scale} listening={false} />
            )}
            {guides.v.map((x) => (
              <Line key={`v${x}`} points={[x, -40 / view.scale, x, page.height + 40 / view.scale]} stroke="#ff3df2" strokeWidth={1 / view.scale} listening={false} />
            ))}
            {guides.h.map((y) => (
              <Line key={`h${y}`} points={[-40 / view.scale, y, page.width + 40 / view.scale, y]} stroke="#ff3df2" strokeWidth={1 / view.scale} listening={false} />
            ))}
            {marquee && (
              <Rect
                x={Math.min(marquee.x0, marquee.x1)}
                y={Math.min(marquee.y0, marquee.y1)}
                width={Math.abs(marquee.x1 - marquee.x0)}
                height={Math.abs(marquee.y1 - marquee.y0)}
                fill="rgba(92,138,253,0.08)"
                stroke={ACCENT}
                strokeWidth={1 / view.scale}
                listening={false}
              />
            )}
          </Layer>
        </Stage>
      )}

      {live && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-control bg-ink px-2 py-1 text-xs font-medium tabular-nums text-on-ink shadow-pop"
          style={{ left: live.x, top: live.y }}
        >
          {live.text}
        </div>
      )}
    </div>
  );
}
