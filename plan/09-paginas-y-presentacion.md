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
- [ ] 9.1 Modelo v2 + `parseDesignData` con migración desde v1 + `EMPTY_DESIGN` v2 (y valor por defecto en la base)
- [ ] 9.2 Store: `design`, `pageIndex`, `doc`; historial con páginas; acciones `addPage`, `duplicatePage`, `deletePage`, `movePage`, `goToPage`
- [ ] 9.3 Autoguardado de `design`; miniatura solo desde la página 1
- [ ] 9.4 Plantillas de inicio y `DesignPreview` usan páginas
- [ ] 9.5 Barra y tira de páginas (ir, agregar, duplicar, borrar, reordenar) + atajos ⌥↑/⌥↓
- [ ] 9.6 Exportar: PDF con todas las páginas; PNG/JPG de la página actual
- [ ] 9.7 Modo presentación a pantalla completa
- [ ] 9.8 Verificar: diseños v1 existentes abren y se guardan como v2; crear 3 páginas, reordenar, deshacer; PDF de 3 páginas; presentación

## Listo cuando
Un diseño con 3 páginas se edita, se reordena, se exporta como PDF de 3 páginas y se presenta a pantalla completa. Los diseños anteriores siguen abriendo sin perder nada.
