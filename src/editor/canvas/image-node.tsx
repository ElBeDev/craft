"use client";

import Konva from "konva";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Image as KImage, Rect } from "react-konva";
import { NO_FILTERS, type ImageEl } from "../model";
import { getImagesVersion, isImageReady, loadImage, subscribeImages } from "../uploads";

type Common = Record<string, unknown>;

/** Imagen con recorte y filtros. Mientras carga, muestra un bloque gris. */
export function ImageNode({ el, common }: { el: ImageEl; common: Common }) {
  useSyncExternalStore(subscribeImages, getImagesVersion, () => 0);
  const img = loadImage(el.src);
  const ready = isImageReady(el.src);
  const ref = useRef<Konva.Image>(null);
  const f = el.filters ?? NO_FILTERS;
  const hasFilters = f.brightness !== 0 || f.contrast !== 0 || f.saturation !== 0 || f.blur > 0 || f.grayscale;

  // Konva aplica filtros sobre una caché del nodo; se rehace al cambiar algo.
  useEffect(() => {
    const node = ref.current;
    if (!node || !ready) return;
    if (hasFilters) node.cache({ pixelRatio: Math.min(2, window.devicePixelRatio || 1) });
    else node.clearCache();
    node.getLayer()?.batchDraw();
  }, [ready, hasFilters, f.brightness, f.contrast, f.saturation, f.blur, f.grayscale, el.width, el.height, el.crop?.x, el.crop?.y, el.crop?.width, el.crop?.height]);

  if (!ready || !img) {
    return <Rect {...common} width={el.width} height={el.height} fill="#e8e2d9" />;
  }

  const filters = [
    ...(f.brightness ? [Konva.Filters.Brighten] : []),
    ...(f.contrast ? [Konva.Filters.Contrast] : []),
    ...(f.saturation ? [Konva.Filters.HSL] : []),
    ...(f.blur ? [Konva.Filters.Blur] : []),
    ...(f.grayscale ? [Konva.Filters.Grayscale] : []),
  ];
  const crop = el.crop ?? { x: 0, y: 0, width: el.naturalWidth, height: el.naturalHeight };

  return (
    <KImage
      ref={ref}
      {...common}
      image={img}
      width={el.width}
      height={el.height}
      cropX={crop.x}
      cropY={crop.y}
      cropWidth={crop.width}
      cropHeight={crop.height}
      filters={filters}
      brightness={f.brightness / 100}
      contrast={f.contrast}
      saturation={f.saturation / 50}
      blurRadius={f.blur}
    />
  );
}
