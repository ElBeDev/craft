# Meta 4 — Editor

**Objetivo:** un editor intuitivo, rápido y útil para diseños de una página, a la altura de los editores especializados. Los patrones y la investigación están en [04-editor-investigacion.md](04-editor-investigacion.md); la referencia funcional está en [docs/07-editor/](../docs/07-editor/).

**Depende de:** meta 3. Las imágenes y la exportación quedan para la meta 5.

## Decisiones técnicas
- [x] 4.0 **Librería del lienzo: Konva 10.11 + react-konva 19.3.2** (MIT). Polotno, el editor comercial más parecido a Canva, está hecho sobre Konva, lo que valida la elección. Fabric 7 se descartó porque se lleva peor con el estado de React; Polotno y tldraw, por licencia (ver la investigación)
- **Estado:** zustand 5. Un solo store del editor con el documento, la selección, la herramienta, la vista y el historial
- **Historial propio:** instantáneas del documento al confirmar cada acción, no en cada cuadro de un arrastre. Máximo 200 pasos
- **Otras librerías:** `react-colorful` (selector de color), `tinykeys` (atajos), `lucide-react` (íconos) y `nanoid` (ids). Todas MIT o ISC
- **Carga:** el lienzo es solo de cliente: `next/dynamic` con `ssr: false` desde un Client Component (doc `lazy-loading.md` de Next 16.4)
- **Guardado:** Server Action `saveDesignContent(id, data)` con validación y límite de tamaño, debounce de 1 s, indicador de tres estados y aviso al salir con cambios pendientes

## Modelo del documento (`designs.data`, `version: 1`)
```ts
type DesignData = { version: 1; background: string; elements: Element[] }
type Base = { id; type; name?; x; y; rotation; opacity; locked?; hidden? }
type TextEl    = Base & { type: "text"; text; width; autoWidth; fontFamily; fontSize; fontWeight; fontStyle; fill; align; lineHeight; letterSpacing; textTransform? }
type RectEl    = Base & { type: "rect"; width; height; fill; stroke; strokeWidth; cornerRadius }
type EllipseEl = Base & { type: "ellipse"; width; height; fill; stroke; strokeWidth }
type LineEl    = Base & { type: "line"; points: number[]; stroke; strokeWidth; dash? }
type GroupEl   = Base & { type: "group"; children: Element[] }
// image (meta 5)
```
Se valida al cargar y al guardar (`parseDesignData`). Las versiones futuras se migran desde `version`.

## Etapas

### 4A — Núcleo del lienzo
- [x] Modelo, validación y store con historial (deshacer y rehacer; un arrastre = un paso)
- [x] Lienzo con zoom hacia el cursor (Ctrl/⌘ + rueda y pinch), paneo (rueda, Espacio + arrastrar, H), ajustar a pantalla (⇧1) y porcentaje editable abajo
- [x] Render de texto, rectángulo, elipse, línea y grupo
- [x] Selección: clic, Shift + clic, marco de selección y Esc. Lo bloqueado y oculto no se selecciona en el lienzo
- [x] Transformador: Shift mantiene proporción y salta 15° al rotar; Alt escala desde el centro; medidas y ángulo en vivo
- [x] Empujar con flechas (1 px; Shift = 10 px), eliminar, duplicar, copiar y pegar
- [x] Guardado automático + indicador "Guardando… / Guardado / Sin conexión" + aviso al salir
- **Acepta si:** creas formas y texto, los mueves, transformas y deshaces; recargas la página y todo sigue igual

### 4B — Herramientas, paneles y barra contextual
- [x] Riel izquierdo (Texto, Elementos, Capas) con panel plegable
- [x] Panel Texto: Título, Subtítulo y Cuerpo, más combinaciones prediseñadas. Clic inserta al centro y arrastrar coloca donde se suelta
- [x] Panel Elementos: formas básicas y líneas, con la misma inserción
- [x] Herramientas con atajo: V, T, R, O, L. T y clic = texto de ancho automático; T y arrastrar = texto de ancho fijo; R/O/L dibujan arrastrando
- [x] Barra contextual fija sobre el lienzo, según la selección. Texto: fuente, tamaño, color, negrita, cursiva, alineación, interlineado, espaciado y mayúsculas. Formas: relleno, borde, grosor y radio. Todos: opacidad, orden y bloquear
- [x] Panel "Posición" plegable a la derecha: X, Y, W, H, rotación, alinear con la página y entre elementos, y distribuir
- [x] Selector de color: HEX, opacidad, recientes y colores del documento
- [x] Fondo del diseño editable (clic en vacío → barra contextual del fondo)
- **Acepta si:** con el ratón y sin atajos se puede hacer un post completo con títulos y formas

