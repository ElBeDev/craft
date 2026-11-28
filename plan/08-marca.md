# Meta 8 — Kit de marca

**Objetivo:** guardar una vez los colores, las fuentes y los logos propios y tenerlos a un clic en el editor, para que todos los diseños se vean consistentes. Referencia: [docs/04-marca-y-marketing/brand-kit.md](../docs/04-marca-y-marketing/brand-kit.md).

**Depende de:** metas 4, 5 (imágenes y subidas) y 7.

## Decisiones
- **Un kit por usuario**: tabla `brand_kits` con `user_id` único y `data` jsonb. Es app personal, así que no hacen falta varias marcas por ahora.
- **Contenido del kit:**
  - **Colores:** hasta 24, en HEX, con nombre opcional.
  - **Fuentes por estilo:** Título, Subtítulo y Cuerpo. Cada una con familia de la lista curada y peso.
  - **Logos:** hasta 12. Son referencias a imágenes ya subidas (`/api/files/uploads/<userId>/…`), no copias.
- **Se valida en el servidor:**
  - Colores en HEX.
  - Fuentes dentro de la lista curada y peso entre 100 y 900.
  - Logos solo de las subidas del propio usuario.
- **Página `/brand`** (se activa "Marca" en el menú). Cada cambio se guarda al momento, con aviso; no hay botón "Guardar".
- **En el editor:**
  - Panel **"Marca"** en el riel:
    - Colores: clic aplica el color a la selección; sin selección, al fondo.
    - Estilos de texto: clic inserta un texto con esa fuente.
    - "Aplicar fuentes de marca a este diseño".
    - Logos: clic inserta; también se pueden arrastrar.
  - El **selector de color** muestra primero "Mi marca".
- **"Aplicar fuentes de marca"** clasifica cada texto por su tamaño respecto a la página: ≥ 7 % del lado corto es Título, ≥ 4 % es Subtítulo y el resto es Cuerpo. A cada uno le pone la fuente y el peso de su estilo, y todo queda como un solo paso de deshacer.

## Tareas
- [x] 8.1 Tabla `brand_kits` y migración; tipo `BrandKit` con valores por defecto y validación (`parseBrandKit`)
- [x] 8.2 `getMyBrand()` (capa de datos) y `saveBrand(kit)` (Server Action, con upsert)
- [x] 8.3 Página `/brand`: colores (agregar con selector y HEX, nombrar, quitar), fuentes por estilo con vista previa, y logos (elegir de Subidas o subir uno nuevo, quitar)
- [x] 8.4 Menú: "Marca" activo
- [x] 8.5 Editor: el kit llega al store; "Mi marca" aparece en el selector de color
- [x] 8.6 Editor: panel Marca (colores, estilos de texto, aplicar fuentes, logos)
- [x] 8.7 Verificar: armar un kit, usarlo en un diseño (color, texto, logo y aplicar fuentes) y comprobar que persiste. Un logo de otro usuario debe ser rechazado

## Resultado (2026-11-27) ✅
- Migración `drizzle/0004_brand.sql`. Archivos:
  - `src/lib/brand.ts` (tipos y `parseBrandKit`)
  - `src/server/brand.ts`, `src/server/brand-actions.ts`
  - `src/app/(app)/brand/*`
  - `src/editor/ui/brand-panel.tsx`
  - `src/editor/fonts-list.ts`: lista de fuentes movida a un módulo neutral, porque el servidor no puede usar valores de un módulo `"use client"`.
- **Problema corregido:** la `key` de cada tarjeta de color incluía el HEX, así que el selector se habría cerrado a cada movimiento al arrastrar. Ahora el nombre es un campo controlado y la `key` es estable.
- **Probado en Chrome (local):**
  - Kit con 2 colores (uno llamado "Acento"), Título en Bebas Neue 400, Subtítulo en DM Sans y un logo elegido de Subidas. Todo persiste tras recargar.
  - En el editor, "Mi marca" aparece en el selector de color.
  - "Aplicar fuentes de marca" cambió 3 textos y se deshace con un solo ⌘Z.
  - El color Acento se aplicó al titular y el logo se insertó.
- **Validación (script con tsx):** acepta el kit por defecto y un logo propio. Rechaza un logo de otro usuario, una URL externa, un color no HEX, una fuente fuera de la lista y 25 colores.
- **Producción:** `/brand` → 200 con el kit guardado; el editor recibe el kit. Logs sin errores.
- **Nota:** el editor recibe el kit al abrirse. Si se cambia el kit con el editor abierto, hay que recargarlo.

## Listo cuando
Con el kit guardado, en el editor se aplica un color de marca, se insertan un título con la fuente de marca y un logo, y "Aplicar fuentes de marca" cambia los textos del diseño en un solo paso.
