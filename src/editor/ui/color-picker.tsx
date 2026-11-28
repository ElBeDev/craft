"use client";

import { HexColorInput, HexColorPicker } from "react-colorful";
import { useMemo, useSyncExternalStore } from "react";
import { Popover } from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { documentColors } from "../model";
import { useEditor } from "../store";

// Colores recientes compartidos por todo el editor (y guardados en este navegador).
const RECENT_KEY = "craft:recent-colors";
let recent: string[] = (() => {
  try {
    return typeof window !== "undefined" ? (JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as string[]).slice(0, 8) : [];
  } catch {
    return [];
  }
})();
const listeners = new Set<() => void>();
function pushRecent(c: string) {
  recent = [c, ...recent.filter((x) => x !== c)].slice(0, 8);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {}
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const EMPTY: string[] = [];

const BASICS = ["#222423", "#ffffff", "#dad1c3", "#f7a4d4", "#5c8afd", "#79fba1", "#ff6a4d", "#ffd84d"];

export function Swatch({ color, className }: { color: string; className?: string }) {
  return (
    <span
      className={cn("block size-6 rounded-full border border-black/10", className)}
      style={
        color === "transparent"
          ? { background: "linear-gradient(135deg, #fff 45%, #d63a1f 45%, #d63a1f 55%, #fff 55%)" }
          : { background: color }
      }
    />
  );
}

/**
 * Selector de color: muestra, recientes, colores del documento y básicos.
 * `onChange` se llama en vivo; el historial agrupa los cambios con `mergeKey`.
 */
export function ColorPicker({
  label,
  value,
  onChange,
  allowNone,
  icon,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
  allowNone?: boolean;
  icon?: React.ReactNode;
}) {
  const recentColors = useSyncExternalStore(subscribe, () => recent, () => EMPTY);
  // Seleccionar el documento (referencia estable) y derivar aquí: un selector
  // que devuelve un arreglo nuevo en cada render provoca un ciclo infinito.
  const doc = useEditor((s) => s.doc);
  const docColors = useMemo(() => documentColors(doc), [doc]);
  const brandColors = useEditor((s) => s.brand.colors);
  const hex = value === "transparent" ? "#ffffff" : value;
  const pick = (c: string) => {
    onChange(c);
    if (c !== "transparent") pushRecent(c.toLowerCase());
  };


  return (
    <Popover
      label={label}
      triggerClassName="flex h-8 items-center gap-1 rounded-control px-1.5 hover:bg-surface-muted"
      className="w-[244px]"
      trigger={
        <>
          {icon}
          <Swatch color={value} />
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <HexColorPicker
          color={hex}
          // Mientras se arrastra en el selector, solo cambia el valor (sin registrar recientes).
          onChange={(c) => onChange(c)}
          onMouseUp={() => pushRecent(hex.toLowerCase())}
          style={{ width: "100%", height: 150 }}
        />
        <div className="flex items-center gap-2">
          <span className="text-xs text-ink-faint">HEX</span>
          <HexColorInput
            color={hex}
            onChange={(c) => pick(c)}
            prefixed
            className="h-8 min-w-0 flex-1 rounded-control border border-line bg-surface-muted px-2 font-mono text-sm uppercase focus:border-ink focus:bg-surface focus:outline-none"
          />
          {allowNone && (
            <button type="button" onClick={() => pick("transparent")} className="h-8 rounded-control px-2 text-xs font-medium hover:bg-surface-muted">
              Sin color
            </button>
          )}
        </div>
        <Row title="Mi marca" colors={brandColors.map((c) => c.hex)} value={value} onPick={pick} />
        <Row title="Recientes" colors={recentColors} value={value} onPick={pick} />
        <Row title="En este diseño" colors={docColors.filter((c) => c !== "transparent").slice(0, 16)} value={value} onPick={pick} />
        <Row title="Básicos" colors={BASICS} value={value} onPick={pick} />
      </div>
    </Popover>
  );
}

function Row({ title, colors, value, onPick }: { title: string; colors: string[]; value: string; onPick: (c: string) => void }) {
  if (!colors.length) return null;
  return (
    <div>
      <p className="mb-1.5 text-2xs font-semibold uppercase tracking-wider text-ink-faint">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((c) => (
          <button key={c} type="button" aria-label={c} title={c} onClick={() => onPick(c)} className="rounded-full ring-blue ring-offset-1 focus-visible:ring-2">
            <Swatch color={c} className={cn("size-7", c.toLowerCase() === value.toLowerCase() && "ring-2 ring-ink ring-offset-1")} />
          </button>
        ))}
      </div>
    </div>
  );
}
