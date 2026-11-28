"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { RelativeTime } from "@/components/relative-time";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, inputClasses } from "@/components/ui/field";
import { Counter, Tag, accentBg } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { fitBox, kindColor, kindLabel } from "@/lib/formats";
import { createFromTemplate, deleteDesign, duplicateDesign, renameDesign, saveAsTemplate } from "@/server/design-actions";
import type { DesignSummary } from "@/server/designs";

type Sort = "updated" | "created" | "title";
const SORTS: Record<Sort, string> = { updated: "Editado recientemente", created: "Creado recientemente", title: "A–Z" };
const DAY = 24 * 60 * 60 * 1000;

/**
 * Cuadrícula de diseños o de plantillas propias. En modo "templates", el clic
 * crea un diseño nuevo desde la plantilla y el menú permite editarla.
 */
export function DesignGrid({ designs, mode = "designs" }: { designs: DesignSummary[]; mode?: "designs" | "templates" }) {
  const isTemplates = mode === "templates";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("updated");
  const [renaming, setRenaming] = useState<DesignSummary | null>(null);
  const [deleting, setDeleting] = useState<DesignSummary | null>(null);
  const [isPending, startTransition] = useTransition();
  // Se fija al montar para marcar "Nuevo" sin llamar Date.now() en cada render.
  const [now] = useState(() => Date.now());

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("es");
    const list = q ? designs.filter((d) => d.title.toLocaleLowerCase("es").includes(q)) : [...designs];
    if (sort === "title") list.sort((a, b) => a.title.localeCompare(b.title, "es"));
    else if (sort === "created") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return list;
  }, [designs, query, sort]);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, success: string, after?: () => void) {
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        toast(success);
        after?.();
      } else toast(result.error ?? "Algo salió mal.", "error");
    });
  }

  return (
    <section className="surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-medium tracking-[-0.01em]">{isTemplates ? "Mis plantillas" : "Mis diseños"}</h2>
        <Counter value={designs.length} />
        {designs.length > 0 && (
          <div className="ml-auto flex w-full gap-2 sm:w-auto">
            <label className="sr-only" htmlFor="design-search">Buscar diseños</label>
            <input
              id="design-search"
              type="search"
              placeholder="Buscar…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={inputClasses("h-9 min-w-0 flex-1 text-sm sm:w-56 sm:flex-none")}
            />
            <label className="sr-only" htmlFor="design-sort">Ordenar</label>
            <select id="design-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={inputClasses("h-9 shrink-0 pr-8 text-sm")}>
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {designs.length === 0 ? (
        <div className="mt-6 flex flex-col items-center justify-center rounded-card border border-dashed border-line px-6 py-16 text-center">
          <p className="text-[15px] font-medium">{isTemplates ? "Aún no tienes plantillas propias" : "Aún no hay diseños"}</p>
          <p className="mt-1 max-w-sm text-sm text-ink-soft">
            {isTemplates
              ? "Abre un diseño y usa «Guardar como plantilla», o hazlo desde el menú ··· de cualquier diseño."
              : "Elige un formato de arriba para crear el primero. Todo lo que hagas se guarda en tu cuenta."}
          </p>
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-10 text-center text-sm text-ink-soft">Ningún diseño coincide con «{query}».</p>
      ) : (
        <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2.5" aria-busy={isPending}>
          {visible.map((d) => (
            <DesignCard
              key={d.id}
              design={d}
              isNew={now - new Date(d.createdAt).getTime() < DAY}
              onRename={() => setRenaming(d)}
              onDuplicate={() => run(() => duplicateDesign(d.id), isTemplates ? "Plantilla duplicada" : "Diseño duplicado")}
              onDelete={() => setDeleting(d)}
              onSaveTemplate={isTemplates ? undefined : () => run(() => saveAsTemplate(d.id), "Guardado en Mis plantillas")}
              onUse={
                isTemplates
                  ? () =>
                      startTransition(async () => {
                        const r = await createFromTemplate({ templateId: d.id });
                        if (r && !r.ok) toast(r.error, "error");
                      })
                  : undefined
              }
            />
          ))}
        </ul>
      )}

      <Dialog open={!!renaming} onClose={() => setRenaming(null)} title="Renombrar diseño">
        {renaming && (
          <form
            className="mt-5 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const title = String(new FormData(e.currentTarget).get("title") ?? "");
              const id = renaming.id;
              run(() => renameDesign(id, title), "Nombre guardado", () => setRenaming(null));
            }}
          >
            <Field label="Título" name="title" defaultValue={renaming.title} maxLength={120} autoFocus required onFocus={(e) => e.currentTarget.select()} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setRenaming(null)}>Cancelar</Button>
              <Button type="submit" loading={isPending}>Guardar</Button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={isTemplates ? "¿Eliminar esta plantilla?" : "¿Eliminar este diseño?"}
        description={
          deleting && (
            <>
              «{deleting.title}» se borrará para siempre. No se puede deshacer.
              {isTemplates && " Los diseños que ya creaste con ella no cambian."}
            </>
          )
        }
      >
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => setDeleting(null)}>Cancelar</Button>
          <Button
            type="button"
            variant="danger"
            loading={isPending}
            onClick={() => {
              const id = deleting!.id;
              run(() => deleteDesign(id), isTemplates ? "Plantilla eliminada" : "Diseño eliminado", () => setDeleting(null));
            }}
          >
            Eliminar
          </Button>
        </div>
      </Dialog>
    </section>
  );
}

