"use client";

import { ImagePlus, Plus, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { HexColorInput, HexColorPicker } from "react-colorful";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Card, Skeleton } from "@/components/ui/misc";
import { Popover } from "@/components/ui/popover";
import { toast } from "@/components/ui/toast";
import { ensureFont, FONTS } from "@/editor/fonts";
import { ACCEPTED_IMAGES, uploadImage } from "@/editor/uploads";
import { BRAND_LIMITS, BRAND_STYLES, type BrandKit, type BrandStyle } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { saveBrand } from "@/server/brand-actions";
import { listMyUploads, type UploadItem } from "@/server/upload-actions";

const WEIGHTS = [400, 500, 600, 700, 800];

/** Editor del kit de marca: cada cambio se guarda solo (con una pequeña espera). */
export function BrandEditor({ initial, userId }: { initial: BrandKit; userId: string }) {
  const [kit, setKit] = useState(initial);
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [logoPicker, setLogoPicker] = useState(false);

  useEffect(() => {
    BRAND_STYLES.forEach((s) => ensureFont(kit.fonts[s.key].family));
  }, [kit.fonts]);

  function update(next: BrandKit) {
    setKit(next);
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await saveBrand(next);
      setStatus(r.ok ? "saved" : "error");
      if (!r.ok) toast(r.error, "error");
    }, 450);
  }

  const setColor = (i: number, patch: Partial<BrandKit["colors"][number]>) =>
    update({ ...kit, colors: kit.colors.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const setFont = (key: BrandStyle, patch: Partial<BrandKit["fonts"][BrandStyle]>) =>
    update({ ...kit, fonts: { ...kit.fonts, [key]: { ...kit.fonts[key], ...patch } } });

  return (
    <>
      <Card className="flex flex-wrap items-end justify-between gap-3 p-6 sm:p-8">
        <div>
          <h1 className="text-[28px] font-medium tracking-[-0.02em] sm:text-[34px]">Kit de marca</h1>
          <p className="mt-1 max-w-prose text-sm text-ink-soft">Tus colores, fuentes y logos, a un clic en el panel «Marca» del editor.</p>
        </div>
        <span className={cn("flex items-center gap-1.5 text-xs", status === "error" ? "text-danger" : "text-ink-faint")} aria-live="polite">
          <span className={cn("size-1.5 rounded-full", status === "saved" ? "bg-green" : status === "saving" ? "animate-pulse bg-blue" : "bg-orange")} />
          {status === "saved" ? "Guardado" : status === "saving" ? "Guardando…" : "Error al guardar"}
        </span>
      </Card>

      {/* Colores */}
      <Card className="p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium">Colores</h2>
            <p className="text-sm text-ink-soft">Hasta {BRAND_LIMITS.colors}. Ponles nombre para recordar su uso.</p>
          </div>
          <Button
            variant="outline"
            icon={<Plus size={15} />}
            disabled={kit.colors.length >= BRAND_LIMITS.colors}
            onClick={() => update({ ...kit, colors: [...kit.colors, { hex: "#5c8afd" }] })}
          >
            Agregar color
          </Button>
        </div>
        {kit.colors.length === 0 ? (
          <p className="mt-5 rounded-card border border-dashed border-line px-4 py-8 text-center text-sm text-ink-faint">Aún no hay colores. Agrega los de tu marca.</p>
        ) : (
          <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5">
            {kit.colors.map((c, i) => (
              // Índice como key: el nombre es un campo controlado, así que al quitar un color nada se desacomoda
              // y el selector no se cierra mientras se arrastra.
              <li key={i} className="group relative flex flex-col overflow-hidden rounded-card bg-surface-muted">
                <Popover
                  label={`Cambiar ${c.name || c.hex}`}
                  align="start"
                  triggerClassName="h-24 w-full transition hover:opacity-90"
                  trigger={<span className="block size-full" style={{ background: c.hex }} />}
                  className="w-[244px]"
                >
                  <div className="flex flex-col gap-3">
                    <HexColorPicker color={c.hex} onChange={(hex) => setColor(i, { hex })} style={{ width: "100%", height: 150 }} />
                    <HexColorInput
                      color={c.hex}
                      prefixed
                      onChange={(hex) => /^#[0-9a-f]{6}$/i.test(hex) && setColor(i, { hex })}
                      className="h-8 rounded-control border border-line bg-surface-muted px-2 font-mono text-sm uppercase focus:border-ink focus:outline-none"
                    />
                  </div>
                </Popover>
                <div className="flex flex-col gap-0.5 bg-surface p-2.5">
                  <input
                    aria-label="Nombre del color"
                    placeholder="Sin nombre"
                    value={c.name ?? ""}
                    maxLength={40}
                    onChange={(e) => setColor(i, { name: e.target.value || undefined })}
                    onBlur={(e) => e.target.value !== e.target.value.trim() && setColor(i, { name: e.target.value.trim() || undefined })}
                    className="w-full rounded px-1 text-sm font-medium placeholder:text-ink-faint hover:bg-surface-muted focus:bg-surface-muted focus:outline-none"
                  />
                  <span className="px-1 font-mono text-xs uppercase text-ink-faint">{c.hex}</span>
                </div>
                <button
                  type="button"
                  aria-label={`Quitar ${c.name || c.hex}`}
                  onClick={() => update({ ...kit, colors: kit.colors.filter((_, j) => j !== i) })}
                  className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-control bg-surface/90 text-ink-soft opacity-0 shadow-float transition hover:text-danger focus:opacity-100 group-hover:opacity-100"
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Fuentes */}
      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-medium">Fuentes</h2>
        <p className="text-sm text-ink-soft">Una por estilo. En el editor puedes insertarlas o aplicarlas a todo el diseño.</p>
        <ul className="mt-5 flex flex-col gap-2.5">
          {BRAND_STYLES.map((s) => {
            const f = kit.fonts[s.key];
            return (
              <li key={s.key} className="flex flex-wrap items-center gap-3 rounded-card bg-surface-muted p-4">
                <span className="w-24 shrink-0 text-2xs font-semibold uppercase tracking-wider text-ink-faint">{s.label}</span>
                <span className="min-w-0 flex-1 truncate" style={{ fontFamily: `"${f.family}"`, fontWeight: f.weight, fontSize: Math.round(s.size / 2.6) }}>
                  {s.sample}
                </span>
                <select
                  aria-label={`Fuente de ${s.label}`}
                  value={f.family}
                  onChange={(e) => setFont(s.key, { family: e.target.value })}
                  className="h-9 rounded-control border border-line bg-surface px-2 text-sm focus:border-ink focus:outline-none"
                >
                  {FONTS.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
                <select
                  aria-label={`Peso de ${s.label}`}
                  value={f.weight}
                  onChange={(e) => setFont(s.key, { weight: Number(e.target.value) })}
                  className="h-9 rounded-control border border-line bg-surface px-2 text-sm focus:border-ink focus:outline-none"
                >
                  {WEIGHTS.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Logos */}
      <Card className="p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium">Logos</h2>
            <p className="text-sm text-ink-soft">Mejor en PNG con fondo transparente. Hasta {BRAND_LIMITS.logos}.</p>
          </div>
          <Button variant="outline" icon={<ImagePlus size={15} />} disabled={kit.logos.length >= BRAND_LIMITS.logos} onClick={() => setLogoPicker(true)}>
            Agregar logo
          </Button>
        </div>
        {kit.logos.length === 0 ? (
          <p className="mt-5 rounded-card border border-dashed border-line px-4 py-8 text-center text-sm text-ink-faint">Aún no hay logos.</p>
        ) : (
          <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5">
            {kit.logos.map((l) => (
              <li key={l.src} className="group relative flex aspect-square items-center justify-center rounded-card bg-[repeating-conic-gradient(#f0ece6_0_25%,#fff_0_50%)] bg-[length:16px_16px] p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.src} alt={l.name} className="max-h-full max-w-full object-contain" />
                <button
                  type="button"
                  aria-label={`Quitar ${l.name}`}
                  onClick={() => update({ ...kit, logos: kit.logos.filter((x) => x.src !== l.src) })}
                  className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-control bg-surface/90 text-ink-soft opacity-0 shadow-float transition hover:text-danger focus:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <LogoPicker
        open={logoPicker}
        userId={userId}
        taken={new Set(kit.logos.map((l) => l.src))}
        onClose={() => setLogoPicker(false)}
        onPick={(it) => {
          setLogoPicker(false);
          update({ ...kit, logos: [...kit.logos, { src: it.src, width: it.width, height: it.height, name: it.name }] });
        }}
      />
    </>
  );
}

/** Elegir un logo de las subidas (o subir uno nuevo). */
function LogoPicker({
  open,
  userId,
  taken,
  onClose,
  onPick,
}: {
  open: boolean;
  userId: string;
  taken: Set<string>;
  onClose: () => void;
  onPick: (it: UploadItem) => void;
}) {
  const [items, setItems] = useState<UploadItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    listMyUploads().then((l) => alive && setItems(l)).catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} title="Agregar logo" description="Elige una de tus imágenes o sube una nueva." className="w-[min(560px,calc(100vw-24px))]">
      <input
        ref={input}
        type="file"
        accept={ACCEPTED_IMAGES.join(",")}
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            onPick(await uploadImage(file, userId));
          } catch (err) {
            toast(err instanceof Error ? err.message : "No se pudo subir.", "error");
          } finally {
            setBusy(false);
          }
        }}
      />
      <div className="mt-4 flex flex-col gap-3">
        <Button enter icon={<Upload size={15} />} loading={busy} onClick={() => input.current?.click()}>
          Subir logo
        </Button>
        <div className="grid max-h-[50vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
          {items === null
            ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-square rounded-card" />)
            : items
                .filter((it) => !taken.has(it.src))
                .map((it) => (
                  <button key={it.id} type="button" title={it.name} onClick={() => onPick(it)} className="flex aspect-square items-center justify-center rounded-card bg-surface-muted p-2 hover:bg-surface-sunken">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.src} alt={it.name} className="max-h-full max-w-full object-contain" />
                  </button>
                ))}
        </div>
        {items?.length === 0 && <p className="text-center text-sm text-ink-faint">Todavía no has subido imágenes.</p>}
      </div>
    </Dialog>
  );
}
