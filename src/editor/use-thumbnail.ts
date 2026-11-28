"use client";

import { useEffect, useRef } from "react";
import { saveThumbnail } from "@/server/upload-actions";
import type { EditorStore } from "./store";
import type { SaveStatus } from "./use-autosave";

const MIN_INTERVAL_MS = 15_000;
const THUMB_MAX = 400;

/** Genera la miniatura (PNG pequeño) después de guardar, como mucho cada 15 s. */
export function useThumbnail(store: EditorStore, status: SaveStatus) {
  const last = useRef(0);
  const lastRevision = useRef(-1);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const make = () => {
      const s = store.getState();
      // La miniatura del diseño es siempre la primera página.
      if (!s.exportPage || s.pageIndex !== 0 || s.revision === lastRevision.current) return;
      const ratio = Math.min(1, THUMB_MAX / Math.max(s.page.width, s.page.height));
      const data = s.exportPage({ mime: "image/png", pixelRatio: ratio });
      if (!data) return;
      last.current = Date.now();
      lastRevision.current = s.revision;
      void saveThumbnail(s.designId, data);
    };
    if (status !== "saved") return;
    const wait = Math.max(0, MIN_INTERVAL_MS - (Date.now() - last.current));
    if (pending.current) clearTimeout(pending.current);
    // La primera miniatura sale rápido; las demás, espaciadas.
    pending.current = setTimeout(make, last.current === 0 ? 1500 : wait);
    return () => {
      if (pending.current) clearTimeout(pending.current);
    };
  }, [status, store]);

  // Al salir del editor, deja la miniatura al día.
  useEffect(() => {
    const flush = () => {
      const s = store.getState();
      if (!s.exportPage || s.pageIndex !== 0 || s.revision === lastRevision.current) return;
      const ratio = Math.min(1, THUMB_MAX / Math.max(s.page.width, s.page.height));
      const data = s.exportPage({ mime: "image/png", pixelRatio: ratio });
      lastRevision.current = s.revision;
      if (data) void saveThumbnail(s.designId, data);
    };
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("craft:leave-editor", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("craft:leave-editor", flush);
    };
  }, [store]);
}
