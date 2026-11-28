# Meta 5 — Imágenes y exportación

**Objetivo:** usar imágenes propias en los diseños y descargarlos. Referencias: [docs/07-editor/imagenes-y-fotos.md](../docs/07-editor/imagenes-y-fotos.md) y [docs/07-editor/exportacion.md](../docs/07-editor/exportacion.md).

**Depende de:** meta 4.

## Tareas
- [ ] 5.1 Provisionar Vercel Blob (seguir la skill `vercel-storage`) y subir directamente desde el cliente, porque las funciones aceptan como máximo 4.5 MB por petición
- [ ] 5.2 Tabla `uploads` (`userId`, url, tipo, tamaño, medidas). Panel "Subidas" en el editor
- [ ] 5.3 Insertar, recortar y reemplazar imágenes; transparencia y filtros básicos
- [ ] 5.4 Exportar PNG (con opción de fondo transparente), JPG con calidad ajustable y PDF
- [ ] 5.5 Generar la miniatura al guardar y mostrarla en "Mis diseños"
- [ ] 5.6 Validar el tipo y el tamaño de las subidas, y que cada usuario solo vea las suyas

## Listo cuando
Se sube una foto, se usa en un diseño, se exporta a PNG y a PDF, y la tarjeta del dashboard muestra la miniatura.
