"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { canvasMeasure, DesignPreview } from "@/components/design-preview";
import { Skeleton } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { ensureFont, getFontsVersion, subscribeFonts } from "@/editor/fonts";
import type { Element } from "@/editor/model";
import { cn } from "@/lib/cn";
import { kindLabel } from "@/lib/formats";
import type { LibraryTemplate } from "@/server/library";
import { createFromTemplate } from "@/server/design-actions";

/**
 * Meta 14: biblioteca común de plantillas con licencia libre. Filtro por
 * categoría; clic = diseño nuevo. Cada tarjeta muestra el crédito del autor
 * (obligatorio en CC BY) y el de las fotos.
 */
export function LibraryGallery({ templates }: { templates: LibraryTemplate[] }) {
  const categories = [...new Set(templates.map((t) => t.category))];
  const [category, setCategory] = useState<string>("all");
  const [pending, setPending] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const fontsVersion = useSyncExternalStore(subscribeFonts, getFontsVersion, () => -1);
  const onClient = fontsVersion >= 0;

  useEffect(() => {
    const walk = (els: Element[]) => els.forEach((e) => (e.type === "text" ? ensureFont(e.fontFamily) : e.type === "group" && walk(e.children)));
    templates.forEach((t) => t.data.pages.forEach((p) => walk(p.elements)));
  }, [templates]);

  if (!templates.length) {
    return <p className="mt-5 rounded-card bg-surface-muted px-4 py-6 text-center text-sm text-ink-soft">Todavía no hay plantillas en la biblioteca.</p>;
  }
  const visible = category === "all" ? templates : templates.filter((t) => t.category === category);

  return (
    <>
      <div className="mt-5 flex flex-wrap gap-1.5" role="tablist" aria-label="Categoría">
        {["all", ...categories].map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={category === c}
            onClick={() => setCategory(c)}
            className={cn("h-8 rounded-full px-3.5 text-sm font-medium transition", category === c ? "bg-ink text-on-ink" : "bg-surface-muted hover:bg-surface-sunken")}
          >
            {c === "all" ? `Todas (${templates.length})` : c}
          </button>
        ))}
      </div>

      <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2.5">
        {visible.map((t) => (
          <li key={t.id} className="flex flex-col overflow-hidden rounded-card bg-surface-muted transition hover:shadow-pop">
            <button
              type="button"
              disabled={!!pending}
              onClick={() => {
                setPending(t.id);
                startTransition(async () => {
                  const r = await createFromTemplate({ library: t.id });
                  if (r && !r.ok) toast(r.error, "error");
                  setPending(null);
                });
              }}
              className="group flex w-full flex-col text-left disabled:cursor-wait"
            >
              <span className="flex h-52 items-center justify-center p-4">
                {onClient ? (
                  <DesignPreview
                    key={fontsVersion}
                    page={t.data.pages[0]}
                    width={t.width}
                    height={t.height}
                    measure={canvasMeasure}
                    className={cn("max-h-full max-w-full rounded-[6px] shadow-float transition group-hover:-translate-y-0.5", pending === t.id && "animate-pulse")}
                  />
                ) : (
                  <Skeleton className="size-40 rounded-[6px]" />
                )}
              </span>
              <span className="flex flex-col bg-surface px-3.5 pt-3">
                <span className="truncate text-[15px] font-medium">{pending === t.id ? "Creando…" : t.title}</span>
                <span className="text-xs text-ink-faint">
                  {kindLabel(t.kind)} · {t.width}×{t.height}
                </span>
              </span>
            </button>
            {/* Crédito (CC BY): fuera del botón para que el enlace funcione solo. */}
            <p className="truncate bg-surface px-3.5 pb-3 pt-1 text-2xs text-ink-faint">
              <a href={t.creditUrl} target="_blank" rel="noopener noreferrer" className="hover:text-ink hover:underline">
                {t.creditAuthor}
              </a>{" "}
              · {t.license}
              {t.photoCredits.length > 0 && <> · Fotos: {[...new Set(t.photoCredits.map((p) => p.author))].join(", ")} (Pexels)</>}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
