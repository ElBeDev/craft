"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { LayoutTemplate, Redo2, Undo2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Tag } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { ensureFont } from "@/editor/fonts";
import type { DesignData, Element } from "@/editor/model";
import { createEditorStore, EditorStoreContext, useEditor, useEditorStoreApi, type EditorStore } from "@/editor/store";
import { TextEditor } from "@/editor/text-editor";
import { BottomBar } from "@/editor/ui/bottom-bar";
import { ContextMenu } from "@/editor/ui/context-menu";
import { ContextToolbar } from "@/editor/ui/context-toolbar";
import { PositionPanel } from "@/editor/ui/position-panel";
import { ShortcutsDialog } from "@/editor/ui/shortcuts-dialog";
import { SidePanel, type PanelKey } from "@/editor/ui/side-panel";
import { ExportMenu } from "@/editor/ui/export-menu";
import { PagesBar } from "@/editor/ui/pages-bar";
import { PresentButton } from "@/editor/ui/presenter";
import { ResizeButton } from "@/editor/ui/resize-dialog";
import { ShareMenu } from "@/editor/ui/share-menu";
import { useAutosave, type SaveStatus } from "@/editor/use-autosave";
import { useThumbnail } from "@/editor/use-thumbnail";
import { useShortcuts } from "@/editor/use-shortcuts";
import type { BrandKit } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { kindColor, kindLabel } from "@/lib/formats";
import { renameDesign, saveAsTemplate, saveDesignContent } from "@/server/design-actions";

// Konva solo funciona en el navegador.
const EditorCanvas = dynamic(() => import("@/editor/canvas/canvas"), { ssr: false });

type Props = {
  design: { id: string; title: string; kind: string; width: number; height: number; updatedAt: string; isTemplate: boolean; shareToken: string | null; data: DesignData };
};

export function EditorShell({ design, userId, brand }: Props & { userId: string; brand: BrandKit }) {
  const [store] = useState(() => createEditorStore({ designId: design.id, userId, brand, width: design.width, height: design.height, doc: design.data }));
  const status = useAutosave(store);
  useThumbnail(store, status);
  const [panel, setPanel] = useState<PanelKey | null>("text");
  const [helpOpen, setHelpOpen] = useState(false);
  const [positionOpen, setPositionOpen] = useState(false);
  const shortcutsExtra = useMemo(() => ({ onShowHelp: () => setHelpOpen(true) }), []);
  useShortcuts(store, shortcutsExtra);
  useDocumentFonts(store);

  return (
    <EditorStoreContext value={store}>
      <div className="flex h-dvh flex-col overflow-hidden bg-canvas-soft">
        <TopBar design={design} status={status} />
        <div className="flex min-h-0 flex-1 gap-2.5 px-2.5 pb-2.5">
          <SidePanel open={panel} onOpen={setPanel} />
          <main className="relative min-w-0 flex-1 overflow-hidden rounded-panel" aria-label="Lienzo">
            <EditorCanvas onEditText={(id) => store.getState().setEditingText(id)} />
            <TextEditor />
            <ContextToolbar positionOpen={positionOpen} onTogglePosition={() => setPositionOpen((o) => !o)} onOpenUploads={() => setPanel("uploads")} />
            <EmptyHint />
            <BottomBar onShowHelp={() => setHelpOpen(true)} />
            <PagesBar />
          </main>
          {positionOpen && <PositionPanel onClose={() => setPositionOpen(false)} />}
        </div>
      </div>
      <ContextMenu />
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </EditorStoreContext>
  );
}

/** Carga las fuentes usadas por los textos del documento. */
function useDocumentFonts(store: EditorStore) {
  useEffect(() => {
    const load = (els: Element[]) =>
      els.forEach((e) => {
        if (e.type === "text") ensureFont(e.fontFamily);
        if (e.type === "group") load(e.children);
      });
    // Fuentes de todas las páginas (para cambiar de página y exportar sin esperas).
    store.getState().design.pages.forEach((p) => load(p.elements));
    return store.subscribe((s, prev) => {
      if (s.design !== prev.design) s.design.pages.forEach((p) => load(p.elements));
    });
  }, [store]);
}

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "Guardado",
  pending: "Sin guardar",
  saving: "Guardando…",
  offline: "Sin conexión",
  error: "Error al guardar",
};

