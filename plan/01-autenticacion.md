# Meta 1 — Inicio de sesión y cuentas

**Objetivo:** solo existen las cuentas que creamos nosotros (2 usuarios). Se entra con **nombre de usuario y contraseña**. Todo lo que cada usuario crea queda ligado a su cuenta y nadie más lo ve.

**Depende de:** meta 0. Las pantallas usan los componentes de la meta 2.

**Decisión del usuario (2026-11-27):** sin correos y sin registro. Solo 2 usuarios, que el usuario va a definir después. Mientras tanto existe un usuario de muestra `demo`.

## Reglas de negocio
1. **Sin registro público.** No existe la página `/sign-up` y Better Auth tiene `emailAndPassword.disableSignUp: true`. Las cuentas se crean solo con el script `npm run user:create`, que usa una instancia de Better Auth con el registro habilitado y nunca se expone por HTTP.
2. **Entrada con usuario** (plugin `username`): `POST /api/auth/sign-in/username`. Internamente Better Auth exige un correo, así que el script le pone uno interno, `<usuario>@craft.invalid` (el dominio `.invalid` está reservado y nunca se usa). La entrada por correo (`/sign-in/email`) se desactiva con `disabledPaths`.
3. **Contraseña:** mínimo 8 caracteres.
4. **Sesión:** dura 30 días y se renueva una vez al día con el uso (`expiresIn` y `updateAge`). Tiene cookie cache de 5 minutos.
5. **Aislamiento:** toda consulta de datos filtra por el `userId` de la sesión leída en el servidor, nunca por un id que mande el cliente.
6. **Rutas:**
   - Públicas: `/sign-in` y `/api/auth/*`.
   - Todo lo demás requiere sesión. Sin sesión, se redirige a `/sign-in?next=<ruta>`.
   - `/sign-in` con una sesión válida redirige a `/dashboard`. Esto se valida en el servidor, no en el proxy, para evitar bucles con cookies vencidas.
7. **Límite de intentos:** el rate limit de Better Auth se guarda en la base de datos, porque en memoria no funciona entre instancias. Para `/sign-in/username` son 5 intentos por minuto. La IP se lee de `x-real-ip`, que pone Vercel.

## Notas técnicas (verificadas en la documentación de Next 16.4.6 y Better Auth 1.7)
El proyecto tiene `cacheComponents: true` y `partialPrefetching: true`. Según `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`:
- **Leer la sesión siempre detrás de un `<Suspense>`.** Leer `cookies()` o `headers()` fuera de un boundary es error de build.
- **No hacer `await` de la sesión en el nivel superior de un layout.**
- **`getCurrentUser()`** con `'use cache: private'` y `redirect('/sign-in')` si no hay sesión. Devuelve un usuario reducido `{ id, name, username }`.
- **Datos por usuario:** la función exportada resuelve el usuario y llama a una función **no exportada** con `'use cache'` + `cacheTag('designs:<userId>')`.
- **Server Actions:** volver a leer la sesión dentro de cada acción (sin caché) y llamar a `updateTag()` después de cambiar datos.
- **Nada de `export const runtime`.**
- No poner datos personales en las claves de caché ni en los tags; usar el `userId`.

Better Auth 1.7 (docs en better-auth.com/docs, versión 1.7):
- El adaptador de Drizzle viene en el paquete aparte `@better-auth/drizzle-adapter`.
- El esquema se genera con `npx auth@latest generate --adapter drizzle --dialect postgresql` y se aplica con `drizzle-kit`.
- `nextCookies()` va **al final** de los plugins.
- `disableSignUp` bloquea también las llamadas desde el servidor. Por eso el script usa una instancia aparte con el registro habilitado.
- `auth.api.*` no pasa por el rate limit; solo las peticiones del cliente.

## Tareas

