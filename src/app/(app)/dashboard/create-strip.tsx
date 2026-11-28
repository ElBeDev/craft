"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { accentBg } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { CUSTOM_LIMITS, FORMATS, fitBox, type DesignKind } from "@/lib/formats";
import { createDesign } from "@/server/design-actions";

const PRESETS = Object.entries(FORMATS) as [keyof typeof FORMATS, (typeof FORMATS)[keyof typeof FORMATS]][];

export function CreateStrip() {
  const [pendingKind, setPendingKind] = useState<DesignKind | null>(null);
  const [isPending, startTransition] = useTransition();
  const [customOpen, setCustomOpen] = useState(false);
  const [customError, setCustomError] = useState<string>();

  function create(input: Parameters<typeof createDesign>[0]) {
    setPendingKind(input.kind as DesignKind);
    startTransition(async () => {
      // Si sale bien, la acción redirige al editor.
      const result = await createDesign(input);
      if (result && !result.ok) {
        if (input.kind === "custom") setCustomError(result.error);
        else toast(result.error, "error");
      }
      setPendingKind(null);
    });
  }

  return (
    <>
      <div className="mt-6 flex gap-2.5 overflow-x-auto pb-1" role="list" aria-label="Formatos">
        {PRESETS.map(([kind, f]) => (
          <button
            key={kind}
            type="button"
            role="listitem"
            disabled={isPending}
            onClick={() => create({ kind })}
            className="group flex w-40 shrink-0 flex-col gap-2 text-left disabled:cursor-wait"
          >
            <span className="flex h-36 w-full items-center justify-center rounded-card bg-surface-muted p-4 transition group-hover:bg-surface-sunken group-focus-visible:bg-surface-sunken">
              <span
                className={cn("rounded-[6px] shadow-float transition group-hover:-translate-y-0.5 group-hover:shadow-pop", accentBg[f.color], pendingKind === kind && "animate-pulse")}
                style={fitBox(f.width, f.height, 112, 100)}
              />
            </span>
            <span>
              <span className="block text-sm font-medium">{pendingKind === kind ? "Creando…" : f.label}</span>
              <span className="block text-xs text-ink-faint">{f.size}</span>
            </span>
          </button>
        ))}

        <button
          type="button"
          role="listitem"
          disabled={isPending}
          onClick={() => {
            setCustomError(undefined);
            setCustomOpen(true);
          }}
          className="group flex w-40 shrink-0 flex-col gap-2 text-left"
        >
          <span className="flex h-36 w-full items-center justify-center rounded-card border border-dashed border-line-strong/30 bg-surface p-4 text-2xl text-ink-soft transition group-hover:bg-surface-muted">
            [+]
          </span>
          <span>
            <span className="block text-sm font-medium">Personalizado</span>
            <span className="block text-xs text-ink-faint">Ancho × alto en px</span>
          </span>
        </button>
      </div>

      <Dialog open={customOpen} onClose={() => setCustomOpen(false)} title="Tamaño personalizado" description={`Entre ${CUSTOM_LIMITS.min} y ${CUSTOM_LIMITS.max} px por lado.`}>
        <form
          className="mt-5 flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            create({ kind: "custom", width: Number(form.get("width")), height: Number(form.get("height")) });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ancho (px)" name="width" type="number" inputMode="numeric" min={CUSTOM_LIMITS.min} max={CUSTOM_LIMITS.max} defaultValue={1200} required />
            <Field label="Alto (px)" name="height" type="number" inputMode="numeric" min={CUSTOM_LIMITS.min} max={CUSTOM_LIMITS.max} defaultValue={800} required />
          </div>
          {customError && (
            <p role="alert" className="text-sm text-danger">
              {customError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCustomOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" enter loading={pendingKind === "custom"}>
              Crear diseño
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
