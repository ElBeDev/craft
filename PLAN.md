# Plan maestro — Craft

Craft es un **sistema de diseño montado en web** (una aplicación, no un sitio informativo) para uso personal. Cada usuario inicia sesión y su trabajo queda guardado. La referencia funcional está en [docs/](docs/README.md) y la referencia visual es [vs-goods.store](https://vs-goods.store/), adaptada a una app (ver [plan/02-sistema-visual.md](plan/02-sistema-visual.md)).

- **Repo:** https://github.com/ElBeDev/craft.git (rama `main`)
- **Hosting:** Vercel (front y back en el mismo proyecto). Push a `main` → producción; ramas y PR → preview.
- **Marca:** Craft. No se usan el nombre, logo ni marca de Canva ni de VS/Goods.

---

## 0. Reglas de trabajo (leer siempre antes de tocar algo)

1. **Nada de memoria.** Antes de cada paso, revisar el estado real: este archivo, el plan de la meta en curso, `git status`/`git log`, `package.json`, el código y las variables (`vercel env ls`).
2. **APIs desde la versión instalada.** Next.js: `node_modules/next/dist/docs/` (ojo: `cacheComponents` y `partialPrefetching` están activos). Better Auth, Drizzle y Neon: docs de la versión del lockfile.
3. **Al terminar cada tarea:** marcar `[x]` en el archivo de la meta, actualizar la tabla de metas de abajo, agregar una línea a la **Bitácora** con la verificación y anotar decisiones nuevas.
4. **Verificar, no suponer.** Una tarea se marca hecha solo después de probarla (comando, navegador o respuesta de la API).
5. **Secretos fuera del repo.** `.env*` en `.gitignore`; los secretos viven en Vercel y se bajan con `vercel env pull`.
6. **Commits pequeños** por tarea. Nunca hacer push de un build roto a `main`.

---

## 1. Metas

Cada meta tiene su propio archivo con objetivo, alcance, tareas y criterios de "listo".

| # | Meta | Archivo | Estado |
|---|---|---|---|
| 0 | Infraestructura: repo, app base, Vercel, base de datos | [plan/00-infraestructura.md](plan/00-infraestructura.md) | ✅ Hecha |
| 1 | Inicio de sesión y cuentas | [plan/01-autenticacion.md](plan/01-autenticacion.md) | ✅ Hecha (faltan los 2 usuarios reales) |
| 2 | Sistema visual y estructura de la app | [plan/02-sistema-visual.md](plan/02-sistema-visual.md) | 🟡 Casi; faltan `/dev/ui`, revisar en móvil y comparar tipografía |
| 3 | Mis diseños (panel principal) | [plan/03-mis-disenos.md](plan/03-mis-disenos.md) | ✅ Hecha — **Hito 1 alcanzado** |
| 4 | Editor (4A núcleo → 4E pulido) | [plan/04-editor.md](plan/04-editor.md) · [investigación](plan/04-editor-investigacion.md) | ✅ 4A–4E (rendimiento probado con 200 elementos) |
| 5 | Imágenes y exportación | [plan/05-imagenes-y-exportacion.md](plan/05-imagenes-y-exportacion.md) | ✅ Hecha |
| 6 | Más adelante (lista de ideas) | [plan/06-mas-adelante.md](plan/06-mas-adelante.md) | ⚪ Lista |
| 7 | Plantillas propias y de inicio | [plan/07-plantillas.md](plan/07-plantillas.md) | ✅ Hecha |
| 8 | Kit de marca | [plan/08-marca.md](plan/08-marca.md) | ✅ Hecha |
| 9 | Páginas múltiples y modo presentación | [plan/09-paginas-y-presentacion.md](plan/09-paginas-y-presentacion.md) | ✅ Hecha |
| 10 | Redimensionar a otro formato | [plan/10-redimensionar.md](plan/10-redimensionar.md) | ✅ Hecha |
| 11 | Quitar fondo (en el navegador) | [plan/11-quitar-fondo.md](plan/11-quitar-fondo.md) | ✅ Hecho |
| 12 | Compartir por enlace de solo lectura | [plan/12-compartir.md](plan/12-compartir.md) | ✅ Hecha |
| 13 | Modo oscuro | [plan/13-modo-oscuro.md](plan/13-modo-oscuro.md) | ✅ Hecha |
| 14 | Biblioteca de plantillas con licencia libre (Figma Community CC BY) y fotos de Pexels | [plan/14-biblioteca-plantillas.md](plan/14-biblioteca-plantillas.md) | 🟡 En curso |

**Orden:** 0 → 1 y 2 en paralelo (la autenticación ya usa el sistema visual) → 3 → 4 → 5 → 6.

**Hito 1 (primera versión usable):** metas 0 a 3. En producción se puede iniciar sesión, crear un diseño, cerrar sesión, volver a entrar y ver el diseño ahí, con la interfaz ya en el estilo de Craft.

---

## 2. Estado actual

| Cosa | Estado | Cómo se verificó |
|---|---|---|
| Carpeta local `/Volumes/work/craft` | App Next.js + `docs/`, `plan/`, `PLAN.md`, `CLAUDE.md`; repo git en `main` | `ls`, `git status` |
| Repo GitHub `ElBeDev/craft` | `main` con el commit inicial | `git push` |
| Producción | https://craft-delta-nine.vercel.app | `curl` → HTTP 200 |
| Proyecto Vercel | `craft` en el equipo Hobby `bernardps-projects-7a5c462a`, conectado a GitHub | `vercel link` |
| Usuarios | `demo` (de muestra). Comandos: `npm run user:create / user:list / user:password / user:delete` | `npm run user:list` |
| Archivos | Blob privado `craft-uploads` (iad1), `BLOB_READ_WRITE_TOKEN` en los 3 entornos | `vercel storage status` |
| Base de datos | Neon `craft-db` (`DATABASE_URL` en los 3 entornos) | `vercel env ls` |
| Node / npm | Node 26.3.1, npm 11.16.0 (sin pnpm ni `gh`) | `node -v`, `npm -v` |
| Vercel CLI | 68.0.0, sesión `elbedev` | `vercel whoami` |
| Conexión a Vercel | ✅ (antes la bloqueaba Cloudflare WARP; si vuelve a fallar, revisar WARP) | `vercel whoami` |
| Plugin de Vercel para el agente | `vercel@claude-plugins-official` 0.56.0 activo | `~/.claude/settings.json` |
| MCP de Vercel | Configurado (`https://mcp.vercel.com`); **falta OAuth** (`/mcp` → vercel). Opcional | `~/.claude.json` |

---

## 3. Stack y decisiones

| Área | Decisión | Por qué |
|---|---|---|
| Framework | **Next.js 16 (App Router) + TypeScript** | Front y back en un solo proyecto, nativo en Vercel |
| Estilos | **Tailwind CSS** con tokens propios (ver meta 2) | Rápido para construir la UI del sistema |
| Base de datos | **Neon Postgres** vía Vercel Marketplace | Provisionado desde Vercel, `DATABASE_URL` automático |
| ORM | **Drizzle ORM** | Esquema tipado; Better Auth tiene adaptador |
| Autenticación | **Better Auth 1.7** (usuario + contraseña) | Usuarios, sesiones y diseños en la misma base; sin otro proveedor |
| Quién entra | **Sin registro.** Solo 2 usuarios creados por script, con usuario y contraseña (plugin `username`); de muestra, `demo` | Decisión del usuario 2026-11-27: sin correos |
| Archivos subidos | **Vercel Blob privado** `craft-uploads` + ruta `/api/files` con sesión | Imágenes personales; mismo origen para exportar sin CORS |
| Runtime | Node.js (Fluid Compute), sin `edge` | Edge está deprecado en Vercel |
| Paquetes | npm | Es el instalado |

### Decisiones pendientes
- [x] Librería del lienzo (meta 4): **Konva 10.11 + react-konva 19.3.2**, con zustand, react-colorful, tinykeys y lucide-react (ver `plan/04-editor-investigacion.md`)
- [ ] Tipografía definitiva de la UI (meta 2): **Geist provisional**; falta compararla

---

## 4. Bitácora

| Fecha | Qué se hizo | Verificación |
|---|---|---|
| 2026-11-27 | Meta 14 (infraestructura): tabla `library_templates` (migración 0007), imágenes `library/…`, conversor Figma → Craft, script `import-figma.mts` (con Pexels opcional) y galería Biblioteca en Plantillas | `scripts/test-figma-convert.mts` ✓; Chrome local: Plantillas muestra la Biblioteca vacía sin errores; build ✓ |
| 2026-11-27 | Decisión del usuario: biblioteca de plantillas con licencia libre (no copiar de Canva u otros) y fotos de stock libres. Fuente elegida: Figma Community (CC BY 4.0 por defecto) y Pexels | Licencias revisadas en la ayuda de Figma y Pexels |
| 2026-11-27 | Pendientes del editor: guías al redimensionar, editar texto dentro de grupos (también girados), Enter de campos numéricos ya no dispara atajos; prueba de rendimiento con 200 elementos | Chrome local: snap exacto a x = 648; edición en grupo sin girar y a 30°; arrastre de 1 y de 200 elementos a 60 fps de mediana (desarrollo); en producción p95 de 17.5 ms. Commit `0e03470` |
| 2026-11-27 | Meta 13: modo oscuro (Sistema / Claro / Oscuro) con tokens redefinidos en `data-theme="dark"`, script en `<head>` sin destello y selector en el menú Cuenta y Mi cuenta | Chrome local: panel, editor, diálogos, plantillas y marca en oscuro; recarga sin errores de hidratación; Sistema sigue al sistema operativo. Producción: script en el HTML, panel oscuro con Sistema, logs sin errores. Commit `309965e` |
| 2026-11-27 | Meta 12: enlace de solo lectura (`designs.share_token`, migración 0006), visor público `/v/<token>` con Konva, imágenes por `/api/share` con 3 comprobaciones, botón Compartir en el editor | Chrome local (3 páginas idénticas; desactivar y reactivar); `curl` sin cookies: imagen propia 200, otra subida 404, `..` 404, enlace desactivado 404. Producción: mismas pruebas con `curl` y visor en Chrome; logs sin errores. Commit `291b674` |
| 2026-11-27 | Meta 11: quitar fondo en el navegador (worker) con BiRefNet lite 512 px (MIT) en GPU → mismo modelo en WASM → MODNet. La versión de 1024 px no corre en la GPU de Apple (11 storage buffers; tope 10) ni en WASM (memoria) | Chrome local: imagen de prueba con círculo y cuadrado conservados; GPU ≈1.7 s, WASM forzado ≈15 s; errores de los motores descartados leídos en consola. Producción: funciona en Chrome (incluye la descarga del modelo), logs sin errores. Commit `5f38674` |
| 2026-11-27 | Decisión del usuario: la IA con Claude (textos, "diséñalo por mí", revisar diseño) queda para después; quitar fondos con una herramienta existente. Orden siguiente: quitar fondo → compartir por enlace → modo oscuro → pendientes del editor | Conversación |
| 2026-11-27 | Meta 10: cambiar tamaño (copia o este diseño) con reacomodo por grupos visuales; bloqueo de autoguardado; barra del editor flexible. Commit `7f1ad09` | Script sobre 8 plantillas; Chrome local (post → historia, post → presentación); base de datos; producción 200 |
| 2026-11-27 | Meta 9: formato v2 con páginas (migración automática desde v1), tira de páginas, PDF de varias páginas y modo presentación. Commit `5c4c5c9` | Chrome local (v1 → v2, 3 páginas, reordenar y deshacer, PDF de 3 páginas, presentación); producción: diseños v1 y v2 abren, logs sin errores |
| 2026-11-27 | Meta 8: kit de marca (página `/brand`, panel Marca en el editor, "Mi marca" en el selector, aplicar fuentes de marca). Commit `0798b1b` | Chrome local; validación con script; producción `/brand` 200 y logs sin errores |
| 2026-11-27 | Meta 7: plantillas propias (`is_template`) y 8 de inicio; página `/templates`; vista previa SVG con medición real; miniaturas copiadas con Blob `copy()`. Commit `205f44a` | Chrome local (crear, guardar, usar, editar); producción: `/templates` 200, la base confirma que Mis diseños excluye plantillas |
| 2026-11-27 | Meta 5: Blob privado, subidas, imagen con recorte y ajustes, exportar PNG/JPG/PDF, miniaturas. Commit `3dae03b` | Chrome local (flujo completo); producción con `curl`: aislamiento de archivos y token de subida |
| 2026-11-27 | Meta 4D: guías magnéticas, grupos (entrar y salir), capas en árbol con reordenar y renombrar, menú contextual; 4E: `prefers-reduced-motion` y guarda de `localStorage` en el servidor | Chrome local: snap al centro exacto, agrupar y desagrupar, menú, renombrar, empujar y deshacer, copiar y pegar; reordenar con eventos simulados |
| 2026-11-27 | Meta 4A (núcleo: Konva, historial, zoom y paneo, selección, transformador, herramientas, texto en el lugar, autoguardado, atajos) y 4B (barra contextual, panel Posición, selector de color, orden, alinear y distribuir) | Build ✓, lint ✓; flujo completo en Chrome local; persistencia tras recargar |
| 2026-11-27 | Investigación de editores (Canva, Figma, Express, Kittl, Penpot, Polotno, Photopea, tldraw) y de repos de GitHub; meta 4 replanteada en etapas 4A–4E. Polotno descartado por licencia comercial | Licencias leídas de `LICENSE` y npm; peers de react-konva = React ^19.3.0 |
| 2026-11-27 | Meta 3 (Hito 1): tabla `designs`; crear (6 formatos + personalizado), listar, buscar, ordenar, renombrar, duplicar y eliminar; editor con título y lienzo vacío; Dialog, Toast y 404. Commit `ba5097a` | Chrome local (flujo completo); aislamiento con usuario temporal; producción con `curl`; `vercel logs` sin errores |
| 2026-11-27 | Metas 1 y 2 (base): Better Auth con usuario y contraseña, sin registro; usuario `demo`; tokens y componentes; `/sign-in`, `/dashboard` (vista previa) y `/account`. Commit `c6f5d5c` | Build ✓, lint ✓; pruebas en Chrome local; en producción con `curl`: auth ✓, sign-up 400, rate limit 429 |
| 2026-11-27 | Primer deploy de producción por Git (https://craft-delta-nine.vercel.app); `BETTER_AUTH_URL` en Production. Se leyó la guía de auth con Cache Components de Next 16.4.6 y se anotó en `plan/01` | `vercel ls` → Ready; `curl` → 200 |
| 2026-11-27 | Meta 0: app Next 16.4.6 generada y subida a GitHub; proyecto Vercel `craft` creado y conectado al repo; Neon `craft-db` provisionado; `BETTER_AUTH_SECRET` en los 3 entornos | `npm run build` ✓, `git push` ✓, `vercel env ls` (solo nombres) |
| 2026-11-27 | El plan se dividió en metas (`plan/00` a `plan/06`) y se agregó la dirección visual inspirada en vs-goods.store | Revisión de la página en el navegador: colores, radios y tipografía obtenidos de los estilos calculados |
| 2026-11-27 | Setup de Vercel según https://vercel.com/get-started.md: CLI 68.0.0 con sesión `elbedev`; plugin ya instalado; MCP configurado, falta OAuth. No se creó proyecto | `vercel whoami`, revisión de configs |
| 2026-11-27 | La CLI fallaba por Cloudflare WARP (`76.76.21.21` daba timeout por `utun9`); el usuario lo resolvió | `curl`, `fetch` de Node, `route -n get` |
| 2026-11-27 | Se creó el plan inicial. Repo GitHub vacío; carpeta local sin git | `git ls-remote` |
| 2026-11-27 | Documentación de referencia en `docs/` (62 archivos) | Script de enlaces: 0 rotos |
