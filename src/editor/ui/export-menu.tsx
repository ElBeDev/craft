"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Popover } from "@/components/ui/popover";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { renderAllPages } from "../render-pages";
import { useEditor, useEditorStoreApi } from "../store";

type Format = "png" | "jpg" | "pdf";
const MAX_PIXELS = 36_000_000; // límite seguro del <canvas> en navegadores

/** Exportar: PNG (fondo transparente opcional), JPG con calidad y PDF. */
export function ExportMenu({ title, kind }: { title: string; kind: string }) {
  const store = useEditorStoreApi();
  const [format, setFormat] = useState<Format>("png");
  const [scale, setScale] = useState(1);
  const [transparent, setTransparent] = useState(false);
  const [quality, setQuality] = useState(90);
  const [busy, setBusy] = useState<string | false>(false);
  const pageCount = useEditor((s) => s.design.pages.length);
  const pageIndex = useEditor((s) => s.pageIndex);
  const { width, height } = store.getState().page;
  const isPrint = kind === "letter";

  // Limita el tamaño final para no pasar el máximo del navegador.
  const ratio = Math.min(scale, Math.sqrt(MAX_PIXELS / (width * height)));
  const outW = Math.round(width * ratio);
  const outH = Math.round(height * ratio);

  async function run() {
    const s = store.getState();
    if (!s.exportPage) return;
    setBusy("Un momento…");
    s.select([]);
    s.setEditingText(null);
    // Espera un cuadro para que se oculten selección y edición.
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    try {
      const name = (title.trim() || "diseño").replace(/[\\/:*?"<>|]+/g, "-");
      if (format === "pdf") {
        const { jsPDF } = await import("jspdf");
        // Todas las páginas, una por hoja del PDF.
        const images = await renderAllPages(store, { mime: "image/jpeg", pixelRatio: Math.min(isPrint ? 1 : 2, ratio * 2), quality: 0.92 }, (d, t) =>
          setBusy(`Página ${d} de ${t}…`),
        );
        // Impresos a 300 ppp; pantalla a 96 ppp (1 px = 0.75 pt).
        const pt = isPrint ? 72 / 300 : 0.75;
        const w = width * pt;
        const h = height * pt;
        const orientation = w > h ? "landscape" : "portrait";
        const pdf = new jsPDF({ unit: "pt", format: [w, h], orientation, compress: true });
        images.forEach((img, i) => {
          if (i > 0) pdf.addPage([w, h], orientation);
          pdf.addImage(img, "JPEG", 0, 0, w, h);
        });
        pdf.save(`${name}.pdf`);
      } else {
        const data = s.exportPage({
          mime: format === "png" ? "image/png" : "image/jpeg",
          pixelRatio: ratio,
          transparent: format === "png" && transparent,
          quality: quality / 100,
        });
        if (!data) throw new Error();
        const a = document.createElement("a");
        a.href = data;
        a.download = pageCount > 1 ? `${name} - página ${pageIndex + 1}.${format}` : `${name}.${format}`;
        a.click();
      }
      toast("Descarga lista");
    } catch {
      toast("No se pudo exportar el diseño.", "error");
    } finally {
      setBusy(false);
    }
  }

  const chip = (active: boolean) => cn("h-8 flex-1 rounded-control text-sm font-medium", active ? "bg-ink text-on-ink" : "bg-surface-muted hover:bg-surface-sunken");

  return (
    <Popover label="Exportar" align="end" triggerClassName={buttonClasses({ size: "sm" })} trigger={<><Download size={15} /> Exportar</>} className="w-72">
      <div className="flex flex-col gap-4">
        <div>
          <p className="mb-1.5 text-2xs font-semibold uppercase tracking-wider text-ink-faint">Formato</p>
          <div className="flex gap-1">
            {(["png", "jpg", "pdf"] as const).map((f) => (
              <button key={f} type="button" className={chip(format === f)} onClick={() => setFormat(f)}>
                {f.toUpperCase()}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-ink-faint">
            {format === "pdf"
              ? `${pageCount > 1 ? `Las ${pageCount} páginas. ` : ""}${isPrint ? "Para imprimir, a 300 ppp." : "Para compartir o imprimir."}`
              : `${format === "png" ? "Calidad máxima; admite fondo transparente." : "Archivo más ligero, ideal para fotos."}${pageCount > 1 ? ` Página actual (${pageIndex + 1} de ${pageCount}).` : ""}`}
          </p>
        </div>

        {format !== "pdf" && (
          <div>
            <p className="mb-1.5 text-2xs font-semibold uppercase tracking-wider text-ink-faint">Tamaño</p>
            <div className="flex gap-1">
              {[1, 2, 3].map((k) => (
                <button key={k} type="button" className={chip(scale === k)} onClick={() => setScale(k)}>
                  {k}×
                </button>
              ))}
            </div>
            <p className="mt-1.5 font-mono text-xs text-ink-faint">{outW} × {outH} px</p>
          </div>
        )}

        {format === "png" && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} className="size-4 accent-ink" />
            Fondo transparente
          </label>
        )}

        {format === "jpg" && (
          <label className="flex flex-col gap-1.5">
            <span className="flex justify-between text-xs text-ink-soft">
              Calidad <span className="font-mono text-ink">{quality}%</span>
            </span>
            <input type="range" min={40} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="accent-ink" />
          </label>
        )}

        <Button enter size="lg" disabled={!!busy} onClick={run}>
          {busy || `Descargar ${format.toUpperCase()}`}
        </Button>
      </div>
    </Popover>
  );
}
