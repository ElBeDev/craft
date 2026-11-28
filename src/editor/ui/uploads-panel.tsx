"use client";

import { ImagePlus, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { deleteUpload, listMyUploads, type UploadItem } from "@/server/upload-actions";
import { DND_UPLOAD, placeImage } from "../insert";
import { useEditor, useEditorStoreApi } from "../store";
import { ACCEPTED_IMAGES, uploadImage } from "../uploads";

/** Panel Subidas: subir (botón o soltar), insertar con clic o arrastre, reemplazar y borrar. */
export function UploadsPanel() {
  const store = useEditorStoreApi();
  const replaceId = useEditor((s) => s.replaceImageId);
  const [items, setItems] = useState<UploadItem[] | null>(null);
  const [busy, setBusy] = useState(0);
  const [over, setOver] = useState(false);
  const [toDelete, setToDelete] = useState<UploadItem | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    listMyUploads()
      .then((list) => alive && setItems(list))
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, []);

  async function handleFiles(files: FileList | File[]) {
    const list = [...files];
    if (!list.length) return;
    setBusy((b) => b + list.length);
    for (const file of list) {
      try {
        const item = await uploadImage(file, store.getState().userId);
        setItems((prev) => [item, ...(prev ?? [])]);
      } catch (err) {
        toast(err instanceof Error ? err.message : "No se pudo subir la imagen.", "error");
      } finally {
        setBusy((b) => b - 1);
      }
    }
  }

  const use = (item: UploadItem) => {
    placeImage(store.getState(), item);
    if (store.getState().replaceImageId) {
      store.setState({ replaceImageId: null });
      toast("Imagen reemplazada");
    }
  };

  return (
    <div
      className="flex flex-col gap-3"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      {replaceId && (
        <div className="flex items-center justify-between gap-2 rounded-card bg-blue/15 px-3 py-2 text-sm">
          Elige la imagen nueva
          <button type="button" aria-label="Cancelar reemplazo" onClick={() => store.setState({ replaceImageId: null })} className="flex size-7 items-center justify-center rounded-control hover:bg-blue/20">
            <X size={14} />
          </button>
        </div>
      )}

      <input ref={input} type="file" accept={ACCEPTED_IMAGES.join(",")} multiple hidden onChange={(e) => e.target.files && handleFiles(e.target.files).then(() => (e.target.value = ""))} />
      <Button size="lg" enter icon={<Upload size={16} />} onClick={() => input.current?.click()} loading={busy > 0}>
        Subir imágenes
      </Button>
      <p className={cn("rounded-card border border-dashed px-3 py-3 text-center text-xs transition", over ? "border-blue bg-blue/10 text-ink" : "border-line text-ink-faint")}>
        O suelta archivos aquí o directo en el lienzo. PNG, JPG, WEBP o GIF, hasta 20 MB.
      </p>

      {items === null ? (
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="aspect-square rounded-card" />
          ))}
        </div>
      ) : items.length === 0 && !busy ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-ink-faint">
          <ImagePlus size={28} />
          Aún no has subido imágenes.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: busy }, (_, i) => (
            <Skeleton key={`b${i}`} className="aspect-square rounded-card" />
          ))}
          {items.map((it) => (
            <div key={it.id} className="group relative">
              <button
                type="button"
                draggable
                title={`${it.name} · ${it.width}×${it.height} — clic para agregar o arrastra al lienzo`}
                onDragStart={(e) => {
                  e.dataTransfer.setData(DND_UPLOAD, JSON.stringify({ src: it.src, width: it.width, height: it.height }));
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => use(it)}
                className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-card bg-surface-muted p-1.5 transition hover:bg-surface-sunken"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.src} alt={it.name} loading="lazy" className="max-h-full max-w-full rounded-[6px] object-contain" />
              </button>
              <button
                type="button"
                aria-label={`Borrar ${it.name}`}
                onClick={() => setToDelete(it)}
                className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-control bg-surface/90 text-ink-soft opacity-0 shadow-float transition hover:text-danger focus:opacity-100 group-hover:opacity-100"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="¿Borrar esta imagen?"
        description="Se borrará de tus subidas. Si la usas en algún diseño, ahí dejará de verse."
      >
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setToDelete(null)}>Cancelar</Button>
          <Button
            variant="danger"
            onClick={async () => {
              const it = toDelete!;
              setToDelete(null);
              const r = await deleteUpload(it.id);
              if (r.ok) setItems((prev) => (prev ?? []).filter((x) => x.id !== it.id));
              else toast(r.error ?? "No se pudo borrar.", "error");
            }}
          >
            Borrar
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
