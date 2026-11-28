"use client";

import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { buttonClasses } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { renderAllPages } from "../render-pages";
import { useEditorStoreApi } from "../store";

/**
 * Modo presentación: dibuja todas las páginas como imágenes (idénticas al
 * editor) y las muestra a pantalla completa. → / espacio / clic avanzan,
 * ← retrocede, Esc sale.
 */
export function PresentButton() {
  const store = useEditorStoreApi();
  const [slides, setSlides] = useState<string[] | null>(null);
  const [preparing, setPreparing] = useState<string | null>(null);

  async function start() {
    const { page, pageIndex } = store.getState();
    // Resolución según la pantalla (máximo 2× para no gastar memoria).
    const ratio = Math.min(2, Math.max(window.screen.width / page.width, window.screen.height / page.height) * (window.devicePixelRatio || 1));
    setPreparing("Preparando…");
    try {
      const imgs = await renderAllPages(store, { mime: "image/jpeg", pixelRatio: ratio, quality: 0.92 }, (d, t) => setPreparing(`Preparando ${d}/${t}…`));
      setSlides(imgs);
      setStartAt(pageIndex);
    } catch {
      toast("No se pudo preparar la presentación.", "error");
    } finally {
      setPreparing(null);
    }
  }
  const [startAt, setStartAt] = useState(0);

  return (
    <>
      <button type="button" onClick={start} disabled={!!preparing} className={buttonClasses({ variant: "outline", size: "sm" })} title="Presentar a pantalla completa">
        <Play size={14} /> {preparing ?? "Presentar"}
      </button>
      {/* Portal a <body>: la barra superior crea su propio contexto de apilamiento (z-10). */}
      {slides && createPortal(<Slides slides={slides} startAt={startAt} onClose={() => setSlides(null)} />, document.body)}
    </>
  );
}

function Slides({ slides, startAt, onClose }: { slides: string[]; startAt: number; onClose: () => void }) {
  const [i, setI] = useState(startAt);
  const [chrome, setChrome] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const next = () => setI((n) => Math.min(slides.length - 1, n + 1));
  const prev = () => setI((n) => Math.max(0, n - 1));

  // Pantalla completa al abrir; si el usuario sale de ella (Esc del navegador), se cierra.
  useEffect(() => {
    const el = ref.current;
    el?.focus();
    el?.requestFullscreen?.().catch(() => {});
    const onChange = () => !document.fullscreenElement && onClose();
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [onClose]);

  // Los controles se ocultan solos tras unos segundos sin mover el ratón.
  const poke = () => {
    setChrome(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setChrome(false), 2200);
  };
  useEffect(() => {
    hideTimer.current = setTimeout(() => setChrome(false), 2200);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-label="Presentación"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black outline-none"
      style={{ cursor: chrome ? "default" : "none" }}
      onMouseMove={poke}
      onClick={next}
      onKeyDown={(e) => {
        // No dejar que los atajos del editor reciban estas teclas.
        e.stopPropagation();
        if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) {
          e.preventDefault();
          next();
        } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) {
          e.preventDefault();
          prev();
        } else if (e.key === "Home") setI(0);
        else if (e.key === "End") setI(slides.length - 1);
        else if (e.key === "Escape") onClose();
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={slides[i]} alt={`Página ${i + 1}`} className="max-h-full max-w-full select-none object-contain" draggable={false} />

      <div
        className={`absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-white backdrop-blur transition-opacity ${chrome ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" aria-label="Anterior" onClick={prev} disabled={i === 0} className="flex size-9 items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-30">
          <ChevronLeft size={18} />
        </button>
        <span className="min-w-16 text-center text-sm tabular-nums">
          {i + 1} / {slides.length}
        </span>
        <button type="button" aria-label="Siguiente" onClick={next} disabled={i === slides.length - 1} className="flex size-9 items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-30">
          <ChevronRight size={18} />
        </button>
        <span className="mx-1 h-5 w-px bg-white/20" />
        <button type="button" aria-label="Salir (Esc)" onClick={onClose} className="flex size-9 items-center justify-center rounded-full hover:bg-white/15">
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