function DesignCard({
  design: d,
  isNew,
  onRename,
  onDuplicate,
  onDelete,
  onSaveTemplate,
  onUse,
}: {
  design: DesignSummary;
  isNew: boolean;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onSaveTemplate?: () => void;
  /** Modo plantillas: el clic principal crea un diseño nuevo. */
  onUse?: () => void;
}) {
  const menuId = `design-menu-${d.id}`;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // Coloca el menú junto a su botón (fixed, en la capa superior del popover).
  const placeMenu = (e: React.ToggleEvent<HTMLDivElement>) => {
    const btn = buttonRef.current;
    const menu = menuRef.current;
    if (e.newState !== "open" || !btn || !menu) return;
    const r = btn.getBoundingClientRect();
    const h = menu.offsetHeight;
    const top = r.bottom + 6 + h > window.innerHeight - 8 ? r.top - h - 6 : r.bottom + 6;
    menu.style.top = `${top}px`;
    menu.style.left = `${Math.max(8, r.right - menu.offsetWidth)}px`;
  };
  const closeMenu = () => document.getElementById(menuId)?.hidePopover();
  const item = "flex h-9 w-full items-center rounded-control px-3 text-left text-sm font-medium hover:bg-surface-muted";

  return (
    <li className="group relative flex flex-col overflow-hidden rounded-card bg-surface-muted transition hover:shadow-pop">
      {isNew && <Tag color="orange" className="absolute right-2.5 top-2.5 z-[1]">Nuevo</Tag>}
      <Link
        href={`/design/${d.id}`}
        onClick={(e) => {
          if (onUse) {
            e.preventDefault();
            onUse();
          }
        }}
        className="flex h-44 items-center justify-center p-5"
        aria-label={onUse ? `Usar la plantilla ${d.title}` : `Abrir ${d.title}`}
      >
        {d.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={d.thumbnailUrl} alt="" className="max-h-full max-w-full rounded-[6px] shadow-float" />
        ) : (
          <span className={cn("rounded-[6px] shadow-float transition group-hover:-translate-y-0.5", accentBg[kindColor(d.kind)])} style={fitBox(d.width, d.height, 170, 130)} />
        )}
      </Link>

      <div className="flex items-start gap-2 bg-surface p-3.5">
        <Link
          href={`/design/${d.id}`}
          onClick={(e) => {
            if (onUse) {
              e.preventDefault();
              onUse();
            }
          }}
          className="min-w-0 flex-1"
        >
          <p className="truncate text-[15px] font-medium">{d.title}</p>
          <p className="truncate text-xs text-ink-faint">
            {kindLabel(d.kind)} · {d.width} × {d.height} · <RelativeTime iso={d.updatedAt} />
          </p>
        </Link>
        <button
          ref={buttonRef}
          type="button"
          popoverTarget={menuId}
          aria-label={`Opciones de ${d.title}`}
          className="flex size-7 shrink-0 items-center justify-center rounded-control text-ink-soft hover:bg-surface-muted hover:text-ink"
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
            <circle cx="3.5" cy="8" r="1.3" fill="currentColor" />
            <circle cx="8" cy="8" r="1.3" fill="currentColor" />
            <circle cx="12.5" cy="8" r="1.3" fill="currentColor" />
          </svg>
        </button>
      </div>

      <div ref={menuRef} id={menuId} popover="auto" onToggle={placeMenu} className="surface fixed w-52 p-1.5 shadow-pop">
        {onUse && (
          <button type="button" className={item} onClick={() => { closeMenu(); onUse(); }}>Usar plantilla</button>
        )}
        <Link href={`/design/${d.id}`} className={item} onClick={closeMenu}>{onUse ? "Editar plantilla" : "Abrir"}</Link>
        <button type="button" className={item} onClick={() => { closeMenu(); onRename(); }}>Renombrar</button>
        <button type="button" className={item} onClick={() => { closeMenu(); onDuplicate(); }}>Duplicar</button>
        {onSaveTemplate && (
          <button type="button" className={item} onClick={() => { closeMenu(); onSaveTemplate(); }}>Guardar como plantilla</button>
        )}
        <hr className="my-1 border-line" />
        <button type="button" className={cn(item, "text-danger")} onClick={() => { closeMenu(); onDelete(); }}>Eliminar</button>
      </div>
    </li>
  );
}
