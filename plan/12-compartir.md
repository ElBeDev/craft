# Meta 12 — Compartir un diseño por enlace de solo lectura

**Objetivo:** botón **Compartir** en el editor que genera un enlace para que cualquier persona, sin cuenta, **vea** el diseño (todas sus páginas) sin poder editarlo. El enlace se puede desactivar en cualquier momento. Referencia: [docs/07-editor/colaboracion.md](../docs/07-editor/colaboracion.md) («Enlace de solo lectura / ver público»).

**Depende de:** metas 3, 4, 5 (imágenes privadas) y 9 (páginas).

## Decisiones
- **Un token por diseño** en la columna `designs.share_token` (única, `null` = no compartido).
  - Aleatorio de 144 bits (`crypto.randomBytes(18)` en base64url → 24 caracteres): no se puede adivinar.
  - **Desactivar** borra el token y el enlace deja de funcionar de inmediato. Si se vuelve a activar, se crea un enlace **nuevo** (el viejo no revive).
  - Duplicar, guardar como plantilla, crear desde plantilla y redimensionar como copia **no copian** el token (las copias empiezan sin compartir).
- **Página pública `/v/<token>`** (fuera del `proxy`, sin sesión):
  - Muestra el título y todas las páginas, una debajo de otra, ajustadas al ancho de la pantalla.
  - Se dibuja con **Konva y los mismos componentes del editor** (`ElementNode`), así que se ve idéntica: recortes, filtros y fuentes incluidos. Sin selección ni edición.
  - `noindex` (no aparece en buscadores) y sin `referrer` hacia afuera.
  - Si el token no existe o se desactivó: 404 genérico.
- **Imágenes privadas:** la vista pública no puede usar `/api/files` (exige ser el dueño). Se sirven con **`/api/share/<token>/<ruta>`**, que solo entrega el archivo si:
  1. el token corresponde a un diseño compartido,
  2. la ruta es `uploads/<dueño del diseño>/…`, y
  3. el diseño de verdad usa esa imagen (la ruta aparece en su contenido).

  Así el enlace no abre otras subidas del usuario.
- **Lectura sin caché** (como el resto de las lecturas del servidor): el enlace siempre muestra lo último guardado.

## Tareas
- [x] 12.1 Columna `share_token` (única) y migración `0006`
- [x] 12.2 Server Action `setDesignSharing(id, enabled)`: valida dueño; crea o borra el token
- [x] 12.3 Ruta `/api/share/[token]/[...path]` con las 3 comprobaciones
- [x] 12.4 Página `/v/[token]`: visor de solo lectura con Konva; 404 si no hay diseño; `noindex`; fuera del `proxy`
- [x] 12.5 Botón **Compartir** en el editor: activar o desactivar, copiar el enlace y abrirlo
- [x] 12.6 Verificar: abrir el enlace en una ventana sin sesión (texto, formas, imagen con recorte y varias páginas); una imagen de otro diseño por la ruta pública → 404; desactivar → 404; reactivar → enlace nuevo

## Resultado (2026-11-27) ✅
- Archivos: `src/server/share.ts`, `setDesignSharing` en `design-actions.ts`, `src/app/api/share/[token]/[...path]/route.ts`, `src/app/v/[token]/` (página, visor y 404 propio), `src/editor/ui/share-menu.tsx`; migración `drizzle/0006_share-token.sql`; `/v/` y `/api/share/` excluidos del `proxy`.
- **Probado en local** (Chrome y `curl` sin cookies):
  - Crear enlace → el visor muestra las 3 páginas de "Promo de prueba" idénticas al editor (Bebas Neue, imagen privada, formas).
  - El enlace sigue activo al recargar el editor (punto verde en el botón).
  - Imagen del diseño por `/api/share` → 200; **otra subida del mismo usuario → 404**; ruta con `..` → 404.
  - El editor sin sesión sigue redirigiendo a `/sign-in` (307).
  - Desactivar → la página muestra "Este enlace no está disponible" y la imagen da 404. Reactivar → token distinto.
- **Producción** (https://craft-delta-nine.vercel.app, sin cookies): visor 200 e idéntico en Chrome; imagen del diseño 200; otra subida 404; imagen con el enlace desactivado 404; `/api/files` sin sesión sigue en 401. Logs sin errores. Commit `291b674`. Al terminar, el enlace de prueba se desactivó.
- **Nota:** como la página se transmite en streaming (Cache Components), un token inválido muestra la pantalla 404 propia, pero el código HTTP es 200 (comportamiento documentado de Next al llamar `notFound()` dentro de `<Suspense>`). La página lleva `noindex`.
- **Pendiente opcional:** modo presentación en el visor y el título del diseño en la pestaña del navegador.

## Listo cuando
Desde el editor se copia un enlace; abierto sin sesión muestra el diseño completo e idéntico, no permite editar ni ver otros archivos, y deja de funcionar al desactivarlo.
