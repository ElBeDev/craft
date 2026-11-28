"use client";

import { useEffect, useRef, useState } from "react";
import { saveDesignContent } from "@/server/design-actions";
import type { EditorStore } from "./store";

export type SaveStatus = "saved" | "pending" | "saving" | "offline" | "error";
const DEBOUNCE_MS = 1000;

/**
 * Guarda el documento 1 s después del último cambio. Si falla o no hay red,
 * reintenta al volver la conexión. Avisa al salir si hay cambios sin guardar.
 */
export function useAutosave(store: EditorStore) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const savedRevision = useRef(0);
  const inFlight = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const flush = async () => {
      // Bloqueado: el servidor está por reemplazar el contenido; no hay que pisarlo.
      if (inFlight.current || store.getState().saveLocked) return;
      // Se guarda el diseño completo (todas las páginas), no solo la página visible.
      const { revision, design, designId } = store.getState();
      if (revision === savedRevision.current) return setStatus("saved");
      if (typeof navigator !== "undefined" && !navigator.onLine) return setStatus("offline");
      inFlight.current = true;
      setStatus("saving");
      try {
        const result = await saveDesignContent(designId, design);
        if (!result.ok) throw new Error(result.error);
        savedRevision.current = revision;
        // Si hubo cambios mientras guardaba, programa otro guardado.
        if (store.getState().revision !== revision) schedule();
        else setStatus("saved");
      } catch {
        setStatus(navigator.onLine ? "error" : "offline");
        timer.current = setTimeout(flush, 5000);
      } finally {
        inFlight.current = false;
      }
    };

    const schedule = () => {
      setStatus("pending");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, DEBOUNCE_MS);
    };

    const unsubscribe = store.subscribe((s, prev) => {
      if (s.revision !== prev.revision) schedule();
    });
    const onOnline = () => flush();
    const onOffline = () => setStatus("offline");
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (store.getState().revision !== savedRevision.current) e.preventDefault();
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      unsubscribe();
      if (timer.current) clearTimeout(timer.current);
      // Al salir del editor (navegación interna), intenta guardar lo pendiente.
      void flush();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [store]);

  return status;
}
