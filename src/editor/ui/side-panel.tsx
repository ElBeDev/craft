"use client";

import { Layers, Palette, Shapes, Type, Upload, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { DND_TYPE, insertItem, type InsertKey } from "../insert";
import { useEditorStoreApi } from "../store";
import { BrandPanel } from "./brand-panel";
import { LayersPanel } from "./layers-panel";
import { UploadsPanel } from "./uploads-panel";

export type PanelKey = "text" | "elements" | "uploads" | "brand" | "layers";

const RAIL: { key: PanelKey; label: string; icon: ReactNode }[] = [
  { key: "text", label: "Texto", icon: <Type size={20} /> },
  { key: "elements", label: "Elementos", icon: <Shapes size={20} /> },
  { key: "uploads", label: "Subidas", icon: <Upload size={20} /> },
  { key: "brand", label: "Marca", icon: <Palette size={20} /> },
  { key: "layers", label: "Capas", icon: <Layers size={20} /> },
];

/** Riel de íconos + panel plegable (patrón de Canva/Polotno). */
export function SidePanel({ open, onOpen }: { open: PanelKey | null; onOpen: (k: PanelKey | null) => void }) {
  return (
    <div className="flex h-full shrink-0 gap-2.5">
      <nav aria-label="Paneles" className="surface flex w-[68px] flex-col items-center gap-1 py-2">
        {RAIL.map((r) => (
          <button
            key={r.key}
            type="button"
            aria-pressed={open === r.key}
            onClick={() => onOpen(open === r.key ? null : r.key)}
            className={cn(
              "flex w-14 flex-col items-center gap-1 rounded-control py-2 text-2xs font-medium transition",
              open === r.key ? "bg-ink text-on-ink" : "text-ink-soft hover:bg-surface-muted hover:text-ink",
            )}
          >
            {r.icon}
            {r.label}
          </button>
        ))}
      </nav>

      {open && (
        <section aria-label={RAIL.find((r) => r.key === open)?.label} className="surface flex w-[300px] flex-col overflow-hidden">
          <header className="flex h-12 shrink-0 items-center justify-between px-4">
            <h2 className="text-[15px] font-medium">{RAIL.find((r) => r.key === open)?.label}</h2>
            <button type="button" aria-label="Cerrar panel" onClick={() => onOpen(null)} className="flex size-8 items-center justify-center rounded-control text-ink-soft hover:bg-surface-muted">
              <X size={16} />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {open === "text" && <TextPanel />}
            {open === "elements" && <ElementsPanel />}
            {open === "uploads" && <UploadsPanel />}
            {open === "brand" && <BrandPanel />}
            {open === "layers" && <LayersPanel />}
          </div>
        </section>
      )}
    </div>
  );
}

/** Botón que inserta con clic (al centro) o arrastrando (donde se suelte). */
function InsertButton({ item, className, children, label }: { item: InsertKey; className?: string; children: ReactNode; label: string }) {
  const store = useEditorStoreApi();
  return (
    <button
      type="button"
      draggable
      aria-label={label}
      title={`${label} — clic para agregar o arrastra al lienzo`}
      onDragStart={(e) => {
        e.dataTransfer.setData(DND_TYPE, item);
        e.dataTransfer.effectAllowed = "copy";
      }}
      onClick={() => insertItem(store.getState(), item)}
      className={cn("w-full rounded-card bg-surface-muted text-left transition hover:bg-surface-sunken active:scale-[0.99]", className)}
    >
      {children}
    </button>
  );
}

function TextPanel() {
  return (
    <div className="flex flex-col gap-2">
      <p className="mb-1 text-xs text-ink-faint">Pulsa <kbd className="rounded bg-surface-sunken px-1 font-sans">T</kbd> y haz clic en el lienzo para escribir donde quieras.</p>
      <InsertButton item="heading" label="Agregar un título" className="px-4 py-3 text-[26px] font-bold leading-tight tracking-[-0.02em]">
        Agregar un título
      </InsertButton>
      <InsertButton item="subheading" label="Agregar un subtítulo" className="px-4 py-3 text-lg font-semibold">
        Agregar un subtítulo
      </InsertButton>
      <InsertButton item="body" label="Agregar texto de cuerpo" className="px-4 py-3 text-sm">
        Agregar texto de cuerpo
      </InsertButton>

      <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-ink-faint">Combinaciones</h3>
      <div className="grid grid-cols-2 gap-2">
        <InsertButton item="combo-sale" label="Combinación: oferta" className="flex aspect-square flex-col items-center justify-center p-2 text-center">
          <span className="text-2xl font-black leading-none text-orange">OFERTA</span>
          <span className="mt-1 text-[10px]">50% de descuento</span>
        </InsertButton>
        <InsertButton item="combo-event" label="Combinación: evento" className="flex aspect-square flex-col justify-center p-3">
          <span className="text-2xl font-bold uppercase leading-none tracking-tight">Sábado 14</span>
          <span className="mt-1 text-[10px] font-semibold text-blue">Música en vivo · 8 p.m.</span>
        </InsertButton>
        <InsertButton item="combo-quote" label="Combinación: cita" className="col-span-2 flex flex-col items-center p-4 text-center">
          <span className="font-serif text-base italic">“Diseñar es pensar con las manos.”</span>
          <span className="mt-1 text-[10px] font-semibold tracking-widest text-ink-soft">— ALGUIEN SABIO</span>
        </InsertButton>
      </div>
    </div>
  );
}

function ElementsPanel() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">Formas</h3>
        <div className="grid grid-cols-3 gap-2">
          <InsertButton item="rect" label="Rectángulo" className="flex aspect-square items-center justify-center">
            <span className="size-12 bg-blue" />
          </InsertButton>
          <InsertButton item="rounded" label="Rectángulo redondeado" className="flex aspect-square items-center justify-center">
            <span className="size-12 rounded-xl bg-green" />
          </InsertButton>
          <InsertButton item="circle" label="Círculo" className="flex aspect-square items-center justify-center">
            <span className="size-12 rounded-full bg-pink" />
          </InsertButton>
          <InsertButton item="ellipse" label="Elipse" className="flex aspect-square items-center justify-center">
            <span className="h-9 w-14 rounded-[50%] bg-orange" />
          </InsertButton>
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">Líneas</h3>
        <div className="grid grid-cols-3 gap-2">
          <InsertButton item="line" label="Línea" className="flex aspect-square items-center justify-center">
            <span className="h-1 w-12 rounded-full bg-ink" />
          </InsertButton>
          <InsertButton item="dashed" label="Línea punteada" className="flex aspect-square items-center justify-center">
            <span className="w-12 border-t-4 border-dashed border-ink" />
          </InsertButton>
        </div>
      </div>
      <p className="text-xs text-ink-faint">
        Atajos: <kbd className="rounded bg-surface-sunken px-1">R</kbd> rectángulo, <kbd className="rounded bg-surface-sunken px-1">O</kbd> elipse, <kbd className="rounded bg-surface-sunken px-1">L</kbd> línea. Arrastra en el lienzo para dibujar.
      </p>
    </div>
  );
}
