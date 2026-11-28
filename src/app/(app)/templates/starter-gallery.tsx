"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { canvasMeasure, DesignPreview } from "@/components/design-preview";
import { Skeleton } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { ensureFont, getFontsVersion, subscribeFonts } from "@/editor/fonts";
import type { Element } from "@/editor/model";
import { cn } from "@/lib/cn";
import { FORMATS, type PresetKind } from "@/lib/formats";
import type { StarterTemplate } from "@/lib/starter-templates";
import { createFromTemplate } from "@/server/design-actions";

/** Plantillas de inicio con filtro por formato. Clic = diseño nuevo. */
export function StarterGallery({ templates }: { templates: StarterTemplate[] }) {
  const kinds = [...new Set(templates.map((t) => t.kind))] as PresetKind[];
  const [kind, setKind] = useState<PresetKind | "all">("all");
  const [pending, setPending] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  // Las vistas previas se dibujan en el navegador, con las fuentes ya cargadas,
  // para medir el texto de verdad. Se redibujan cuando llega cada fuente.
  const fontsVersion = useSyncExternalStore(subscribeFonts, getFontsVersion, () => -1);
  const onClient = fontsVersion >= 0;

  // Carga las fuentes que usan las vistas previas.
  useEffect(() => {
    const walk = (els: Element[]) => els.forEach((e) => (e.type === "text" ? ensureFont(e.fontFamily) : e.type === "group" && walk(e.children)));
    templates.forEach((t) => t.data.pages.forEach((p) => walk(p.elements)));
  }, [templates]);

  const visible = kind === "all" ? templates : templates.filter((t) => t.kind === kind);

  return (
    <>
      <div className="mt-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Formato">
        {(["all", ...kinds] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={kind === k}
            onClick={() => setKind(k)}
            className={cn("h-8 rounded-full px-3.5 text-sm font-medium transition", kind === k ? "bg-ink text-on-ink" : "bg-surface-muted hover:bg-surface-sunken")}
          >
            {k === "all" ? "Todas" : FORMATS[k].label}
          </button>
        ))}
      </div>

      <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2.5">
        {visible.map((t) => (
          <li key={t.key}>
            <button
              type="button"
              disabled={!!pending}
              onClick={() => {
                setPending(t.key);
                startTransition(async () => {
                  const r = await createFromTemplate({ starter: t.key });
                  if (r && !r.ok) toast(r.error, "error");
                  setPending(null);
                });
              }}
              className="group flex w-full flex-col overflow-hidden rounded-card bg-surface-muted text-left transition hover:shadow-pop disabled:cursor-wait"
            >
              <span className="flex h-52 items-center justify-center p-4">
                {onClient ? (
                  <DesignPreview
                    key={fontsVersion}
                    page={t.data.pages[0]}
                    width={t.width}
                    height={t.height}
                    measure={canvasMeasure}
                    className={cn("max-h-full max-w-full rounded-[6px] shadow-float transition group-hover:-translate-y-0.5", pending === t.key && "animate-pulse")}
                  />
                ) : (
                  <Skeleton className="size-40 rounded-[6px]" />
                )}
              </span>
              <span className="flex flex-col bg-surface p-3.5">
                <span className="text-[15px] font-medium">{pending === t.key ? "Creando…" : t.title}</span>
                <span className="text-xs text-ink-faint">
                  {FORMATS[t.kind].label} · {FORMATS[t.kind].size}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
