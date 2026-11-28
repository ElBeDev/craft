"use client";

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowUpToLine,
  Blend,
  Bold,
  ChevronDown,
  ChevronUp,
  Copy,
  Italic,
  Layers2,
  Lock,
  Minus,
  PanelRight,
  Plus,
  SquareRoundCorner,
  Trash2,
  Underline,
  Spline,
  BetweenHorizontalStart,
  Crop,
  Eraser,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { Popover } from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { FONTS } from "../fonts";
import { findElement, NO_FILTERS, type Element, type ImageEl, type TextEl } from "../model";
import { CropDialog } from "./crop-dialog";
import { RemoveBgDialog } from "./remove-bg-dialog";
import { useEditor, useEditorStoreApi } from "../store";
import { ColorPicker } from "./color-picker";

const iconBtn = "flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-control px-1.5 text-ink-soft transition hover:bg-surface-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-on-ink";
const Sep = () => <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />;

/**
 * Barra contextual fija sobre el lienzo (patrón Canva): cambia según la
 * selección y nunca tapa el diseño.
 */
export function ContextToolbar({
  positionOpen,
  onTogglePosition,
  onOpenUploads,
}: {
  positionOpen: boolean;
  onTogglePosition: () => void;
  onOpenUploads: () => void;
}) {
  const store = useEditorStoreApi();
  const selectedIds = useEditor((s) => s.selectedIds);
  const doc = useEditor((s) => s.doc);
  const editing = useEditor((s) => !!s.editingTextId);
  const selected = selectedIds.map((id) => findElement(doc.elements, id)).filter((e): e is Element => !!e);

  const update = (patch: (e: Element) => Partial<Element>, key?: string) =>
    store.getState().updateElements(selectedIds, patch, key ? { mergeKey: `${key}:${selectedIds.join(",")}` } : undefined);
  const set = (patch: Partial<Element>, key?: string) => update(() => patch, key);

  const texts = selected.filter((e): e is TextEl => e.type === "text");
  const allText = selected.length > 0 && texts.length === selected.length;
  const fillable = selected.filter((e) => e.type === "rect" || e.type === "ellipse" || e.type === "text");
  const strokable = selected.filter((e) => e.type === "rect" || e.type === "ellipse" || e.type === "line");
  const first = selected[0];
  const cropId = useEditor((s) => s.cropImageId);
  const cropEl = cropId ? (findElement(doc.elements, cropId) as ImageEl | undefined) : undefined;

  return (
    <div
      role="toolbar"
      aria-label="Propiedades"
      className="surface absolute left-1/2 top-2.5 z-10 flex h-12 max-w-[calc(100%-20px)] -translate-x-1/2 items-center gap-0.5 overflow-x-auto px-1.5"
    >
      {selected.length === 0 ? (
        <>
          <span className="px-2 text-xs font-medium text-ink-soft">Fondo</span>
          <ColorPicker label="Color de fondo" value={doc.background} onChange={(c) => store.getState().setBackground(c, { mergeKey: "background" })} />
          <Sep />
          <span className="px-2 text-xs text-ink-faint">Selecciona algo para editarlo</span>
        </>
      ) : (
        <>
          {allText && <TextControls texts={texts} set={set} update={update} />}

          {selected.length === 1 && first.type === "image" && (
            <ImageControls
              el={first}
              set={set}
              onCrop={() => store.setState({ cropImageId: first.id })}
              onReplace={() => {
                store.setState({ replaceImageId: first.id });
                onOpenUploads();
              }}
            />
          )}

          {fillable.length > 0 && !allText && (
            <ColorPicker label="Relleno" value={"fill" in fillable[0] ? fillable[0].fill : "#000000"} allowNone onChange={(c) => set({ fill: c } as Partial<Element>, "fill")} />
          )}

          {strokable.length > 0 && (
            <StrokeControls el={strokable[0]} set={set} lineOnly={strokable.every((e) => e.type === "line")} />
          )}

          {selected.length === 1 && first.type === "rect" && (
            <Popover label="Esquinas redondeadas" triggerClassName={iconBtn} trigger={<SquareRoundCorner size={17} />} className="w-60">
              <Slider label="Radio" min={0} max={Math.round(Math.min(first.width, first.height) / 2)} value={first.cornerRadius} onChange={(v) => set({ cornerRadius: v } as Partial<Element>, "radius")} />
            </Popover>
          )}

          {(allText || fillable.length > 0 || strokable.length > 0 || (selected.length === 1 && first.type === "image")) && <Sep />}
          <Popover label="Transparencia" triggerClassName={iconBtn} trigger={<Blend size={17} />} className="w-60">
            <Slider label="Opacidad" min={0} max={100} suffix="%" value={Math.round((first?.opacity ?? 1) * 100)} onChange={(v) => set({ opacity: v / 100 }, "opacity")} />
          </Popover>
          <Popover label="Orden" triggerClassName={iconBtn} trigger={<Layers2 size={17} />} className="w-56 p-1.5">
            <MenuItem icon={<ArrowUpToLine size={15} />} label="Traer al frente" keys="⌥⌘]" onClick={() => store.getState().reorder("front")} />
            <MenuItem icon={<ChevronUp size={15} />} label="Subir un nivel" keys="⌘]" onClick={() => store.getState().reorder("forward")} />
            <MenuItem icon={<ChevronDown size={15} />} label="Bajar un nivel" keys="⌘[" onClick={() => store.getState().reorder("backward")} />
            <MenuItem icon={<ArrowDownToLine size={15} />} label="Enviar al fondo" keys="⌥⌘[" onClick={() => store.getState().reorder("back")} />
          </Popover>
          <button type="button" className={iconBtn} aria-label="Duplicar (⌘D)" title="Duplicar (⌘D)" onClick={() => store.getState().duplicateSelected()}>
            <Copy size={17} />
          </button>
          <button type="button" className={iconBtn} aria-label="Bloquear (⇧⌘L)" title="Bloquear (⇧⌘L)" onClick={() => store.getState().toggleLock()}>
            <Lock size={17} />
          </button>
          <button type="button" className={cn(iconBtn, "hover:text-danger")} aria-label="Eliminar (⌫)" title="Eliminar (⌫)" onClick={() => store.getState().deleteSelected()}>
            <Trash2 size={17} />
          </button>
        </>
      )}
      <Sep />
      <button
        type="button"
        className={cn(iconBtn, "px-2 text-xs font-medium")}
        aria-pressed={positionOpen}
        onClick={onTogglePosition}
        disabled={editing}
      >
        <PanelRight size={16} /> Posición
      </button>
      {cropEl?.type === "image" && <CropDialog el={cropEl} open onClose={() => store.setState({ cropImageId: null })} />}
    </div>
  );
}

