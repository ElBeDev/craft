# Meta 4 — Editor básico

**Objetivo:** abrir un diseño y editarlo de verdad, con autoguardado. Referencia funcional: [docs/07-editor/](../docs/07-editor/).

**Depende de:** meta 3.

## Decisión previa
- [ ] 4.0 Elegir la librería del lienzo con una prueba pequeña: `react-konva` contra Fabric.js. Criterios: rendimiento con 100+ elementos, transformaciones (mover, escalar, rotar), texto editable en el lienzo, serialización a JSON, exportación a imagen y mantenimiento activo. Anotar la decisión en PLAN.md

## Alcance
- [ ] 4.1 Lienzo con zoom (ajustar, 50–400 %), desplazamiento y fondo del diseño
- [ ] 4.2 Selección simple y múltiple; mover, redimensionar y rotar con guías de alineación
- [ ] 4.3 Texto: fuente, tamaño, peso, color, alineación, interlineado y espaciado ([docs/07-editor/texto-y-tipografia.md](../docs/07-editor/texto-y-tipografia.md))
- [ ] 4.4 Formas (rectángulo, círculo, línea) con relleno, borde y radio
- [ ] 4.5 Panel de capas: orden, agrupar, bloquear y ocultar ([docs/07-editor/capas-y-organizacion.md](../docs/07-editor/capas-y-organizacion.md))
- [ ] 4.6 Panel de propiedades contextual a la derecha
- [ ] 4.7 Deshacer y rehacer; atajos básicos (copiar, pegar, duplicar, borrar, flechas)
- [ ] 4.8 Autoguardado con debounce en `designs.data`, con indicador "Guardado / Guardando…" y aviso si falla
- [ ] 4.9 Esquema del JSON del lienzo versionado (`version: 1`) para poder migrarlo después

## Listo cuando
Se crea un diseño con texto y formas, se recarga la página y queda igual.
