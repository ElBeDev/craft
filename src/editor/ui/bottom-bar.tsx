"use client";

import { Circle, Hand, Keyboard, Minus, MousePointer2, Plus, Scan, Slash, Square, Type } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useEditor, useEditorStoreApi, type Tool } from "../store";

const TOOLS: { tool: Tool; label: string; key: string; icon: ReactNode }[] = [
  { tool: "select", label: "Mover", key: "V", icon: <MousePointer2 size={17} /> },
  { tool: "hand", label: "Mano", key: "H", icon: <Hand size={17} /> },
  { tool: "text", label: "Texto", key: "T", icon: <Type size={17} /> },
  { tool: "rect", label: "Rectángulo", key: "R", icon: <Square size={17} /> },
  { tool: "ellipse", label: "Elipse", key: "O", icon: <Circle size={17} /> },
  { tool: "line", label: "Línea", key: "L", icon: <Slash size={17} /> },
];

const btn = "flex h-8 min-w-8 items-center justify-center rounded-control px-1.5 text-ink-soft transition hover:bg-surface-muted hover:text-ink";

/** Herramientas al centro y zoom a la derecha, abajo del lienzo. */
export function BottomBar({ onShowHelp }: { onShowHelp: () => void }) {
  const store = useEditorStoreApi();
  const tool = useEditor((s) => s.tool);
  const scale = useEditor((s) => s.view.scale);

  return (
    <>
      <div role="toolbar" aria-label="Herramientas" className="surface absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 p-1">
        {TOOLS.map((t) => (
          <button
            key={t.tool}
            type="button"
            aria-label={`${t.label} (${t.key})`}
            title={`${t.label} (${t.key})`}
            aria-pressed={tool === t.tool}
            onClick={() => store.getState().setTool(t.tool)}
            className={cn(btn, "size-9", tool === t.tool && "bg-ink text-on-ink hover:bg-ink hover:text-on-ink")}
          >
            {t.icon}
          </button>
        ))}
      </div>

      <div className="surface absolute bottom-2.5 right-2.5 z-10 flex items-center gap-0.5 p-1">
        <button type="button" className={btn} aria-label="Alejar (⌘−)" title="Alejar (⌘−)" onClick={() => store.getState().zoomBy(0.8)}>
          <Minus size={15} />
        </button>
        <ZoomInput scale={scale} onCommit={(pct) => store.getState().zoomTo(pct / 100)} />
        <button type="button" className={btn} aria-label="Acercar (⌘+)" title="Acercar (⌘+)" onClick={() => store.getState().zoomBy(1.25)}>
          <Plus size={15} />
        </button>
        <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
        <button type="button" className={btn} aria-label="Ajustar a la pantalla (⇧1)" title="Ajustar a la pantalla (⇧1)" onClick={() => store.getState().fitToScreen()}>
          <Scan size={15} />
        </button>
        <button type="button" className={btn} aria-label="Atajos de teclado (?)" title="Atajos de teclado (?)" onClick={onShowHelp}>
          <Keyboard size={15} />
        </button>
      </div>
    </>
  );
}

/** Porcentaje de zoom editable (como en Kittl/Figma). */
function ZoomInput({ scale, onCommit }: { scale: number; onCommit: (pct: number) => void }) {
  const pct = Math.round(scale * 100);
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      aria-label="Zoom en porcentaje"
      value={draft ?? `${pct} %`}
      onFocus={(e) => {
        setDraft(String(pct));
        requestAnimationFrame(() => e.target.select());
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const n = parseFloat(draft ?? "");
        if (Number.isFinite(n) && n > 0) onCommit(n);
        setDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(null);
          e.currentTarget.blur();
        }
      }}
      className="h-8 w-16 rounded-control bg-transparent text-center text-xs font-medium tabular-nums hover:bg-surface-muted focus:bg-surface-muted focus:outline-none"
    />
  );
}