function ImageControls({ el, set, onCrop, onReplace }: { el: ImageEl; set: (patch: Partial<Element>, key?: string) => void; onCrop: () => void; onReplace: () => void }) {
  const [removing, setRemoving] = useState(false);
  const closeRemove = useCallback(() => setRemoving(false), []);
  const f = el.filters ?? NO_FILTERS;
  const setF = (patch: Partial<typeof f>, key: string) => set({ filters: { ...f, ...patch } } as Partial<Element>, key);
  const touched = JSON.stringify(f) !== JSON.stringify(NO_FILTERS);
  return (
    <>
      <button type="button" className={cn(iconBtn, "px-2 text-xs font-medium")} onClick={onCrop} title="Recortar (doble clic en la imagen)">
        <Crop size={16} /> Recortar
      </button>
      <button type="button" className={cn(iconBtn, "px-2 text-xs font-medium")} onClick={() => setRemoving(true)} title="Quitar fondo (en tu navegador)">
        <Eraser size={15} /> Quitar fondo
      </button>
      {removing && <RemoveBgDialog el={el} onClose={closeRemove} />}
      <button type="button" className={cn(iconBtn, "px-2 text-xs font-medium")} onClick={onReplace} title="Reemplazar desde Subidas">
        <RefreshCw size={15} /> Reemplazar
      </button>
      <Popover label="Ajustes de imagen" triggerClassName={cn(iconBtn, "px-2 text-xs font-medium", touched && "text-blue")} trigger={<><SlidersHorizontal size={16} /> Ajustes</>} className="w-64">
        <div className="flex flex-col gap-4">
          <Slider label="Brillo" min={-100} max={100} value={f.brightness} onChange={(v) => setF({ brightness: v }, "brightness")} />
          <Slider label="Contraste" min={-100} max={100} value={f.contrast} onChange={(v) => setF({ contrast: v }, "contrast")} />
          <Slider label="Saturación" min={-100} max={100} value={f.saturation} onChange={(v) => setF({ saturation: v }, "saturation")} />
          <Slider label="Desenfoque" min={0} max={40} value={f.blur} onChange={(v) => setF({ blur: v }, "blur")} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.grayscale} onChange={(e) => setF({ grayscale: e.target.checked }, "grayscale")} className="size-4 accent-ink" />
            Blanco y negro
          </label>
          <button type="button" disabled={!touched} onClick={() => set({ filters: NO_FILTERS } as Partial<Element>)} className="h-8 rounded-control bg-surface-muted text-sm font-medium hover:bg-surface-sunken disabled:opacity-40">
            Restablecer
          </button>
        </div>
      </Popover>
    </>
  );
}

