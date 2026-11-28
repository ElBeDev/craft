"use client";

import { Scaling } from "lucide-react";
import { useState, useTransition } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { accentBg } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { CUSTOM_LIMITS, FORMATS, fitBox, type PresetKind } from "@/lib/formats";
import { resizeDesignTo, saveDesignContent } from "@/server/design-actions";
import { useEditor, useEditorStoreApi } from "../store";

const PRESETS = Object.entries(FORMATS) as [PresetKind, (typeof FORMATS)[PresetKind]][];

/** "Cambiar tamaño": pasa el diseño a otro formato reacomodando los elementos. */
export function ResizeButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClasses({ variant: "ghost", size: "sm", className: "hidden md:inline-flex" })}
        title="Cambiar tamaño (pasar a otro formato)"
        aria-label="Cambiar tamaño"
      >
        <Scaling size={15} />
        <span className="hidden 2xl:inline">Cambiar tamaño</span>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Cambiar tamaño" description="Los elementos se reacomodan solos para el nuevo formato." className="w-[min(600px,calc(100vw-24px))]">
        {open && <ResizeForm onDone={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}

function ResizeForm({ onDone }: { onDone: () => void }) {
  const store = useEditorStoreApi();
  const current = useEditor((s) => s.page);
  const [kind, setKind] = useState<PresetKind | "custom">(() => PRESETS.find(([, f]) => f.width !== current.width || f.height !== current.height)![0]);
  const [custom, setCustom] = useState({ width: current.width, height: current.height });
  const [mode, setMode] = useState<"copy" | "replace">("copy");
  const [pending, startTransition] = useTransition();

  const target = kind === "custom" ? custom : FORMATS[kind];
  const same = target.width === current.width && target.height === current.height;

  function run() {
    startTransition(async () => {
      const s = store.getState();
      // 1) Guarda lo último. 2) Bloquea el autoguardado para que el editor viejo no pise el resultado.
      const saved = await saveDesignContent(s.designId, s.design);
      if (!saved.ok) return toast(saved.error, "error");
      store.setState({ saveLocked: true });
      const r = await resizeDesignTo(s.designId, kind === "custom" ? { kind, ...custom } : { kind }, mode);
      // Si todo sale bien, la acción redirige al editor; si no, se desbloquea.
      if (r && !r.ok) {
        store.setState({ saveLocked: false });
        toast(r.error, "error");
      } else onDone();
    });
  }

  return (
    <div className="mt-4 flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {PRESETS.map(([k, f]) => {
          const isCurrent = f.width === current.width && f.height === current.height;
          return (
            <button
              key={k}
              type="button"
              disabled={isCurrent}
              onClick={() => setKind(k)}
              className={cn(
                "flex flex-col items-center gap-2 rounded-card p-3 text-center transition disabled:opacity-40",
                kind === k ? "bg-ink text-on-ink" : "bg-surface-muted hover:bg-surface-sunken",
              )}
            >
              <span className="flex h-14 items-center">
                <span className={cn("rounded-[4px]", accentBg[f.color])} style={fitBox(f.width, f.height, 56, 52)} />
              </span>
              <span className="text-xs font-medium leading-tight">{f.label}</span>
              <span className={cn("text-2xs", kind === k ? "text-on-ink/70" : "text-ink-faint")}>{isCurrent ? "Actual" : f.size}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setKind("custom")}
          className={cn("flex flex-col items-center justify-center gap-1 rounded-card p-3 text-xs font-medium", kind === "custom" ? "bg-ink text-on-ink" : "bg-surface-muted hover:bg-surface-sunken")}
        >
          [+]
          <span>Personalizado</span>
        </button>
      </div>

      {kind === "custom" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ancho (px)" type="number" min={CUSTOM_LIMITS.min} max={CUSTOM_LIMITS.max} value={custom.width} onChange={(e) => setCustom({ ...custom, width: Number(e.target.value) })} />
          <Field label="Alto (px)" type="number" min={CUSTOM_LIMITS.min} max={CUSTOM_LIMITS.max} value={custom.height} onChange={(e) => setCustom({ ...custom, height: Number(e.target.value) })} />
        </div>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-2xs font-semibold uppercase tracking-wider text-ink-faint">Qué hacer</legend>
        {(
          [
            ["copy", "Crear una copia", "El diseño original se queda como está (recomendado)."],
            ["replace", "Cambiar este diseño", "Se reacomoda este mismo diseño."],
          ] as const
        ).map(([value, label, hint]) => (
          <label key={value} className={cn("flex cursor-pointer items-start gap-3 rounded-card border p-3", mode === value ? "border-ink" : "border-line hover:bg-surface-muted")}>
            <input type="radio" name="resize-mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="mt-0.5 size-4 accent-ink" />
            <span>
              <span className="block text-sm font-medium">{label}</span>
              <span className="block text-xs text-ink-soft">{hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-xs text-ink-faint">
          {current.width}×{current.height} → {target.width}×{target.height}
        </span>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onDone}>Cancelar</Button>
          <Button enter disabled={same} loading={pending} onClick={run}>
            {mode === "copy" ? "Crear copia" : "Cambiar tamaño"}
          </Button>
        </div>
      </div>
    </div>
  );
}
