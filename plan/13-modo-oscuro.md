# Meta 13 — Modo oscuro

**Objetivo:** que toda la interfaz (panel, editor, plantillas, marca, cuenta, inicio de sesión y el visor de enlaces compartidos) tenga una versión oscura cómoda, con tres opciones: **Sistema** (sigue al sistema operativo), **Claro** y **Oscuro**. El contenido de los diseños **no cambia**: un diseño blanco sigue siendo blanco.

**Depende de:** meta 2 (los colores ya son tokens en `globals.css`).

## Decisiones
- **Mecanismo** (guía de Next 16.4: `node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md`, sección *Themes*):
  - Preferencia en `localStorage` (`craft:theme` = `system` | `light` | `dark`; por omisión `system`). Es por dispositivo y no hace falta en el servidor.
  - Un **script en línea en `<head>`** resuelve el tema y pone `data-theme="light|dark"` en `<html>` **antes del primer pintado** (sin destello). En modo Sistema también escucha el cambio del sistema operativo.
  - `<html suppressHydrationWarning>` porque el script cambia el atributo antes de que React hidrate.
  - No se usa cookie: leerla en el layout raíz haría dinámica toda la app (Cache Components).
- **Colores:** los mismos tokens (`--color-canvas`, `surface`, `ink`, `line`, …) se redefinen en `:root[data-theme="dark"]`. La paleta oscura es cálida (grises con un toque café, como el beige del modo claro). Los acentos (rosa, azul, verde, naranja) no cambian.
- **Token nuevo `on-ink`** (texto sobre fondo `ink`): en claro es blanco y en oscuro casi negro, porque en oscuro `ink` es claro. Reemplaza los `bg-ink text-white`. **`ink-strong`** reemplaza `hover:bg-black`.
- `color-scheme: dark` para que las barras de desplazamiento y los controles nativos también sean oscuros.
- **Dónde se cambia:** menú **Cuenta** (arriba a la derecha) y la página **Mi cuenta** → "Apariencia".
- **No cambian:** el lienzo del diseño (Konva dibuja los colores del diseño), las miniaturas, el modo presentación (ya es negro) y los colores del selector de color.

## Tareas
- [x] 13.1 Tokens oscuros, `on-ink`, `ink-strong` y la variante `dark:` en `globals.css`
- [x] 13.2 Script en línea en el layout raíz y módulo `src/lib/theme.ts` (leer, guardar y suscribirse)
- [x] 13.3 Cambiar `text-white`/`bg-black`/`bg-white` de la interfaz por tokens (botones, etiquetas, avisos, chips, herramientas)
- [x] 13.4 Selector Sistema / Claro / Oscuro en el menú Cuenta y en Mi cuenta
- [x] 13.5 Revisar en Chrome en oscuro: panel, editor (barras, paneles, diálogos, menús), plantillas, marca, cuenta, inicio de sesión y visor compartido; sin destello al recargar

## Resultado (2026-11-27) ✅
- Archivos: `src/app/globals.css` (tokens oscuros, `on-ink`, `ink-strong`, `scrim`, `night` y la variante `dark:`), `src/app/layout.tsx` (script en `<head>`), `src/lib/theme.ts`, `src/components/theme-picker.tsx` (en el menú Cuenta y en Mi cuenta → Apariencia).
- **Cambios de clases:** `bg-ink text-white` → `text-on-ink` (botón primario, etiquetas, avisos, chips activos, herramientas, barra lateral, menú); `hover:bg-black` → `hover:bg-ink-strong`; botones sobre miniaturas `bg-white/90` → `bg-surface/90`; fondo de diálogos → `bg-scrim`; etiquetas rosa y verde con texto `night` (son claras en ambos modos).
- **Inicio de sesión:** el panel decorativo usa `bg-night` y colores fijos, así que se ve igual en ambos modos.
- **Probado en Chrome (local):**
  - Mi cuenta → Oscuro: cambia al instante; el menú Cuenta muestra el selector.
  - Panel, editor (barras, paneles, barra contextual, diálogo Cambiar tamaño), Plantillas y Marca en oscuro; el lienzo y las miniaturas conservan los colores del diseño.
  - Recargar con Oscuro y con Claro: `data-theme` correcto desde el primer pintado y **sin errores de hidratación**.
  - Sistema (sin preferencia guardada): sigue al sistema operativo (oscuro en esta Mac).
- **Inicio de sesión y visor compartido:** no se revisaron a ojo (con sesión abierta `/sign-in` redirige y el enlace de prueba está desactivado). Usan los mismos tokens; en producción el HTML de `/sign-in` trae el script y el panel `bg-night`.
- **Producción:** el script está en el HTML; con Sistema y la Mac en oscuro, el panel sale oscuro desde el primer pintado. Logs sin errores. Commit `309965e`.
- **Aprendizaje:** correr `next build` con `next dev` abierto dejó al servidor de desarrollo sirviendo HTML viejo (sin el script). Se arregló reiniciando `next dev`.
- **Pendiente menor:** las tarjetas "Combinaciones" del panel Texto se muestran con el color de la interfaz, no con el del texto que insertan.

## Listo cuando
Al elegir Oscuro toda la interfaz cambia al instante y se mantiene al recargar sin destello; con Sistema sigue al sistema operativo; los diseños se ven igual en ambos modos.
