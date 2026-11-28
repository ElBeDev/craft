"use client";

import { ChevronRight, Circle, Eye, EyeOff, Folder, GripVertical, Image as ImageIcon, Lock, LockOpen, Minus, Square, Type } from "lucide-react";
import { useState, type DragEvent } from "react";
import { cn } from "@/lib/cn";
import { elementLabel, type Element } from "../model";
import { useEditor, useEditorStoreApi } from "../store";

const ICON: Record<Element["type"], typeof Type> = { text: Type, rect: Square, ellipse: Circle, line: Minus, image: ImageIcon, group: Folder };
const DRAG = "application/x-craft-layer";

/**
 * Panel de capas: arriba = frente. Clic selecciona (también lo bloqueado),
 * doble clic renombra, ojo y candado al pasar el cursor, arrastrar reordena
 * (primer nivel) y los grupos se despliegan.
 */
export function LayersPanel() {
  const store = useEditorStoreApi();
  const elements = useEditor((s) => s.doc.elements);
  const selectedIds = useEditor((s) => s.selectedIds);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [drop, setDrop] = useState<{ index: number } | null>(null);

  if (!elements.length) return <p className="text-sm text-ink-faint">Todavía no hay elementos en el diseño.</p>;

  // Fila visual i (de arriba a abajo) = índice del modelo elements.length - 1 - i.
  const list = [...elements].reverse();

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData(DRAG);
    if (id && drop) {
      const from = elements.findIndex((el) => el.id === id);
      // drop.index = posición visual de inserción (0 = arriba del todo).
      let to = elements.length - drop.index;
      if (from < to) to -= 1;
      store.getState().moveLayer(id, to);
    }
    setDrop(null);
  };

  return (
    <ul className="flex flex-col" onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDrop(null)} onDrop={onDrop}>
      {list.map((el, i) => (
        <li
          key={el.id}
          className="relative"
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes(DRAG)) return;
            e.preventDefault();
            const r = e.currentTarget.getBoundingClientRect();
            setDrop({ index: e.clientY < r.top + r.height / 2 ? i : i + 1 });
          }}
        >
          {drop?.index === i && <span aria-hidden className="absolute -top-px left-0 right-0 h-0.5 rounded bg-blue" />}
          <Row
            el={el}
            depth={0}
            selectedIds={selectedIds}
            expanded={open.has(el.id)}
            onToggle={() => setOpen((o) => new Set(o.has(el.id) ? [...o].filter((x) => x !== el.id) : [...o, el.id]))}
            draggable
          />
          {el.type === "group" && open.has(el.id) && (
            <ul>
              {[...el.children].reverse().map((c) => (
                <li key={c.id}>
                  <Row el={c} depth={1} selectedIds={selectedIds} />
                </li>
              ))}
            </ul>
          )}
          {drop?.index === list.length && i === list.length - 1 && <span aria-hidden className="absolute -bottom-px left-0 right-0 h-0.5 rounded bg-blue" />}
        </li>
      ))}
    </ul>
  );
}

function Row({
  el,
  depth,
  selectedIds,
  expanded,
  onToggle,
  draggable,
}: {
  el: Element;
  depth: number;
  selectedIds: string[];
  expanded?: boolean;
  onToggle?: () => void;
  draggable?: boolean;
}) {
  const store = useEditorStoreApi();
  const [renaming, setRenaming] = useState(false);
  const selected = selectedIds.includes(el.id);
  const Icon = ICON[el.type];
  const iconBtn = "flex size-7 shrink-0 items-center justify-center rounded-control hover:bg-surface-sunken";

  return (
    <div
      draggable={draggable && !renaming}
      onDragStart={(e) => {
        e.dataTransfer.setData(DRAG, el.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className={cn(
        "group flex h-9 items-center gap-1 rounded-control pr-1 text-sm",
        selected ? "bg-blue/15" : "hover:bg-surface-muted",
        el.hidden && "text-ink-faint",
      )}
      style={{ paddingLeft: 4 + depth * 18 }}
    >
      {draggable ? (
        <GripVertical size={14} className="shrink-0 cursor-grab text-ink-faint opacity-0 group-hover:opacity-100" aria-hidden />
      ) : (
        <span className="w-3.5 shrink-0" />
      )}
      {el.type === "group" ? (
        <button type="button" aria-label={expanded ? "Contraer grupo" : "Expandir grupo"} onClick={onToggle} className="flex size-5 shrink-0 items-center justify-center text-ink-soft">
          <ChevronRight size={14} className={cn("transition", expanded && "rotate-90")} />
        </button>
      ) : (
        <Icon size={14} className="mx-[3px] shrink-0 text-ink-soft" aria-hidden />
      )}

      {renaming ? (
        <input
          autoFocus
          defaultValue={el.name ?? elementLabel(el)}
          aria-label="Nombre de la capa"
          onFocus={(e) => e.currentTarget.select()}
          onBlur={(e) => {
            store.getState().rename(el.id, e.currentTarget.value);
            setRenaming(false);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") setRenaming(false);
          }}
          className="h-7 min-w-0 flex-1 rounded-control border border-ink bg-surface px-1.5 text-sm focus:outline-none"
        />
      ) : (
        <button
          type="button"
          className="min-w-0 flex-1 truncate px-1 text-left"
          title="Doble clic para renombrar"
          onClick={(e) => {
            // Desde el panel sí se puede seleccionar lo bloqueado u oculto.
            const s = store.getState();
            if (e.shiftKey) store.setState({ selectedIds: s.selectedIds.includes(el.id) ? s.selectedIds.filter((x) => x !== el.id) : [...s.selectedIds, el.id] });
            else store.setState({ selectedIds: [el.id] });
          }}
          onDoubleClick={() => setRenaming(true)}
        >
          {elementLabel(el)}
        </button>
      )}

      <button
        type="button"
        aria-label={el.hidden ? "Mostrar" : "Ocultar"}
        onClick={() => store.getState().updateElements([el.id], (e) => ({ hidden: !e.hidden }))}
        className={cn(iconBtn, !el.hidden && "opacity-0 focus:opacity-100 group-hover:opacity-100")}
      >
        {el.hidden ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
      <button
        type="button"
        aria-label={el.locked ? "Desbloquear" : "Bloquear"}
        onClick={() => store.getState().updateElements([el.id], (e) => ({ locked: !e.locked }))}
        className={cn(iconBtn, !el.locked && "opacity-0 focus:opacity-100 group-hover:opacity-100")}
      >
        {el.locked ? <Lock size={14} /> : <LockOpen size={14} />}
      </button>
    </div>
  );
}
