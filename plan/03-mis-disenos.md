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
- [ ] 3.1 Esquema `designs` en Drizzle, migración y verificación en Neon
- [ ] 3.2 `src/server/designs.ts`: crear, listar, obtener, renombrar, duplicar y eliminar. Todas usan `requireUser()` y filtran por `userId`
- [ ] 3.3 `/` redirige a `/dashboard` (o a `/sign-in` sin sesión)
- [ ] 3.4 `/dashboard`: tira "Crear diseño" con los tamaños y un diálogo para el tamaño personalizado
- [ ] 3.5 Cuadrícula "Mis diseños (n)": tarjeta con miniatura (o un bloque de color del tipo mientras no hay miniatura), título, medidas y "editado hace X"
- [ ] 3.6 Menú de cada tarjeta: abrir, renombrar, duplicar y eliminar. Eliminar pide confirmación en un diálogo propio
- [ ] 3.7 Buscar por título y ordenar por "editado recientemente", "creado" o "A–Z"
- [ ] 3.8 Estado vacío con una llamada a crear el primer diseño, y esqueletos de carga
- [ ] 3.9 `/design/[id]`: si el diseño no es del usuario, 404. Muestra la barra del editor con el título editable y un lienzo en blanco del tamaño correcto (el editor real llega en la meta 4)
- [ ] 3.10 Verificar: el usuario A no puede abrir, renombrar ni borrar diseños de B (probar con dos cuentas autorizadas)
- [ ] 3.11 `npm run build` sin errores, y prueba en preview y en producción

## Listo cuando
**Hito 1:** en producción se inicia sesión, se crea un diseño, se cierra sesión, se vuelve a entrar y el diseño sigue ahí. Un segundo usuario no lo ve.
