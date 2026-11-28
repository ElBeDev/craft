# Meta 7 — Plantillas

**Objetivo:** empezar un diseño desde una base ya armada, ya sea una plantilla propia o una de inicio que trae Craft, y guardar cualquier diseño como plantilla para reutilizarlo. Referencia: [docs/08-plantillas/](../docs/08-plantillas/).

**Depende de:** metas 3–5.

## Decisiones
- **Plantillas propias = filas de `designs` con `is_template = true`.** Reutilizan editor, miniaturas, renombrar, duplicar y borrar. "Mis diseños" muestra solo `is_template = false`.
- **Guardar como plantilla** crea una **copia** con la marca. El diseño original no cambia, y editar la plantilla no afecta a los diseños ya creados con ella.
- **Usar una plantilla** crea un diseño nuevo con su contenido, tamaño y tipo, y lo abre en el editor.
- **Plantillas de inicio:**
  - Definidas en el código (`src/lib/starter-templates.ts`), no en la base: son las mismas para todos y se versionan con git.
  - Solo texto y formas, con fuentes de la lista curada. No usan imágenes, porque las imágenes son privadas de cada usuario.
  - **Vista previa en SVG** generada del propio JSON (`DesignPreview`): ligera, sin Konva y siempre al día. También sirve para diseños que aún no tienen miniatura.

## Tareas
- [x] 7.1 Columna `designs.is_template` (boolean, por defecto false) e índice `(user_id, is_template, updated_at)`; migración
- [x] 7.2 `listMyDesigns` excluye plantillas; `listMyTemplates` nuevo. `duplicateDesign` conserva la marca
- [x] 7.3 Acciones: `saveAsTemplate(designId)` y `createFromTemplate({ templateId } | { starter })`, validando dueño o clave de inicio
- [x] 7.4 `src/lib/starter-templates.ts`: unas 8 plantillas de inicio (post, historia, presentación y miniatura de YouTube) validadas con `parseDesignData`
- [x] 7.5 `DesignPreview`: render SVG de texto, rectángulo, elipse, línea y grupo (las imágenes se muestran como un bloque)
- [x] 7.6 Página `/templates`: "Mis plantillas" (usar, editar, renombrar, eliminar) y "Para empezar" (plantillas de inicio con filtro por formato). "Plantillas" se activa en el menú
- [x] 7.7 "Guardar como plantilla" en el editor (barra superior) y en el menú de cada tarjeta de "Mis diseños"
- [x] 7.8 El editor muestra la etiqueta "Plantilla" cuando se edita una plantilla
- [x] 7.9 Verificar: crear desde plantilla de inicio, guardar como plantilla, usar plantilla propia, editarla sin afectar los diseños ya creados, y que un usuario no pueda usar plantillas de otro

## Resultado (2026-11-27) ✅
- Migración `drizzle/0003_templates.sql`. Archivos:
  - `src/lib/starter-templates.ts`, `src/components/design-preview.tsx`
  - `src/app/(app)/templates/{page,starter-gallery}.tsx`
  - Cambios en `design-grid.tsx` (modo plantillas), `design-actions.ts` y `editor-shell.tsx`
- **Miniaturas:** se copian con `copy()` de Blob al duplicar, guardar como plantilla o usar una plantilla, así cada diseño tiene su propio archivo. Borrar un diseño borra su miniatura.
- **Vista previa SVG:** en el navegador mide el texto con `canvas.measureText` usando la fuente real (y se redibuja al cargar las fuentes). En el servidor no se dibuja; se muestra un esqueleto. Con una estimación por ancho de letra, "Algo grande está por llegar" salía en 3 líneas; medido, sale en 2, igual que en el editor.
- **Probado en Chrome (local):**
  - Crear desde la plantilla "Anuncio oscuro": el editor coincide con la vista previa.
  - Guardar como plantilla (aviso "Guardado en Mis plantillas"): aparece en Mis plantillas con miniatura.
  - Clic en la plantilla propia: crea un diseño nuevo, sin la etiqueta Plantilla.
  - "Editar plantilla" abre el editor con la etiqueta PLANTILLA.
- **Producción:** `/templates` → 200 con las plantillas de inicio y la propia. En la base, 2 diseños "Anuncio oscuro" (`is_template = false`) más 1 plantilla; Mis diseños muestra solo los 2 diseños. Logs sin errores.
- **No probado por HTTP:** que un usuario no pueda usar plantillas de otro. Está garantizado en el código porque `createFromTemplate` filtra por `userId` e `is_template`.

## Listo cuando
Desde `/templates` se crea un diseño desde una plantilla de inicio y desde una propia. Guardar un diseño como plantilla lo hace aparecer ahí con su miniatura.
