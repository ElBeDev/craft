# Meta 9 — Páginas múltiples y modo presentación

**Objetivo:** un diseño puede tener varias páginas (como una presentación o un carrusel). Se navega entre ellas, se agregan, duplican, reordenan y borran, y se presenta a pantalla completa. Referencia: [docs/02-diseno-y-contenido/presentaciones.md](../docs/02-diseno-y-contenido/presentaciones.md).

**Depende de:** metas 4, 5, 7 y 8.

## Riesgo principal y cómo se maneja
Cambia el formato guardado de **todos** los diseños. Al iniciar la meta hay 5 diseños en la base, todos en `version: 1`.
- **Nuevo formato `version: 2`:** `{ version: 2, pages: [{ id, name?, background, elements }] }`, con un máximo de 50 páginas.
- **Migración al leer:** `parseDesignData` acepta v1 y la convierte a v2 con una sola página. No hay migración masiva en la base: cada diseño pasa a v2 la próxima vez que se guarda, así que los diseños viejos siguen abriendo.
- Las plantillas de inicio se declaran en v2 (una página).
- **Antes de subir:** se prueba abrir los diseños v1 existentes y que se guarden como v2.

## Decisiones
- **Store:**
  - `design` (v2 completo), `pageIndex` y `doc` = la página actual. Todo el editor ya trabaja con `doc.elements` y `doc.background`, así que seguirá funcionando sin cambios.
  - `apply(fn)` cambia la página actual.
  - Las operaciones de páginas cambian `design`.
  - El historial guarda `{ design, pageIndex }`: agregar, borrar o mover páginas se puede deshacer.
- **Barra de páginas** abajo a la izquierda: "‹ 2 / 5 ›" y un botón que abre la **tira de páginas**. La tira muestra miniaturas en SVG (`DesignPreview`, barato y siempre al día). En ella se puede:
  - Ir a una página con clic.
  - Reordenar arrastrando.
  - Agregar, duplicar o borrar.
- **Atajos:** ⌥↓ / ⌥↑ para la página siguiente o anterior (las flechas solas ya sirven para empujar elementos).
- **Miniatura del diseño:** siempre es la **primera página**. Solo se regenera cuando se edita la página 1.
- **Exportar:**
  - PNG y JPG exportan la página actual.
  - El PDF incluye **todas** las páginas: se van mostrando una por una, se espera a que carguen sus imágenes y fuentes, se exportan y al final se regresa a la página donde estabas.
- **Presentar:** botón "Presentar" que pide pantalla completa con todas las páginas ya dibujadas como imágenes (mismo método que el PDF).
  - →, espacio o clic avanzan; ← retrocede; Esc sale.
  - Hay un contador de página.
  - Así se ve idéntico al editor (fuentes, imágenes, recortes y filtros).

## Tareas
- [x] 9.1 Modelo v2 + `parseDesignData` con migración desde v1 + `EMPTY_DESIGN` v2 (y valor por defecto en la base)
- [x] 9.2 Store: `design`, `pageIndex`, `doc`; historial con páginas; acciones `addPage`, `duplicatePage`, `deletePage`, `movePage`, `goToPage`
- [x] 9.3 Autoguardado de `design`; miniatura solo desde la página 1
- [x] 9.4 Plantillas de inicio y `DesignPreview` usan páginas
- [x] 9.5 Barra y tira de páginas (ir, agregar, duplicar, borrar, reordenar) + atajos ⌥↑/⌥↓
- [x] 9.6 Exportar: PDF con todas las páginas; PNG/JPG de la página actual
- [x] 9.7 Modo presentación a pantalla completa
- [x] 9.8 Verificar: diseños v1 existentes abren y se guardan como v2; crear 3 páginas, reordenar, deshacer; PDF de 3 páginas; presentación

## Resultado (2026-11-27) ✅
- Migración `drizzle/0005_pages-default.sql` (solo el valor por defecto de `designs.data`). Archivos:
  - `src/editor/render-pages.ts`
  - `src/editor/ui/{pages-bar,presenter}.tsx`
  - Cambios en `model.ts`, `store.ts`, `use-autosave.ts`, `use-thumbnail.ts`, `export-menu.tsx`, `design-preview.tsx` y `starter-templates.ts`
- **Riesgo evitado:** el autoguardado y "Guardar como plantilla" enviaban `doc`, que ahora es solo la página actual. Habrían borrado las demás páginas. Se cambiaron para enviar `design` completo; TypeScript no lo detectaba porque los tipos eran compatibles.
- **Error corregido:** la presentación se dibujaba dentro de la barra superior, que tiene `z-10` (su propio contexto de apilamiento), y partes del editor quedaban encima. Ahora usa un portal a `<body>`.
- **Probado en Chrome (local):**
  - Un diseño v1 abrió intacto.
  - Agregar una página con título; duplicarla; editar la copia ("Tercera").
  - Reordenar la página 3 al inicio (eventos de arrastre simulados): la página visible se conserva. ⌘Z restaura el orden.
  - La base confirma `version: 2` con 3 páginas.
  - PDF (descarga interceptada): 3 páginas, 181 KB, y al terminar se regresa a la página donde estabas.
  - Presentación: ← y → navegan, Esc sale; sin elementos del editor encima.
- **Producción:**
  - Un diseño aún en v1 ("Diseño sin título") abre con el editor.
  - El de 3 páginas abre con sus datos.
  - `/templates` → 200. Logs sin errores.
- **Notas:**
  - Los diseños v1 se quedan así en la base hasta que se editan; se migran al leerlos.
  - En la prueba local no se entró en pantalla completa real; el overlay funciona igual. Conviene probar la pantalla completa a mano.
  - La miniatura SVG de la tira no refleja el recorte de las imágenes; la exportación y la presentación sí.

## Listo cuando
Un diseño con 3 páginas se edita, se reordena, se exporta como PDF de 3 páginas y se presenta a pantalla completa. Los diseños anteriores siguen abriendo sin perder nada.
