"use client";

export type BgProgress =
  | { stage: "download"; progress: number; loaded: number; total: number }
  | { stage: "processing" };

type Backend = { device: "webgpu" | "wasm"; dtype: "fp16" | "fp32"; model: string };
export type BgResult = { blob: Blob; width: number; height: number; ms: number; backend: Backend["device"]; portrait: boolean };

/**
 * Orden: BiRefNet lite a 512 px (MIT, uso general: personas, productos y
 * objetos) en la GPU; si no hay WebGPU o falla, el mismo modelo en el
 * procesador (WASM); y como último recurso MODNet (Apache-2.0, 13 MB, retratos).
 * La versión de 1024 px no cabe en la memoria del navegador ni en el límite
 * de 10 storage buffers de las GPU de Apple; la de 512 px usa 7.
 */
const BIREFNET = "studioludens/birefnet-lite-512";
const BACKENDS: Backend[] = [
  { device: "webgpu", dtype: "fp16", model: BIREFNET },
  { device: "wasm", dtype: "fp16", model: BIREFNET }, // mismo archivo que en la GPU: no se descarga dos veces
  { device: "wasm", dtype: "fp32", model: "Xenova/modnet" },
];
const PREF_KEY = "craft:bg-backend-v4";

let worker: Worker | null = null;
let workerBackend = -1;
let nextId = 1;

/** Primer motor a intentar: el que ya funcionó en este navegador, o el primero disponible. */
function firstBackend() {
  try {
    const saved = localStorage.getItem(PREF_KEY);
    const n = saved === null ? NaN : Number(saved);
    if (Number.isInteger(n) && n >= 0 && n < BACKENDS.length) return n;
  } catch {}
  return typeof navigator !== "undefined" && "gpu" in navigator ? 0 : 1;
}

function workerFor(index: number) {
  if (worker && workerBackend === index) return worker;
  worker?.terminate();
  worker = new Worker(new URL("./bg-removal.worker.ts", import.meta.url), { type: "module" });
  workerBackend = index;
  return worker;
}

function attempt(index: number, blob: Blob, onProgress?: (p: BgProgress) => void): Promise<BgResult> {
  const w = workerFor(index);
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const onMessage = (e: MessageEvent) => {
      const m = e.data;
      if (m.type === "download") return onProgress?.({ stage: "download", progress: m.progress, loaded: m.loaded, total: m.total });
      if (m.id !== id) return;
      if (m.type === "processing") return onProgress?.({ stage: "processing" });
      w.removeEventListener("message", onMessage);
      if (m.type === "done") resolve({ blob: m.blob, width: m.width, height: m.height, ms: m.ms, backend: BACKENDS[index].device, portrait: BACKENDS[index].model !== BIREFNET });
      else reject(new Error(m.detail || "error"));
    };
    w.addEventListener("message", onMessage);
    w.postMessage({ id, blob, backend: BACKENDS[index] });
  });
}

/**
 * Quita el fondo de una imagen. Prueba los motores en orden con un worker
 * nuevo para cada uno, y recuerda en este navegador el que funcionó.
 */
export async function removeBackground(blob: Blob, onProgress?: (p: BgProgress) => void): Promise<BgResult> {
  const errors: string[] = [];
  for (let i = firstBackend(); i < BACKENDS.length; i++) {
    try {
      const result = await attempt(i, blob, onProgress);
      if (errors.length) console.warn("[quitar fondo] motores que fallaron antes:", errors.join(" | "));
      try {
        localStorage.setItem(PREF_KEY, String(i));
      } catch {}
      return result;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }
  // Detalle técnico para depurar (en la consola, no en la interfaz).
  console.error("[quitar fondo]", errors.join(" | "));
  try {
    localStorage.removeItem(PREF_KEY);
  } catch {}
  throw new Error("Este navegador no pudo procesar la imagen. Prueba con una imagen más pequeña o con Chrome actualizado.");
}
