# Meta 5 — Imágenes y exportación

**Objetivo:** usar imágenes propias en los diseños y descargarlos. Referencias: [docs/07-editor/imagenes-y-fotos.md](../docs/07-editor/imagenes-y-fotos.md) y [docs/07-editor/exportacion.md](../docs/07-editor/exportacion.md).

**Depende de:** meta 4.

## Decisiones (2026-11-27)
- **Store privado de Vercel Blob `craft-uploads`** (`store_q8rt6ngke5osigtv`, iad1), conectado a los 3 entornos con `BLOB_READ_WRITE_TOKEN`. `@vercel/blob` 2.9.0.
- **Archivos por usuario:** `uploads/<userId>/…` y `thumbnails/<userId>/<designId>.png`.
- **Ruta `/api/files/[...path]`:** sirve los archivos solo si la ruta empieza con el id del usuario de la sesión. Al ser del mismo origen, el lienzo exporta sin problemas de CORS.
- **Subida:**
  1. `/api/upload` (`handleUpload`) emite el token solo para `uploads/<userId>/`, con tipos PNG, JPG, WEBP o GIF y máximo 20 MB. **SVG no**: servido desde nuestro dominio podría ejecutar scripts.
  2. El cliente sube directo a Blob.
  3. La Server Action `registerUpload` verifica con `head()` que el archivo exista y guarda tipo y tamaño reales.
  - No se usa `onUploadCompleted` porque requiere una URL pública (no funciona en local).
- **Imagen en el modelo:** `type: "image"` con `src` (ruta `/api/files/…`), tamaño natural, `crop` opcional y filtros (brillo, contraste, saturación, desenfoque, blanco y negro).
- **Recorte:** diálogo con un marco arrastrable y proporciones fijas (libre, 1:1, 4:5, 16:9, 9:16). Es más claro que recortar dentro del lienzo.
- **Exportar:** `stage.toDataURL` recortado a la página.
  - PNG (1×/2×, fondo transparente opcional) y JPG con calidad ajustable.
  - PDF con `jspdf`: la página es una imagen, así que el texto no queda seleccionable.
- **Miniatura:** PNG de unos 400 px generado en el cliente tras guardar (como mucho cada 15 s y al salir). Se sube con una Server Action (unos 50 KB, debajo del límite de 4.5 MB).

## Tareas
- [x] 5.1 Provisionar Vercel Blob (seguir la skill `vercel-storage`) y subir directamente desde el cliente, porque las funciones aceptan como máximo 4.5 MB por petición
- [x] 5.2 Tabla `uploads` (`userId`, url, tipo, tamaño, medidas). Panel "Subidas" en el editor
- [x] 5.3 Insertar, recortar y reemplazar imágenes; transparencia y filtros básicos
- [x] 5.4 Exportar PNG (con opción de fondo transparente), JPG con calidad ajustable y PDF
- [x] 5.5 Generar la miniatura al guardar y mostrarla en "Mis diseños"
- [x] 5.6 Validar el tipo y el tamaño de las subidas, y que cada usuario solo vea las suyas

## Resultado (2026-11-27) ✅
- Migración `drizzle/0002_uploads.sql`. Archivos nuevos:
  - `src/app/api/upload`, `src/app/api/files/[...path]`
  - `src/server/upload-actions.ts`
  - `src/editor/uploads.ts`, `src/editor/canvas/image-node.tsx`
  - `src/editor/ui/{uploads-panel,crop-dialog,export-menu}.tsx`, `src/editor/use-thumbnail.ts`
- **Probado en Chrome (local):**
  - Subir un PNG de prueba (1200×800) → aparece en Subidas, servido por `/api/files`.
  - Insertar con clic (centrado, al 60 % de la página).
  - Recortar a 1:1 → 800×800 de la imagen original, sin deformar.
  - Blanco y negro (y quitarlo).
  - Exportar PNG 2× → 2160×2160; la vista previa coincide y no incluye los controles de selección.
  - PDF → página de 810×810 pt (1080 px a 96 ppp), 78 KB.
  - Al volver a Mis diseños, la tarjeta muestra la miniatura.
- **Producción:**
  - Sin sesión: subir → 307 (al inicio de sesión) y archivo → 401.
  - Miniatura e imagen propias → 200.
  - Ruta de otro usuario o con `..` → 404.
  - Token de subida para otra carpeta → 400 "Ruta no permitida".
- **Notas:**
  - El PDF de la prueba se descargó de verdad en ~/Downloads ("Promo de prueba.pdf"), porque jspdf descarga sin pasar por `a.click()`.
  - La imagen de prueba quedó en Blob y en las subidas de `demo`.
  - No se probaron: reemplazar desde el panel ni soltar archivos sobre el lienzo (el código está, sin prueba manual).

## Listo cuando
Se sube una foto, se usa en un diseño, se exporta a PNG y a PDF, y la tarjeta del dashboard muestra la miniatura.
