# Meta 11 — Quitar fondo (en el navegador, sin API)

**Objetivo:** botón "Quitar fondo" en las imágenes del editor, como en Canva o Photopea. Sin costo por uso y sin mandar la foto a ningún servicio. Referencia: [docs/03-inteligencia-artificial/quitar-fondo.md](../docs/03-inteligencia-artificial/quitar-fondo.md).

**Decisión del usuario (2026-11-27):** la IA de texto con Claude queda para después. Quitar fondos se hace con una herramienta existente de uso común.

## Elección de herramienta (licencias revisadas el 2026-11-27)

| Opción | Licencia | Tamaño | Veredicto |
|---|---|---|---|
| `@imgly/background-removal` 1.7 (la más popular) | Propia (AGPL o comercial) | — | ❌ Obligaría a publicar el código de Craft |
| RMBG 1.4 / 2.0 (Bria) | No comercial | 44 MB–1 GB | ❌ Licencia restrictiva |
| ISNet (onnx-community) | AGPL-3.0 | 44–176 MB | ❌ AGPL |
| MODNet (Xenova) | Apache-2.0 | 7–13 MB | Solo retratos de personas |
| BiRefNet lite 1024 px (onnx-community) | MIT | 115 MB (fp16) | ❌ No cabe: en la GPU de Apple necesita 11 storage buffers (tope 10) y en WASM se queda sin memoria |
| **BiRefNet lite 512 px (studioludens/birefnet-lite-512)** | **MIT** | **98 MB (fp16)** | ✅ **Elegido:** mismo modelo de uso general (personas, productos, objetos), exportado a 512 px; usa 7 storage buffers |

- **Motor:** `@huggingface/transformers` (Apache-2.0). Usa WebGPU cuando el navegador lo tiene y, si no, WASM.
- **El modelo se descarga una sola vez** (≈98 MB, desde Hugging Face) y queda en la caché del navegador. **La foto nunca sale del equipo.**
- **Corre en un Web Worker** para que el editor no se congele mientras procesa.

## Flujo
1. Seleccionar una imagen y presionar "Quitar fondo" en la barra contextual.
2. Un diálogo muestra el progreso: la descarga del modelo la primera vez y luego el procesamiento.
3. El resultado, un PNG con transparencia, se sube como **una imagen nueva** en Subidas («nombre-sin-fondo.png»). La original no se toca.
4. La imagen del diseño cambia al archivo nuevo, conservando tamaño, posición y recorte. Se puede deshacer con ⌘Z.

## Tareas
- [x] 11.1 Instalar `@huggingface/transformers` y leer su API de `background-removal` en la versión instalada
- [x] 11.2 Worker `bg-removal.worker.ts`: carga el modelo (WebGPU o WASM), procesa y devuelve un PNG con alfa, avisando el progreso
- [x] 11.3 Botón "Quitar fondo" en la barra de imagen y diálogo de progreso; manejo de errores (sin WebGPU, memoria, cancelar)
- [x] 11.4 Subir el resultado y reemplazar el `src` conservando la caja y el recorte (un paso de deshacer)
- [x] 11.5 Verificar en Chrome con la foto de prueba y con una foto con un objeto sobre fondo; medir el tiempo de la primera vez y de las siguientes

## Resultado (2026-11-27) ✅
- Archivos: `src/editor/bg-removal.worker.ts`, `src/editor/remove-background.ts`, `src/editor/ui/remove-bg-dialog.tsx` y el botón en `context-toolbar.tsx`.
- **Motores, en orden** (el que funcionó se recuerda en el navegador, `localStorage` `craft:bg-backend-v4`):
  1. BiRefNet lite 512 px en la **GPU** (WebGPU, fp16).
  2. El mismo modelo en el **procesador** (WASM, fp16: el mismo archivo, no se descarga dos veces).
  3. MODNet (Apache-2.0, 13 MB, retratos) como último recurso; el aviso dice "modo retrato" para que se pueda deshacer.
- **Cada intento usa un worker nuevo:** una vez que ONNX Runtime arranca con WebGPU en un worker ya no cambia de motor.
- **Lo que se descartó al probar en la Mac del usuario (Chrome, GPU Apple Metal 3):**
  - BiRefNet de 1024 px en WebGPU: "Too many storage buffers in shader. Current: 11, Max is 10". El tope de 10 es del hardware (leído en `adapter.limits`), así que pedir límites más altos no ayuda.
  - BiRefNet de 1024 px en WASM: `std::bad_alloc` (memoria). Su ONNX tiene la entrada fija en 1024, así que no se puede reducir desde el procesador de imágenes.
  - MODNet solo: rápido (≈1.1 s), pero quitó el cuadrado verde de la imagen de prueba.
- **Medido con la imagen de prueba (degradado con un círculo y un cuadrado):** los dos objetos se conservan y el degradado se quita; bordes limpios.
  - GPU: primera vez = descarga de 98 MB + carga; después ≈1.7 s.
  - Procesador (forzado): ≈12–18 s.
- **Licencia:** MIT (copyright ZhengPeng y Studio Ludens). El modelo se descarga de Hugging Face en el navegador; no se redistribuye en el repo.
- **Producción:** probado en Chrome en https://craft-delta-nine.vercel.app (≈8 s la primera vez, incluida la descarga del modelo); logs sin errores. Commit `5f38674`.
- Las pruebas dejaron imágenes «…-sin-fondo.png» en las Subidas de `demo`; el diseño se dejó como estaba (⌘Z).

## Listo cuando
Una foto queda sin fondo dentro del diseño, el resultado aparece en Subidas y la original sigue intacta.
