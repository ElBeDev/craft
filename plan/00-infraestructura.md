# Meta 0 — Infraestructura

**Objetivo:** el repo tiene la app base, está conectado a Vercel con base de datos y variables, y cada push despliega.

**Fuera de alcance:** cualquier pantalla o funcionalidad propia (eso empieza en las metas 1 y 2).

## Tareas

### Repo y app base
- [x] 0.1 `git init` con rama `main` y `origin` → `https://github.com/ElBeDev/craft.git`
- [x] 0.2 Crear la app Next.js sin tocar `docs/`, `plan/`, `PLAN.md`, `CLAUDE.md` ni `canva-servicios.md`: generarla en una carpeta temporal y mover los archivos a la raíz. Opciones: TypeScript, Tailwind, App Router, ESLint, `src/`, alias `@/*`
- [x] 0.3 `.gitignore` con `.env*`, `.vercel`, `node_modules`, `.next`
- [x] 0.4 Anotar en la Bitácora las versiones exactas de Next, React y Tailwind. Leer `node_modules/next/dist/docs/` (o el `AGENTS.md` generado) antes de escribir código
- [x] 0.5 `npm run build` sin errores
- [x] 0.6 Primer commit y `git push -u origin main`

### Vercel
- [x] 0.7 `vercel link` (proyecto `craft`) y conectar el repo de GitHub para que haya deploys automáticos
- [x] 0.8 Provisionar Postgres: `vercel integration add neon --no-claim`. Si pide navegador o aceptar términos, el usuario lo completa
- [ ] 0.9 Variables en Vercel:
  - ✅ `DATABASE_URL`: la crea Neon (recurso `craft-db`)
  - ✅ `BETTER_AUTH_SECRET`: `openssl rand -base64 32`, en Production, Preview y Development (tipo Secret)
  - ✅ `BETTER_AUTH_URL`: `https://craft-delta-nine.vercel.app`, **solo en Production**
  - ⏳ `ALLOWED_EMAILS`: correo(s) autorizados. **Pendiente: el usuario debe decir cuáles**
- [x] 0.10 `vercel env pull .env.local --yes` y confirmar los nombres con `vercel env ls` (sin imprimir valores)
- [x] 0.11 Verificar que el deploy de producción carga en la URL de Vercel

## Listo cuando
- La app base se ve en la URL de producción de Vercel.
- `.env.local` tiene `DATABASE_URL` y los secretos de auth (comprobado por nombre, no por valor).
- `git log` en GitHub muestra el commit inicial.

## Resultado (2026-11-27)
- Next.js **16.4.6**, React **19.3.0**, Tailwind **4.3.3** (`@tailwindcss/turbopack`), TypeScript 5, ESLint 9. Generado con `create-next-app@latest`; el `AGENTS.md` de Next se importa desde `CLAUDE.md`
- Commit inicial `4d0811d` en `origin/main`
- Proyecto Vercel `bernardps-projects-7a5c462a/craft` (Hobby), repo de GitHub conectado
- Producción: **https://craft-delta-nine.vercel.app** (deploy `craft-1r3kzoae6`, build de 20s, HTTP 200). Alias de rama: `craft-git-main-bernardps-projects-7a5c462a.vercel.app`
- Neon `craft-db` conectado a los 3 entornos. También creó `NEON_AUTH_BASE_URL` y `VITE_NEON_AUTH_URL` (Neon Auth), que **no** usamos porque la auth es Better Auth propia

## Notas
- Si la CLI de Vercel vuelve a dar timeout, revisar Cloudflare WARP (ver Bitácora).