function TextControls({
  texts,
  set,
  update,
}: {
  texts: TextEl[];
  set: (patch: Partial<Element>, key?: string) => void;
  update: (patch: (e: Element) => Partial<Element>, key?: string) => void;
}) {
  const t = texts[0];
  const bold = t.fontWeight >= 600;
  const nextAlign = t.align === "left" ? "center" : t.align === "center" ? "right" : "left";
  const AlignIcon = t.align === "left" ? AlignLeft : t.align === "center" ? AlignCenter : AlignRight;
  const bump = (d: number) => update((e) => (e.type === "text" ? { fontSize: Math.max(1, Math.round(e.fontSize + d)) } : {}), "fontsize");

  return (
    <>
      <label className="sr-only" htmlFor="font-family">Fuente</label>
      <select
        id="font-family"
        value={t.fontFamily}
        onChange={(e) => set({ fontFamily: e.target.value } as Partial<Element>)}
        className="h-8 w-40 shrink-0 rounded-control border border-line bg-surface px-2 text-sm hover:bg-surface-muted focus:border-ink focus:outline-none"
        style={{ fontFamily: `"${t.fontFamily}"` }}
      >
        {(FONTS as readonly string[]).includes(t.fontFamily) ? null : <option value={t.fontFamily}>{t.fontFamily}</option>}
        {FONTS.map((f) => (
          <option key={f} value={f}>{f}</option>
        ))}
      </select>
      <div className="ml-1 flex h-8 shrink-0 items-center rounded-control border border-line">
        <button type="button" className="flex h-full w-7 items-center justify-center text-ink-soft hover:text-ink" aria-label="Reducir tamaño (⇧⌘,)" onClick={() => bump(-1)}>
          <Minus size={14} />
        </button>
        <NumberInput
          label="Tamaño de fuente"
          value={Math.round(t.fontSize * 10) / 10}
          min={1}
          max={2000}
          onCommit={(v) => set({ fontSize: v } as Partial<Element>)}
          className="w-11 text-center"
        />
        <button type="button" className="flex h-full w-7 items-center justify-center text-ink-soft hover:text-ink" aria-label="Aumentar tamaño (⇧⌘.)" onClick={() => bump(1)}>
          <Plus size={14} />
        </button>
      </div>
      <ColorPicker label="Color del texto" value={t.fill} onChange={(c) => set({ fill: c } as Partial<Element>, "fill")} icon={<span className="text-sm font-bold">A</span>} />
      <Sep />
      <button type="button" className={iconBtn} aria-pressed={bold} aria-label="Negrita" title="Negrita" onClick={() => set({ fontWeight: bold ? 400 : 700 } as Partial<Element>)}>
        <Bold size={17} />
      </button>
      <button type="button" className={iconBtn} aria-pressed={t.italic} aria-label="Cursiva" title="Cursiva" onClick={() => set({ italic: !t.italic } as Partial<Element>)}>
        <Italic size={17} />
      </button>
      <button type="button" className={iconBtn} aria-pressed={t.underline} aria-label="Subrayado" title="Subrayado" onClick={() => set({ underline: !t.underline } as Partial<Element>)}>
        <Underline size={17} />
      </button>
      <button type="button" className={cn(iconBtn, "text-xs font-semibold")} aria-pressed={t.uppercase} aria-label="Mayúsculas" title="Mayúsculas" onClick={() => set({ uppercase: !t.uppercase } as Partial<Element>)}>
        aA
      </button>
      <button type="button" className={iconBtn} aria-label={`Alineación: ${t.align}`} title="Alineación" onClick={() => set({ align: nextAlign } as Partial<Element>)}>
        <AlignIcon size={17} />
      </button>
      <Popover label="Espaciado" triggerClassName={iconBtn} trigger={<BetweenHorizontalStart size={17} />} className="w-64">
        <div className="flex flex-col gap-4">
          <Slider label="Espaciado entre letras" min={-20} max={100} value={t.letterSpacing} onChange={(v) => set({ letterSpacing: v } as Partial<Element>, "letterspacing")} />
          <Slider label="Interlineado" min={0.6} max={3} step={0.05} value={t.lineHeight} onChange={(v) => set({ lineHeight: v } as Partial<Element>, "lineheight")} />
        </div>
      </Popover>
    </>
  );
}