### 4C — Texto de primera
- [x] Edición en el lugar con doble clic (textarea encima, mismo estilo, Esc o clic fuera confirma)
- [x] Asas laterales = ancho y reacomodo; esquinas = escalan el tamaño de fuente
- [x] Fuentes: una lista curada de Google Fonts cargada bajo demanda con `FontFace`. El lienzo se vuelve a dibujar cuando la fuente carga
- [x] ⇧⌘. / ⇧⌘, cambian el tamaño
- **Acepta si:** el texto se ve igual en el lienzo y en la edición, sin saltos

### 4D — Precisión y organización
- [x] Snapping a bordes y centros de la página y de otros elementos: guías magenta, umbral de 8 px de pantalla, ⌘/Ctrl lo desactiva
- [x] Panel de capas: reordenar arrastrando, renombrar con doble clic, ojo y candado, agrupar y desagrupar (⌘G / ⇧⌘G), doble clic entra al grupo
- [x] Orden: ⌘] / ⌘[ y ⌥⌘] / ⌥⌘[
- [x] Menú contextual (clic derecho) según la selección
- [x] Hoja de atajos con "?"
- **Acepta si:** alinear y ordenar 10 elementos es rápido y predecible

### 4E — Pulido
- [x] Rendimiento: capa de contenido separada de la capa de controles, y `listening:false` en guías. Probado con 200 elementos (ver Resultado 4E)
- [x] Estados vacíos: pista en el lienzo ("Pulsa T para escribir o elige algo del panel")
- [x] Accesibilidad: foco visible en paneles, `prefers-reduced-motion` y botones con `aria-label`
- [ ] Prueba completa en producción

## Resultado parcial (2026-11-27)
- **4A ✅ y 4B ✅**, probadas en Chrome (local):
  - Insertar título y combinaciones; deshacer.
  - Arrastrar.
  - Dibujar un rectángulo con R.
  - Editar texto con doble clic y Esc.
  - Escalar texto por la esquina: la fuente crece sin deformarse.
  - Recargar: todo persiste.
  - Marco de selección; zoom + y ⇧1.
  - Cambiar la fuente a Bebas Neue (carga bajo demanda).
  - Alinear al centro de la página.
  - Cambiar color con el selector.
  - Fondo editable sin selección.
- Archivos:
  - `src/editor/` (model, store, insert, fonts, text-editor, use-autosave, use-shortcuts)
  - `src/editor/canvas/` (canvas, element-node, transform)
  - `src/editor/ui/` (side-panel, layers-panel, bottom-bar, context-toolbar, position-panel, color-picker, shortcuts-dialog)
- Aprendizajes:
  - tinykeys 4 ignora por defecto las teclas mantenidas (`event.repeat`); se pasa `ignore` propio para poder empujar manteniendo una flecha.
  - Un selector de zustand que devuelve un arreglo nuevo causa un ciclo infinito: se selecciona `doc` y se deriva con `useMemo`.
  - El Transformer de Konva mueve todos los nodos seleccionados y cada uno dispara su `dragend`: se juntan en un solo paso con `requestAnimationFrame`.
  - El store es por editor (contexto), no global, porque Next mantiene ocultas las rutas visitadas (`<Activity>`).
- **No probado aún:** pinch en trackpad, Espacio + arrastrar, empujar con flechas, copiar y pegar, distribuir, rotación con Shift.

### Resultado 4D (2026-11-27) ✅
- **Guías magnéticas:** se ajustan a bordes y centros de la página y de los demás elementos, con umbral de 8 px de pantalla; ⌘/Ctrl las desactiva. Se aplican a toda la selección en un microtask después de que Konva mueve los nodos y antes de dibujar. Prueba: al soltar cerca del centro, el rectángulo quedó en X = 327.77 = (1080 − 424.45) / 2.
- **Grupos:**
  - ⌘G agrupa, ⇧⌘G desagrupa (respeta la rotación del grupo).
  - Doble clic o Enter entran al grupo; ⇧Enter sale.
  - Los hijos seleccionados se arrastran solos.
  - El panel Posición muestra coordenadas de página para los hijos.
- **Capas:**
  - Árbol con grupos desplegables.
  - Reordenar arrastrando (probado simulando los eventos de arrastre: la herramienta del navegador no genera arrastre HTML5 real).
  - Renombrar con doble clic; ojo y candado.
- **Menú contextual:** cambia según la selección; con nada seleccionado ofrece pegar, seleccionar todo y zoom.
- **También probado:** 5 empujes con flechas = 1 solo paso de deshacer; copiar y pegar (copia desplazada 24 px).
- ~~Pendiente: snapping al redimensionar; editar texto dentro de un grupo~~ → hechos el 2026-11-27 (ver Resultado 4E).

### Resultado 4E y pendientes de 4D (2026-11-27)
- **Guías al redimensionar** (`anchorDragBoundFunc` del Transformer): el asa que se arrastra se ajusta a bordes y centros de la página y de los demás elementos, solo en los ejes que mueve esa asa; muestra la guía magenta. No actúa al girar, con la selección girada ni con ⌘/Ctrl. Prueba: al soltar el asa derecha a ≈6 px del borde de la foto, el rectángulo terminó exactamente en x = 648, el borde de la foto.
- **Editar texto dentro de un grupo:** doble clic entra al grupo y selecciona el texto; un segundo doble clic (o Enter) lo edita. El cuadro de edición se coloca con `pagePlacement` (compone la posición y el giro de los grupos). Probado con el grupo sin girar y girado 30°: el cuadro queda encima del texto, y el cambio se guarda en el hijo del grupo.
- **Arreglo:** Enter en un campo numérico (p. ej. rotación) también disparaba el atajo Enter (entrar al grupo), porque el campo se desenfoca antes de que la tecla llegue a la ventana. Los atajos ahora revisan también dónde nació la tecla.
- **Aprendizaje (otra vez):** un selector de zustand que devuelve un objeto nuevo en cada lectura (`pagePlacement`) causa un ciclo infinito; se selecciona `doc.elements` y se deriva con `useMemo`.
- **Rendimiento con 200 elementos** (diseño de prueba con 50 textos, 50 elipses y 100 rectángulos; arrastre simulado de 90 cuadros con eventos de ratón):

  | Prueba | Mediana por cuadro | p95 | Guardar al soltar |
  |---|---|---|---|
  | Dibujar la capa de contenido | 1.1 ms | — | — |
  | Arrastrar 1 elemento (desarrollo) | 16.7 ms (60 fps) | 28.7 ms | 34 ms |
  | Arrastrar los 200 seleccionados (desarrollo) | 16.7 ms (60 fps) | 35.1 ms | 32 ms |
  | Dibujar la capa (producción) | 0.9 ms | — | — |
  | Arrastrar 1 elemento (producción) | 16.6 ms (60 fps) | 17.6 ms | 33 ms |
  | Arrastrar los 200 seleccionados (producción) | 16.7 ms (60 fps) | 17.5 ms | 32 ms |

  **Conclusión:** fluido con 200 elementos; no hace falta optimizar más por ahora. El diseño de prueba «Prueba 200 elementos» quedó en la cuenta `demo`.

## Para después (metas 5 y 6)
Imágenes, marcos y recorte; reemplazar imagen arrastrando; medir distancias con Alt; paleta de comandos (⌘K o "/"); cuentagotas; paleta de marca; páginas; historial de versiones; degradados; reglas y guías; cola local sin conexión.

## Listo cuando
Las etapas 4A–4D están completas y probadas en producción, y hacer un post con varios textos y formas se siente fluido y predecible.
