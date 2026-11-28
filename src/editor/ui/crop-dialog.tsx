"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/cn";
import type { ImageEl } from "../model";
import { useEditorStoreApi } from "../store";

type Box = { x: number; y: number; width: number; height: number };
const RATIOS: { label: string; value: number | null }[] = [
  { label: "Libre", value: null },
  { label: "1:1", value: 1 },
  { label: "4:5", value: 4 / 5 },
  { label: "16:9", value: 16 / 9 },
  { label: "9:16", value: 9 / 16 },
];
const VIEW = 460; // tamaño máximo de la vista previa (px)

/**
 * Recorte no destructivo: se guarda el área visible de la imagen original.
 * Arrastra el marco para moverlo y las esquinas para cambiar su tamaño.
 */
export function CropDialog({ el, open, onClose }: { el: ImageEl; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Recortar imagen" className="w-[min(540px,calc(100vw-24px))]">
      {open && <CropEditor el={el} onClose={onClose} />}
    </Dialog>
  );
}

function CropEditor({ el, onClose }: { el: ImageEl; onClose: () => void }) {
  const store = useEditorStoreApi();
  const k = Math.min(VIEW / el.naturalWidth, VIEW / el.naturalHeight);
  const W = el.naturalWidth * k;
  const H = el.naturalHeight * k;
  const initial = el.crop ?? { x: 0, y: 0, width: el.naturalWidth, height: el.naturalHeight };
  const [box, setBox] = useState<Box>({ x: initial.x * k, y: initial.y * k, width: initial.width * k, height: initial.height * k });
  const [ratio, setRatio] = useState<number | null>(null);
  const drag = useRef<{ mode: string; sx: number; sy: number; start: Box } | null>(null);

  const clamp = (b: Box): Box => {
    const width = Math.max(16, Math.min(b.width, W));
    const height = Math.max(16, Math.min(b.height, H));
    return { width, height, x: Math.min(Math.max(0, b.x), W - width), y: Math.min(Math.max(0, b.y), H - height) };
  };

  const applyRatio = (r: number | null) => {
    setRatio(r);
    if (!r) return;
    // Marco centrado lo más grande posible con esa proporción.
    let width = W;
    let height = W / r;
    if (height > H) {
      height = H;
      width = H * r;
    }
    setBox({ x: (W - width) / 2, y: (H - height) / 2, width, height });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode: e.currentTarget.dataset.mode ?? "move", sx: e.clientX, sy: e.clientY, start: box };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    const s = d.start;
    if (d.mode === "move") return setBox(clamp({ ...s, x: s.x + dx, y: s.y + dy }));
    let { x, y, width, height } = s;
    if (d.mode.includes("e")) width = s.width + dx;
    if (d.mode.includes("s")) height = s.height + dy;
    if (d.mode.includes("w")) {
      width = s.width - dx;
      x = s.x + dx;
    }
    if (d.mode.includes("n")) {
      height = s.height - dy;
      y = s.y + dy;
    }
    if (ratio) {
      // Mantiene la proporción tomando el ancho como guía.
      const h = width / ratio;
      if (d.mode.includes("n")) y = s.y + s.height - h;
      height = h;
    }
    if (width < 16 || height < 16 || x < -0.5 || y < -0.5 || x + width > W + 0.5 || y + height > H + 0.5) return;
    setBox({ x, y, width, height });
  };

  const apply = () => {
    const crop = {
      x: Math.round(box.x / k),
      y: Math.round(box.y / k),
      width: Math.round(box.width / k),
      height: Math.round(box.height / k),
    };
    // Conserva la escala actual en el lienzo: el ancho visible cambia con el recorte.
    const prev = el.crop ?? { width: el.naturalWidth, height: el.naturalHeight };
    const scale = el.width / prev.width;
    store.getState().updateElements([el.id], () => ({
      crop,
      width: Math.round(crop.width * scale),
      height: Math.round(crop.height * scale),
    }));
    onClose();
  };

  const handle = "absolute size-3.5 rounded-full border-2 border-white bg-blue shadow";

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="flex flex-wrap gap-1">
        {RATIOS.map((r) => (
          <button
            key={r.label}
            type="button"
            onClick={() => applyRatio(r.value)}
            className={cn("h-8 rounded-control px-3 text-sm font-medium", ratio === r.value ? "bg-ink text-on-ink" : "bg-surface-muted hover:bg-surface-sunken")}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="flex justify-center rounded-card bg-surface-sunken p-3">
        <div className="relative touch-none select-none" style={{ width: W, height: H }} onPointerMove={onPointerMove} onPointerUp={() => (drag.current = null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={el.src} alt="" draggable={false} className="absolute inset-0 size-full opacity-40" />
          <div
            className="absolute cursor-move overflow-hidden outline outline-2 outline-blue"
            style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
            data-mode="move"
            onPointerDown={onPointerDown}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={el.src} alt="" draggable={false} className="absolute max-w-none" style={{ left: -box.x, top: -box.y, width: W, height: H }} />
            <span aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="border border-white/30" />
              ))}
            </span>
          </div>
          {(["nw", "ne", "sw", "se"] as const).map((m) => (
            <span
              key={m}
              className={handle}
              style={{
                left: (m.includes("w") ? box.x : box.x + box.width) - 7,
                top: (m.includes("n") ? box.y : box.y + box.height) - 7,
                cursor: m === "nw" || m === "se" ? "nwse-resize" : "nesw-resize",
              }}
              data-mode={m}
              onPointerDown={onPointerDown}
            />
          ))}
        </div>
      </div>

      <p className="text-xs text-ink-faint">
        {Math.round(box.width / k)} × {Math.round(box.height / k)} px de la imagen original. El recorte no borra nada: puedes cambiarlo después.
      </p>

      <div className="flex justify-between gap-2">
        <Button variant="ghost" onClick={() => setBox({ x: 0, y: 0, width: W, height: H })}>
          Quitar recorte
        </Button>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button enter onClick={apply}>Aplicar</Button>
        </div>
      </div>
    </div>
  );
}
