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
- [ ] 10.1 `resizeDesign(data, from, to)` puro, con las reglas de arriba
- [ ] 10.2 Script de prueba: redimensionar las plantillas de inicio (post → historia, historia → presentación) y revisar que nada quede fuera ni deformado
- [ ] 10.3 Server Action `resizeDesignTo(id, { kind | custom }, mode)`: valida dueño y medidas, crea la copia o actualiza el diseño, y abre el editor
- [ ] 10.4 Diálogo "Cambiar tamaño" en el editor
- [ ] 10.5 Verificar en el navegador: post de varias páginas → historia (copia) y presentación → post (cambiar este)

## Listo cuando
Un post de varias páginas se convierte en historia como copia nueva, con los textos, formas e imágenes reacomodados y sin deformarse, y el original queda igual.
