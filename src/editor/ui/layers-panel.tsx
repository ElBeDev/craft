"use client";

import { Eye, EyeOff, Lock, LockOpen } from "lucide-react";
import { cn } from "@/lib/cn";
import { elementLabel, TYPE_LABEL } from "../model";
import { useEditor, useEditorStoreApi } from "../store";

/**
 * Panel de capas (versión inicial): lista de arriba (frente) hacia abajo
 * (fondo), seleccionar, ocultar y bloquear. Reordenar arrastrando, renombrar y
 * grupos llegan en la etapa 4D.
 */
export function LayersPanel() {
  const store = useEditorStoreApi();
  const elements = useEditor((s) => s.doc.elements);
  const selectedIds = useEditor((s) => s.selectedIds);
  const list = [...elements].reverse();

  if (!list.length) return <p className="text-sm text-ink-faint">Todavía no hay elementos en el diseño.</p>;

  return (
    <ul className="flex flex-col gap-1">
      {list.map((el) => {
        const selected = selectedIds.includes(el.id);
        return (
          <li key={el.id}>
            <div
              className={cn(
                "group flex h-10 items-center gap-2 rounded-control px-2 text-sm",
                selected ? "bg-blue/15" : "hover:bg-surface-muted",
                el.hidden && "text-ink-faint",
              )}
            >
              <button
                type="button"
                className="min-w-0 flex-1 truncate text-left"
                onClick={(e) => {
                  // Desde el panel sí se puede seleccionar lo bloqueado u oculto.
                  const s = store.getState();
                  if (e.shiftKey) s.toggleSelect(el.id);
                  else store.setState({ selectedIds: [el.id] });
                }}
              >
                <span className="truncate">{elementLabel(el)}</span>
                <span className="ml-1.5 text-2xs text-ink-faint">{TYPE_LABEL[el.type]}</span>
              </button>
              <button
                type="button"
                aria-label={el.hidden ? "Mostrar" : "Ocultar"}
                onClick={() => store.getState().updateElements([el.id], (e) => ({ hidden: !e.hidden }))}
                className={cn("flex size-7 items-center justify-center rounded-control hover:bg-surface-sunken", !el.hidden && "opacity-0 group-hover:opacity-100 focus:opacity-100")}
              >
                {el.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <button
                type="button"
                aria-label={el.locked ? "Desbloquear" : "Bloquear"}
                onClick={() => store.getState().updateElements([el.id], (e) => ({ locked: !e.locked }))}
                className={cn("flex size-7 items-center justify-center rounded-control hover:bg-surface-sunken", !el.locked && "opacity-0 group-hover:opacity-100 focus:opacity-100")}
              >
                {el.locked ? <Lock size={15} /> : <LockOpen size={15} />}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
