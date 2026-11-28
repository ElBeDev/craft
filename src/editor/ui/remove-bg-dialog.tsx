"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import type { ImageEl } from "../model";
import { removeBackground, type BgProgress } from "../remove-background";
import { useEditorStoreApi } from "../store";
import { uploadImage } from "../uploads";

type Phase = { kind: "running"; progress: BgProgress | null } | { kind: "error"; message: string };

/**
 * Quita el fondo de una imagen del diseño: procesa en el navegador, sube el
 * resultado como imagen nueva y cambia el archivo conservando caja y recorte.
 */
export function RemoveBgDialog({ el, onClose }: { el: ImageEl; onClose: () => void }) {
  const store = useEditorStoreApi();
  const [phase, setPhase] = useState<Phase>({ kind: "running", progress: null });
  const cancelled = useRef(false);

  useEffect(() => {
    cancelled.current = false;
    (async () => {
      try {
        const original = await fetch(el.src).then((r) => {
          if (!r.ok) throw new Error("No se pudo leer la imagen.");
          return r.blob();
        });
        const result = await removeBackground(original, (p) => !cancelled.current && setPhase({ kind: "running", progress: p }));
        if (cancelled.current) return;
        const base = (el.src.split("/").pop() ?? "imagen").replace(/\.[a-z0-9]+$/i, "").replace(/-[A-Za-z0-9]{20,}$/, "");
        const item = await uploadImage(new File([result.blob], `${base}-sin-fondo.png`, { type: "image/png" }), store.getState().userId);
        if (cancelled.current) return;
        // Si el resultado cambió de tamaño, el recorte se ajusta en proporción.
        const kx = item.width / el.naturalWidth;
        const ky = item.height / el.naturalHeight;
        const crop = el.crop && { x: el.crop.x * kx, y: el.crop.y * ky, width: el.crop.width * kx, height: el.crop.height * ky };
        store.getState().updateElements([el.id], () => ({ src: item.src, naturalWidth: item.width, naturalHeight: item.height, ...(crop ? { crop } : {}) }));
        // Si solo funcionó el modelo de retratos, se avisa para que se pueda deshacer.
        toast(
          result.portrait
            ? "Fondo quitado en modo retrato (ideal para personas). Si no quedó bien, ⌘Z lo deshace."
            : `Fondo quitado en ${(result.ms / 1000).toFixed(1)} s`,
        );
        onClose();
      } catch (err) {
        if (!cancelled.current) setPhase({ kind: "error", message: err instanceof Error ? err.message : "No se pudo quitar el fondo." });
      }
    })();
    return () => {
      cancelled.current = true;
    };
  }, [el, onClose, store]);

  const p = phase.kind === "running" ? phase.progress : null;
  const pct = p?.stage === "download" ? Math.round(p.progress) : null;

  return (
    <Dialog open onClose={onClose} title="Quitar fondo" description="Todo ocurre en tu navegador: la foto no sale de tu equipo.">
      <div className="mt-5 flex flex-col gap-4">
        {phase.kind === "error" ? (
          <p role="alert" className="rounded-control bg-orange/10 px-3 py-2 text-sm text-danger">{phase.message}</p>
        ) : (
          <>
            <p className="text-sm text-ink-soft">
              {p?.stage === "download"
                ? `Descargando el modelo (solo la primera vez)… ${pct}% · ${Math.round(p.loaded / 1e6)} de ${Math.round(p.total / 1e6)} MB`
                : p?.stage === "processing"
                  ? "Quitando el fondo…"
                  : "Preparando…"}
            </p>
            <div className="h-2 overflow-hidden rounded-full bg-surface-sunken" role="progressbar" aria-valuenow={pct ?? undefined} aria-valuemin={0} aria-valuemax={100}>
              <div
                className={`h-full rounded-full bg-ink transition-[width] ${pct === null ? "w-1/3 animate-pulse" : ""}`}
                style={pct === null ? undefined : { width: `${pct}%` }}
              />
            </div>
          </>
        )}
        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose}>{phase.kind === "error" ? "Cerrar" : "Cancelar"}</Button>
        </div>
      </div>
    </Dialog>
  );
}
