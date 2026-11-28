/// <reference lib="webworker" />
/**
 * Quitar fondo en un Web Worker (meta 11), para no congelar el editor.
 * Modelo: BiRefNet lite a 512 px (MIT) con transformers.js (Apache-2.0). El modelo se
 * descarga una vez y queda en la caché del navegador; la imagen nunca sale
 * del equipo.
 *
 * Cada worker usa un solo motor (WebGPU o WASM): una vez que ONNX Runtime
 * arranca con WebGPU ya no cambia de motor en ese mismo worker, así que el
 * respaldo se hace con un worker nuevo (ver remove-background.ts).
 */
import { env, pipeline, RawImage } from "@huggingface/transformers";

type Segmenter = (image: RawImage) => Promise<RawImage>;
type Backend = { device: "webgpu" | "wasm"; dtype: "fp16" | "fp32"; model: string };

let segmenter: Promise<Segmenter> | null = null;

/**
 * El navegador crea el dispositivo de la GPU con límites "por defecto", que
 * pueden ser menores que los del hardware. Se pide el dispositivo con los
 * límites reales del adaptador y se le pasa a ONNX Runtime.
 */
async function prepareWebGPU() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gpu = (navigator as any).gpu;
  const adapter = await gpu?.requestAdapter({ powerPreference: "high-performance" });
  if (!adapter) throw new Error("WebGPU no disponible");
  const L = adapter.limits;
  const device = await adapter.requestDevice({
    requiredFeatures: adapter.features.has("shader-f16") ? ["shader-f16"] : [],
    requiredLimits: {
      maxStorageBuffersPerShaderStage: L.maxStorageBuffersPerShaderStage,
      maxStorageBufferBindingSize: L.maxStorageBufferBindingSize,
      maxBufferSize: L.maxBufferSize,
      maxComputeWorkgroupStorageSize: L.maxComputeWorkgroupStorageSize,
      maxComputeInvocationsPerWorkgroup: L.maxComputeInvocationsPerWorkgroup,
      maxComputeWorkgroupSizeX: L.maxComputeWorkgroupSizeX,
      maxComputeWorkgroupSizeY: L.maxComputeWorkgroupSizeY,
      maxComputeWorkgroupSizeZ: L.maxComputeWorkgroupSizeZ,
    },
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (env.backends.onnx as any).webgpu.device = device;
}

async function getSegmenter(backend: Backend) {
  if (!segmenter && backend.device === "webgpu") await prepareWebGPU();
  segmenter ??= pipeline("background-removal", backend.model, {
    device: backend.device,
    dtype: backend.dtype,
    progress_callback: (info: { status: string; progress?: number; loaded?: number; total?: number }) => {
      if (info.status === "progress_total") {
        self.postMessage({ type: "download", progress: info.progress ?? 0, loaded: info.loaded ?? 0, total: info.total ?? 0 });
      }
    },
  }) as unknown as Promise<Segmenter>;
  return segmenter;
}

self.onmessage = async (e: MessageEvent<{ id: number; blob: Blob; backend: Backend }>) => {
  const { id, blob, backend } = e.data;
  try {
    const run = await getSegmenter(backend);
    self.postMessage({ type: "processing", id });
    const image = await RawImage.fromBlob(blob);
    const started = performance.now();
    const output = await run(image);
    const png: Blob = await output.toBlob("image/png");
    self.postMessage({ type: "done", id, blob: png, width: output.width, height: output.height, ms: Math.round(performance.now() - started) });
  } catch (err) {
    self.postMessage({ type: "error", id, detail: `${backend.device}/${backend.dtype}: ${err instanceof Error ? err.message : String(err)}`.slice(0, 600) });
  }
};
