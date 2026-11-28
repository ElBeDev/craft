# Meta 10 — Redimensionar un diseño a otro formato

**Objetivo:** pasar un diseño a otro formato (por ejemplo, de post a historia o de historia a presentación) sin rehacerlo. Los elementos se reacomodan solos para que encajen en la nueva proporción. Sin IA. Referencia: [docs/03-inteligencia-artificial/magic-switch.md](../docs/03-inteligencia-artificial/magic-switch.md).

**Depende de:** metas 3, 4 y 9 (páginas).

## Decisiones
- **Botón "Cambiar tamaño"** en la barra del editor, que abre un diálogo:
  - Formatos preestablecidos con su vista proporcional, o medidas personalizadas.
  - **"Crear una copia"** (recomendado, como en Canva; el original queda igual) o **"Cambiar este diseño"**.
  - Antes de redimensionar se guarda lo último del lienzo.
- **Algoritmo de reacomodo** (`src/editor/resize.ts`, función pura y probada con un script). Para cada página:
  - `rx = anchoNuevo / anchoViejo`, `ry = altoNuevo / altoViejo` y `s = min(rx, ry)` (escala uniforme para no deformar).
  - Cada elemento de primer nivel **conserva su posición relativa**: el centro de su caja se mueve a `(cx·rx, cy·ry)` y su tamaño se escala por `s`.
  - **Fondos a sangre:** una forma que cubre ≥ 90 % de la página en ambos ejes se estira con `rx` y `ry` para seguir cubriéndola.
  - **Bandas:** una forma o línea que cubre ≥ 90 % del ancho estira el ancho (`rx`) y escala el alto por `s`. Lo mismo al revés para las bandas verticales.
  - **Texto:** se escalan la fuente, el ancho y el espaciado por `s`.
  - **Imágenes:** se escalan por `s` y conservan su recorte.
  - **Grupos:** se escalan completos por `s`.
  - Al final se ajusta cada elemento para que no quede fuera de la página, si cabe.
- **La copia** se llama «Título (Formato)» y se abre en el editor. **Cambiar este diseño** actualiza tamaño, tipo y contenido, y recarga el editor (el `key` del editor cambia con `updatedAt`).
- Las miniaturas se regeneran solas al abrir el editor.

## Tareas
- [x] 10.1 `resizeDesign(data, from, to)` puro, con las reglas de arriba
- [x] 10.2 Script de prueba: redimensionar las plantillas de inicio (post → historia, historia → presentación) y revisar que nada quede fuera ni deformado
- [x] 10.3 Server Action `resizeDesignTo(id, { kind | custom }, mode)`: valida dueño y medidas, crea la copia o actualiza el diseño, y abre el editor
- [x] 10.4 Diálogo "Cambiar tamaño" en el editor
- [x] 10.5 Verificar en el navegador: post de varias páginas → historia (copia) y presentación → post (cambiar este)

## Resultado (2026-11-27) ✅
- Archivos: `src/editor/resize.ts`, `src/editor/ui/resize-dialog.tsx`; `resizeDesignTo` en `design-actions.ts`; `saveLocked` en el store y el autoguardado.
- **El algoritmo evolucionó al probarlo con un diseño real:**
  1. Cada elemento por su cuenta → separaba la foto y el rectángulo que estaban encimados a propósito. **Se agregaron grupos visuales:** los elementos que se enciman se mueven como unidad.
  2. Anclaje a bordes también para bloques grandes → el diseño quedaba pegado abajo con medio lienzo vacío. **Se limitó:** un bloque de 50 % o más del eje conserva su centro proporcional.
  3. Lo que ya se salía de la página en el original (decoración a sangre) se respeta.
- **Riesgo evitado:** con "Cambiar este diseño", al desmontarse el editor viejo su autoguardado habría guardado el contenido viejo encima del redimensionado. Ahora se guarda primero, se bloquea el autoguardado (`saveLocked`) y luego se redimensiona. Verificado en la base: quedó `presentation` 1920×1080, con la banda de 1920 de ancho.
- **Script de prueba:** 8 plantillas de inicio × 3 formatos, sin elementos fuera ni deformados.
- **Probado en Chrome (local):**
  - "Promo de prueba" (post de 3 páginas con foto) → copia en historia: la composición se conserva y queda centrada.
  - "Anuncio oscuro" → cambiar este diseño a presentación: "NUEVO" conserva su margen, la banda se estira y el texto queda centrado.
- **Barra superior del editor:** el título se encimaba con los botones. Ahora es flexible (el título ocupa el espacio que queda y se recorta). Los textos de los botones aparecen solo en pantallas de 1536 px o más.
- **Producción:** la copia en historia y el diseño convertido abren (200). Logs sin errores.
- **Nota:** el algoritmo usa cajas aproximadas para los textos (sin medir la fuente). Funciona bien en las pruebas, pero un texto muy largo puede quedar algo fuera de lugar; se corrige a mano en el editor.

## Listo cuando
Un post de varias páginas se convierte en historia como copia nueva, con los textos, formas e imágenes reacomodados y sin deformarse, y el original queda igual.