function TopBar({ design, status }: { design: Props["design"]; status: SaveStatus }) {
  const [title, setTitle] = useState(design.title);
  const savedTitle = useRef(design.title);
  const [, startTransition] = useTransition();
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const undo = useEditor((s) => s.undo);
  const redo = useEditor((s) => s.redo);
  const store = useEditorStoreApi();
  const [savingTemplate, setSavingTemplate] = useState(false);

  async function onSaveTemplate() {
    setSavingTemplate(true);
    try {
      // Primero guarda lo último del lienzo, para que la plantilla salga completa.
      const saved = await saveDesignContent(design.id, store.getState().design);
      if (!saved.ok) throw new Error(saved.error);
      window.dispatchEvent(new Event("craft:leave-editor")); // miniatura al día
      const r = await saveAsTemplate(design.id);
      if (!r.ok) throw new Error(r.error);
      toast("Guardado en Mis plantillas");
    } catch (err) {
      toast(err instanceof Error ? err.message : "No se pudo guardar la plantilla.", "error");
    } finally {
      setSavingTemplate(false);
    }
  }

  function saveTitle() {
    const next = title.trim();
    if (!next) return setTitle(savedTitle.current);
    if (next === savedTitle.current) return;
    startTransition(async () => {
      const result = await renameDesign(design.id, next);
      if (result.ok) savedTitle.current = next;
      else {
        toast(result.error, "error");
        setTitle(savedTitle.current);
      }
    });
  }

  const iconBtn = "flex size-8 items-center justify-center rounded-control text-ink-soft transition hover:bg-surface-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <header className="surface relative z-10 m-2.5 flex h-12 shrink-0 items-center gap-1 px-2">
      <Link
        href="/dashboard"
        // Antes de salir, actualiza la miniatura del diseño.
        onClick={() => window.dispatchEvent(new Event("craft:leave-editor"))}
        className={buttonClasses({ variant: "ghost", size: "sm" })}
      >
        <span aria-hidden>←</span> <span className="hidden sm:inline">Mis diseños</span>
      </Link>
      <span aria-hidden className="mx-1 h-5 w-px bg-line" />
      <button type="button" className={iconBtn} disabled={!canUndo} onClick={undo} aria-label="Deshacer (⌘Z)" title="Deshacer (⌘Z)">
        <Undo2 size={17} />
      </button>
      <button type="button" className={iconBtn} disabled={!canRedo} onClick={redo} aria-label="Rehacer (⇧⌘Z)" title="Rehacer (⇧⌘Z)">
        <Redo2 size={17} />
      </button>

      {/* El título ocupa el espacio entre los dos grupos de botones (nunca se enciman). */}
      <div className="flex min-w-0 flex-1 justify-center px-3">
        <div className="flex w-full max-w-[360px] items-center">
        <label htmlFor="design-title" className="sr-only">Título del diseño</label>
        <input
          id="design-title"
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              setTitle(savedTitle.current);
              e.currentTarget.blur();
            }
          }}
          className="h-8 w-full truncate rounded-control bg-transparent px-2 text-center text-[15px] font-medium hover:bg-surface-muted focus:bg-surface-muted focus:outline-none"
        />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span
          className={cn("hidden items-center gap-1.5 text-xs sm:flex", status === "error" || status === "offline" ? "text-danger" : "text-ink-faint")}
          aria-live="polite"
        >
          <span aria-hidden className={cn("size-1.5 rounded-full", status === "saved" ? "bg-green" : status === "saving" || status === "pending" ? "bg-blue animate-pulse" : "bg-orange")} />
          {STATUS_TEXT[status]}
        </span>
        {design.isTemplate ? (
          <Tag color="blue">Plantilla</Tag>
        ) : (
          <button
            type="button"
            onClick={onSaveTemplate}
            disabled={savingTemplate}
            title="Guardar como plantilla (una copia en Mis plantillas)"
            aria-label="Guardar como plantilla"
            className={buttonClasses({ variant: "ghost", size: "sm", className: "hidden md:inline-flex" })}
          >
            <LayoutTemplate size={15} />
            <span className="hidden 2xl:inline">{savingTemplate ? "Guardando…" : "Guardar como plantilla"}</span>
          </button>
        )}
        <Tag color={kindColor(design.kind)} className="hidden min-[1800px]:inline-flex">
          {kindLabel(design.kind)} · {design.width}×{design.height}
        </Tag>
        <ResizeButton />
        <PresentButton />
        <ShareMenu designId={design.id} initialToken={design.shareToken} />
        <ExportMenu title={title} kind={design.kind} />
      </div>
    </header>
  );
}

/** Pista cuando el diseño está vacío. */
function EmptyHint() {
  const empty = useEditor((s) => s.doc.elements.length === 0);
  const editing = useEditor((s) => !!s.editingTextId);
  if (!empty || editing) return null;
  return (
    <p className="surface pointer-events-none absolute left-1/2 top-[68px] z-10 -translate-x-1/2 px-4 py-2 text-sm text-ink-soft">
      Pulsa <kbd className="rounded bg-surface-sunken px-1.5 font-sans font-medium">T</kbd> y haz clic para escribir, o elige algo del panel.
    </p>
  );
}