### Servidor
- [x] 1.1 Instalar `better-auth`, `@better-auth/drizzle-adapter`, `drizzle-orm`, `@neondatabase/serverless`, `server-only`; y como dev: `drizzle-kit`, `tsx` y `dotenv`
- [x] 1.2 `src/db/index.ts`: Drizzle con `neon-http` y `DATABASE_URL`
- [x] 1.3 `src/lib/auth.ts`: `createAuth({ allowSignUp })` con el adaptador de Drizzle, `emailAndPassword` (`disableSignUp`), `username()`, sesión de 30 días, rate limit en base de datos, `disabledPaths` y `nextCookies()` al final
- [x] 1.4 Generar el esquema de auth en `src/db/auth-schema.ts`, migrar con `drizzle-kit` y confirmar las tablas en Neon
- [x] 1.5 `src/app/api/auth/[...all]/route.ts`; comprobar que `GET /api/auth/ok` devuelve `{ "status": "ok" }`
- [x] 1.6 `src/lib/session.ts`: `getCurrentUser()` (caché privada, para renderizar) y `requireUserId()` (sin caché, para Server Actions)
- [x] 1.7 `src/proxy.ts`: solo revisa la cookie y redirige a `/sign-in?next=`

### Usuarios (scripts)
- [x] 1.8 `npm run user:create -- <usuario> <contraseña> [nombre]`
- [x] 1.9 `npm run user:list`: lista usuario, nombre y fecha de creación, sin datos sensibles
- [x] 1.10 `npm run user:password -- <usuario> <nueva>`: restablecer la contraseña
- [x] 1.10b `npm run user:delete -- <usuario>`: borra al usuario y, en cascada, sus sesiones y diseños
- [x] 1.11 Crear el usuario de muestra `demo`. Su contraseña se guarda en `credenciales-demo.local.txt`, que está en `.gitignore`

### Interfaz (estilo de la meta 2)
- [x] 1.12 `src/lib/auth-client.ts` con `createAuthClient` y `usernameClient()`
- [x] 1.13 `/sign-in`: panel visual oscuro con tarjetas flotantes y una tarjeta blanca con usuario, contraseña y "Entrar ⏎". Muestra errores y respeta `?next=`
- [x] 1.14 Menú de cuenta en la barra superior: nombre, @usuario, "Mi cuenta" y "Cerrar sesión"
- [x] 1.15 `/account`: cambiar nombre, cambiar contraseña (pide la actual) y cerrar las demás sesiones

### Verificación
- [x] 1.16 Local: entrar ✓, contraseña incorrecta muestra error, ruta privada sin sesión redirige, `?next=` regresa a la ruta original, cerrar sesión, y que `POST /api/auth/sign-up/email` sea rechazado
- [x] 1.17 `npm run build` sin errores
- [x] 1.18 Lo mismo en producción. Muchos intentos fallidos seguidos activan el límite

## Resultado (2026-11-27) ✅
- Versiones: better-auth 1.7.28, @better-auth/drizzle-adapter 1.7.28, drizzle-orm 0.45.4, drizzle-kit 0.31.11, @neondatabase/serverless 1.2.2
- Migración `drizzle/0000_auth.sql` aplicada en Neon: user, session, account, verification, rate_limit
- **Local:** entrar ✓; contraseña incorrecta → 401 con mensaje en pantalla; `/dashboard` sin sesión → `/sign-in?next=…`; `sign-up` → 400 `EMAIL_PASSWORD_SIGN_UP_DISABLED`; `/sign-in/email` → 404; cambiar nombre ✓ (la barra se actualiza); cerrar sesión ✓
- **Producción** (https://craft-delta-nine.vercel.app): mismas pruebas ✓. Rate limit: con 1 entrada correcta y 6 fallidas en el mismo minuto, las respuestas fueron 401 ×4 y luego 429
- Usuario de muestra `demo`: contraseña en `credenciales-demo.local.txt` (no está en git)
- No probado aún: cambiar contraseña y "cerrar las demás sesiones" desde la UI

## Listo cuando
En producción, `demo` puede entrar, salir y volver a entrar. Nadie puede registrarse. Sin sesión, ninguna ruta privada es accesible.

## Después
- Crear los 2 usuarios definitivos cuando el usuario los dé, y borrar `demo`
- Passkeys o 2FA (plugins de Better Auth)
