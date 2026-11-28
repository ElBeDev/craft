# Meta 1 — Inicio de sesión y cuentas

**Objetivo:** solo las personas autorizadas pueden crear cuenta. Cada usuario entra con correo y contraseña, y todo lo que crea queda ligado a su cuenta. Ninguna otra persona puede verlo.

**Depende de:** meta 0 (base de datos y variables). Las pantallas usan los componentes de la meta 2.

**Fuera de alcance por ahora:** recuperar contraseña por correo y verificación de correo, porque requieren un servicio de email. Quedan anotadas en la sección "Después". También el inicio de sesión con Google o GitHub.

## Reglas de negocio
1. **Registro con lista blanca.** Solo se aceptan correos que estén en `ALLOWED_EMAILS` (separados por coma, sin distinguir mayúsculas). Cualquier otro recibe: "Este correo no tiene acceso a Craft".
2. **Contraseña:** mínimo 8 caracteres.
3. **Sesión:** dura 30 días y se renueva con el uso. La cookie es `httpOnly` y `secure` en producción.
4. **Aislamiento:** toda consulta de datos del usuario filtra por el `userId` de la sesión del servidor, nunca por un id que mande el cliente.
5. **Rutas:**
   - Públicas: `/sign-in`, `/sign-up` y `/api/auth/*`.
   - Todo lo demás requiere sesión. Sin sesión, se redirige a `/sign-in?next=<ruta>`.
   - Con sesión, `/sign-in` y `/sign-up` redirigen a `/dashboard`.
6. **Límite de intentos:** usar el rate limit de Better Auth en los endpoints de inicio de sesión y registro, guardado en la base de datos, porque en memoria no funciona entre instancias.

## Notas técnicas (verificadas en la documentación de Next 16.4.6)
El proyecto tiene `cacheComponents: true` y `partialPrefetching: true` (vienen por defecto en `next.config.ts`). Según `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`:
- **Leer la sesión siempre detrás de un `<Suspense>`.** Leer `cookies()` o `headers()` fuera de un boundary es error de build.
- **No hacer `await` de la sesión en el nivel superior de un layout:** bloquea todo el segmento. La sesión se lee dentro de un componente envuelto en `<Suspense>`.
- **`getCurrentUser()`** con `'use cache: private'` (puede leer `cookies()` y `headers()`; se cachea solo en el navegador) y `redirect('/sign-in')` si no hay sesión. Devuelve un usuario reducido `{ id, name, email }`, nunca la sesión cruda.
- **Datos por usuario:** la función exportada resuelve el usuario y llama a una función **no exportada** con `'use cache'` + `cacheTag('designs:<userId>')`, recibiendo solo el `userId`. Así nadie puede pedir los datos de otro.
- **Server Actions:** volver a leer la sesión dentro de cada acción y llamar a `updateTag()` después de cambiar datos.
- **Nada de `export const runtime`:** Cache Components exige el runtime de Node.
- **Para compartir el usuario con Client Components:** pasar la promesa por un contexto y leerla con `use()`.
- No poner correos ni secretos en las claves de caché ni en los tags; usar el `userId`.

## Tareas

### Servidor
- [ ] 1.1 Instalar `better-auth`, `drizzle-orm`, el driver de Neon/pg y `drizzle-kit`; anotar las versiones en la Bitácora
- [ ] 1.2 `src/lib/db.ts`: cliente de Drizzle con `DATABASE_URL`
- [ ] 1.3 `src/lib/auth.ts`: Better Auth con el adaptador de Drizzle, `emailAndPassword`, `session.cookieCache`, rate limit en base de datos y `nextCookies()` como último plugin
- [ ] 1.4 Hook antes de crear usuario que valide `ALLOWED_EMAILS`
- [ ] 1.5 Generar el esquema de auth (`npx auth@latest generate`), migrar con `drizzle-kit` y confirmar las tablas en Neon
- [ ] 1.6 `src/app/api/auth/[...all]/route.ts` con `toNextJsHandler(auth)`; comprobar que `GET /api/auth/ok` devuelve `{ "status": "ok" }`
- [ ] 1.7 `src/lib/session.ts`: helper `requireUser()` para Server Components y Server Actions. Llama a `auth.api.getSession()` y redirige si no hay sesión
- [ ] 1.8 `src/proxy.ts`: solo revisa la cookie (`getSessionCookie`) y redirige. La validación real se hace en el servidor con `requireUser()`

### Cliente e interfaz (estilo de la meta 2)
- [ ] 1.9 `src/lib/auth-client.ts` con `createAuthClient()`
- [ ] 1.10 Layout de autenticación: panel visual a la izquierda (collage de tarjetas de colores con mensajes de Craft) y tarjeta blanca con el formulario a la derecha. En móvil, solo el formulario
- [ ] 1.11 `/sign-in`: correo, contraseña, botón "Entrar ⏎", error visible y enlace a registro
- [ ] 1.12 `/sign-up`: nombre, correo y contraseña; mensaje claro si el correo no está autorizado
- [ ] 1.13 Menú de cuenta en la barra superior: nombre, correo, "Mi cuenta" y "Cerrar sesión"
- [ ] 1.14 `/account`: cambiar nombre, cambiar contraseña (pide la actual) y cerrar las demás sesiones

### Verificación
- [ ] 1.15 Local: registro autorizado ✓, registro no autorizado ✗, entrar, salir, contraseña incorrecta muestra error, ruta protegida sin sesión redirige, y `?next=` regresa a la ruta original
- [ ] 1.16 Muchos intentos fallidos seguidos activan el límite
- [ ] 1.17 Lo mismo en el preview y en producción de Vercel

## Listo cuando
En producción, un correo autorizado puede registrarse, salir y volver a entrar. Un correo no autorizado no puede registrarse. Sin sesión, ninguna ruta privada es accesible.

## Después
- Recuperar contraseña y verificar correo (requiere un servicio de email del Marketplace de Vercel)
- Passkeys o 2FA (plugins de Better Auth)
- Panel de administración para editar la lista blanca sin redeploy
