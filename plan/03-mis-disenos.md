# Meta 3 — Mis diseños (panel principal)

**Objetivo:** después de iniciar sesión, el usuario ve sus diseños, puede crear uno nuevo con un tamaño preestablecido y abrirlo, renombrarlo, duplicarlo o eliminarlo. Todo se guarda en su cuenta.

**Depende de:** metas 1 y 2.

## Datos
Tabla `designs`:

| Columna | Tipo | Nota |
|---|---|---|
| `id` | uuid | PK |
| `userId` | text | FK → `user.id`, borrado en cascada; índice |
| `title` | text | "Diseño sin título" por defecto |
| `width`, `height` | integer | En px; los impresos se guardan convertidos |
| `kind` | text | `post`, `story`, `presentation`, `letter`, `custom`… |
| `data` | jsonb | Contenido del lienzo (vacío hasta la meta 4) |
| `thumbnailUrl` | text, nullable | Se llena en la meta 5 |
| `createdAt`, `updatedAt` | timestamp | `updatedAt` ordena la lista |

## Tamaños preestablecidos
Tomados de [docs/08-plantillas/](../docs/08-plantillas/): post cuadrado 1080×1080, post vertical 1080×1350, historia o reel 1080×1920, presentación 1920×1080, miniatura de YouTube 1280×720, carta 8.5×11 in y personalizado (ancho × alto). Cada tipo tiene un color de acento para su tira y su miniatura.

## Tareas
- [x] 3.1 Esquema `designs` en Drizzle, migración y verificación en Neon
- [x] 3.2 `src/server/designs.ts`: crear, listar, obtener, renombrar, duplicar y eliminar. Todas usan `requireUser()` y filtran por `userId`
- [x] 3.3 `/` redirige a `/dashboard` (o a `/sign-in` sin sesión)
- [x] 3.4 `/dashboard`: tira "Crear diseño" con los tamaños y un diálogo para el tamaño personalizado
- [x] 3.5 Cuadrícula "Mis diseños (n)": tarjeta con miniatura (o un bloque de color del tipo mientras no hay miniatura), título, medidas y "editado hace X"
- [x] 3.6 Menú de cada tarjeta: abrir, renombrar, duplicar y eliminar. Eliminar pide confirmación en un diálogo propio
- [x] 3.7 Buscar por título y ordenar por "editado recientemente", "creado" o "A–Z"
- [x] 3.8 Estado vacío con una llamada a crear el primer diseño, y esqueletos de carga
- [x] 3.9 `/design/[id]`: si el diseño no es del usuario, 404. Muestra la barra del editor con el título editable y un lienzo en blanco del tamaño correcto (el editor real llega en la meta 4)
- [x] 3.10 Verificar: el usuario A no puede abrir, renombrar ni borrar diseños de B (probar con dos cuentas autorizadas)
- [x] 3.11 `npm run build` sin errores, y prueba en producción (el preview no se probó por separado: los pushes van directo a `main`)

## Resultado (2026-11-27) ✅
- Migración `drizzle/0001_designs.sql` aplicada (FK a `user` con borrado en cascada; índice `(user_id, updated_at)`)
- Archivos: `src/lib/formats.ts` (catálogo de formatos), `src/server/designs.ts` (lecturas), `src/server/design-actions.ts` (Server Actions), `src/app/(app)/dashboard/*`, `src/app/design/[id]/*`, `src/app/not-found.tsx`
- **Decisión:** las lecturas **no** usan `use cache` + `cacheTag`, aunque `plan/01` lo sugería. La caché de servidor de Next vive en memoria por instancia y un cambio podría no verse en otra; las consultas son pequeñas. Las acciones llaman a `refresh()` (doc `refresh.md` de Next 16.4.6)
- **Probado en Chrome (local):** crear post cuadrado → abre el editor (1080 × 1080 al 73 %); renombrar desde la barra; duplicar (contador (2) y aviso); renombrar con el diálogo; eliminar con confirmación; tamaño personalizado 1200 × 800
- **Aislamiento:** un 2.º usuario temporal (`prueba2`) abrió la URL de un diseño de `demo` y vio la 404 sin datos; su panel no mostraba los diseños de `demo`; el usuario se borró después. Las acciones de renombrar, duplicar y borrar filtran por `userId` en el `WHERE`; esto se revisó en el código, no se atacó por HTTP
- **Producción:** `/dashboard` lista los diseños de `demo`; `/design/<id>` muestra el editor; un id inexistente muestra la 404. Logs de producción sin errores
- **Notas:**
  - La 404 dentro de `/design/[id]` responde HTTP 200, porque `notFound()` ocurre dentro de un `<Suspense>` en streaming; la página que se ve es la 404
  - En `next dev` aparecen errores "AbortError" en las consultas después de cada carga. Es la validación de Cache Components en desarrollo (doc `instant-navigation.md`, líneas 105 y 230); no pasa en producción

## Listo cuando
**Hito 1:** en producción se inicia sesión, se crea un diseño, se cierra sesión, se vuelve a entrar y el diseño sigue ahí. Un segundo usuario no lo ve.