function StrokeControls({ el, set, lineOnly }: { el: Element; set: (patch: Partial<Element>, key?: string) => void; lineOnly: boolean }) {
  if (!("stroke" in el)) return null;
  return (
    <>
      <ColorPicker
        label={lineOnly ? "Color de la línea" : "Color del borde"}
        value={el.stroke}
        allowNone={!lineOnly}
        onChange={(c) => set({ stroke: c, ...(!lineOnly && c !== "transparent" && el.strokeWidth === 0 ? { strokeWidth: 4 } : {}) } as Partial<Element>, "stroke")}
        icon={lineOnly ? undefined : <span className="text-2xs font-medium text-ink-soft">Borde</span>}
      />
      <Popover label="Grosor" triggerClassName={iconBtn} trigger={<Spline size={17} />} className="w-60">
        <div className="flex flex-col gap-3">
          <Slider label="Grosor" min={0} max={80} value={el.strokeWidth} onChange={(v) => set({ strokeWidth: v } as Partial<Element>, "strokewidth")} />
          {el.type === "line" && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={el.dash} onChange={(e) => set({ dash: e.target.checked } as Partial<Element>)} className="size-4 accent-ink" />
              Línea punteada
            </label>
          )}
        </div>
      </Popover>
    </>
  );
}

function MenuItem({ icon, label, keys, onClick }: { icon: ReactNode; label: string; keys?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-left text-sm hover:bg-surface-muted">
      <span className="text-ink-soft">{icon}</span>
      <span className="flex-1">{label}</span>
      {keys && <span className="font-mono text-2xs text-ink-faint">{keys}</span>}
    </button>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-center justify-between text-xs text-ink-soft">
        {label}
        <span className="font-mono tabular-nums text-ink">
          {Math.round(value * 100) / 100}
          {suffix}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-ink" />
    </label>
  );
}

/** Campo numérico que confirma al salir o con Enter; ↑/↓ suman 1 (⇧ = 10). */
export function NumberInput({
  label,
  value,
  onCommit,
  min = -100000,
  max = 100000,
  className,
}: {
  label: string;
  value: number;
  onCommit: (v: number) => void;
  min?: number;
  max?: number;
  className?: string;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <input
      key={value}
      aria-label={label}
      defaultValue={String(value)}
      inputMode="decimal"
      onBlur={(e) => {
        const n = parseFloat(e.target.value);
        if (Number.isFinite(n) && n !== value) onCommit(clamp(Math.round(n * 100) / 100));
        else e.target.value = String(value);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          e.currentTarget.value = String(value);
          e.currentTarget.blur();
        }
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          const d = (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1);
          onCommit(clamp(Math.round((value + d) * 100) / 100));
        }
      }}
      className={cn("h-full min-w-0 bg-transparent text-sm tabular-nums focus:outline-none", className)}
    />
  );
}
