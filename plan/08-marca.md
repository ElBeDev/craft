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
- [ ] 8.1 Tabla `brand_kits` y migración; tipo `BrandKit` con valores por defecto y validación (`parseBrandKit`)
- [ ] 8.2 `getMyBrand()` (capa de datos) y `saveBrand(kit)` (Server Action, con upsert)
- [ ] 8.3 Página `/brand`: colores (agregar con selector y HEX, nombrar, quitar), fuentes por estilo con vista previa, y logos (elegir de Subidas o subir uno nuevo, quitar)
- [ ] 8.4 Menú: "Marca" activo
- [ ] 8.5 Editor: el kit llega al store; "Mi marca" aparece en el selector de color
- [ ] 8.6 Editor: panel Marca (colores, estilos de texto, aplicar fuentes, logos)
- [ ] 8.7 Verificar: armar un kit, usarlo en un diseño (color, texto, logo y aplicar fuentes) y comprobar que persiste. Un logo de otro usuario debe ser rechazado

## Listo cuando
Con el kit guardado, en el editor se aplica un color de marca, se insertan un título con la fuente de marca y un logo, y "Aplicar fuentes de marca" cambia los textos del diseño en un solo paso.
