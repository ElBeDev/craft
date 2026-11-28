# Meta 0 — Infraestructura

**Objetivo:** el repo tiene la app base, está conectado a Vercel con base de datos y variables, y cada push despliega.

**Fuera de alcance:** cualquier pantalla o funcionalidad propia (eso empieza en las metas 1 y 2).

## Tareas

### Repo y app base
- [ ] 0.1 `git init` con rama `main` y `origin` → `https://github.com/ElBeDev/craft.git`
- [ ] 0.2 Crear la app Next.js sin tocar `docs/`, `plan/`, `PLAN.md`, `CLAUDE.md` ni `canva-servicios.md`: generarla en una carpeta temporal y mover los archivos a la raíz. Opciones: TypeScript, Tailwind, App Router, ESLint, `src/`, alias `@/*`
- [ ] 0.3 `.gitignore` con `.env*`, `.vercel`, `node_modules`, `.next`
- [ ] 0.4 Anotar en la Bitácora las versiones exactas de Next, React y Tailwind. Leer `node_modules/next/dist/docs/` (o el `AGENTS.md` generado) antes de escribir código
- [ ] 0.5 `npm run build` sin errores
- [ ] 0.6 Primer commit y `git push -u origin main`

### Vercel
- [ ] 0.7 `vercel link` (proyecto `craft`) y conectar el repo de GitHub para que haya deploys automáticos
- [ ] 0.8 Provisionar Postgres: `vercel integration add neon --no-claim`. Si pide navegador o aceptar términos, el usuario lo completa
- [ ] 0.9 Variables en Vercel:
  - `DATABASE_URL`: la crea Neon
  - `BETTER_AUTH_SECRET`: `openssl rand -base64 32`, en Production, Preview y Development
  - `BETTER_AUTH_URL`: dominio de producción, **solo en Production**
  - `ALLOWED_EMAILS`: correo(s) autorizados (los define el usuario)
- [ ] 0.10 `vercel env pull .env.local --yes` y confirmar los nombres con `vercel env ls` (sin imprimir valores)
- [ ] 0.11 Verificar que el deploy de producción carga en la URL de Vercel

## Listo cuando
- La app base se ve en la URL de producción de Vercel.
- `.env.local` tiene `DATABASE_URL` y los secretos de auth (comprobado por nombre, no por valor).
- `git log` en GitHub muestra el commit inicial.

## Notas
- Si la CLI de Vercel vuelve a dar timeout, revisar Cloudflare WARP (ver Bitácora).
