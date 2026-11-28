# Meta 14 — Biblioteca de plantillas con licencia libre (y fotos de stock)

**Objetivo:** muchas plantillas listas para "solo editar", tomadas de fuentes con **licencia libre**, convertidas al formato de Craft y con fotos de stock libres. Referencia: [docs/08-plantillas/](../docs/08-plantillas/).

**Decisión del usuario (2026-11-27):** nada copiado de Canva u otros sitios con derechos (sus términos lo prohíben). Se buscan plantillas con licencia libre y se usan fotos de stock libres.

## Fuentes y licencias (revisado el 2026-11-27)
| Fuente | Licencia | Cómo se usa | Veredicto |
|---|---|---|---|
| **Figma Community** (archivos gratuitos) | **CC BY 4.0** por defecto: uso y adaptación, incluso comercial, **dando crédito** al autor. Algunos autores agregan otras condiciones en la descripción: se revisa cada archivo | API REST de Figma (`GET /v1/files/:key`) con un token personal. Los archivos de la comunidad se leen después de "Abrir en Figma" (queda una copia en tus borradores) | ✅ Fuente principal |
| Penpot (libraries & templates) | Varía por archivo (CC BY, MIT…) | Archivos `.penpot`; casi todo son kits de interfaz e íconos, no plantillas para redes | ⚪ Quizá después |
| Polotno, Canva, Kittl, Envato, Freepik | Propietarias o con restricciones | — | ❌ No |
| **Pexels** (fotos) | Licencia Pexels: uso gratis personal y comercial; no vender las fotos tal cual ni montar otro banco de fotos. La API pide una clave gratuita y dar crédito al fotógrafo cuando se pueda | API (`/v1/search`) con clave | ✅ Fotos |

## Decisiones
- **Biblioteca común:** tabla `library_templates` (todas las cuentas la ven), separada de las plantillas propias de cada usuario. Cada plantilla guarda **categoría** y **crédito** (autor, enlace y licencia), que se muestran en la galería.
- **Imágenes de la biblioteca** en Blob privado bajo `library/…`. Cualquier usuario con sesión las puede ver por `/api/files/library/…` (y el enlace compartido, si el diseño las usa). `IMAGE_SRC` acepta esas rutas.
- **Importador** `scripts/import-figma.mts` (lo corre el dueño del proyecto, no la app):
  - Cada **frame de primer nivel** del archivo se vuelve una plantilla (el formato se elige por medidas: post, historia, presentación… o personalizado).
  - Rectángulos, elipses, líneas, textos y grupos se convierten a elementos editables de Craft. Los rellenos con foto pasan a imágenes con recorte tipo "cubrir".
  - Lo que Craft no sabe dibujar (vectores, degradados, sombras, máscaras, formas booleanas) se **rasteriza** con la API de Figma (`/v1/images`, PNG ×2) y entra como imagen: se ve igual, pero esa parte no se edita como forma.
  - Fuentes: se conserva la familia si existe en Google Fonts; si no, se cambia por Inter.
  - Opción `--pexels "<búsqueda>"`: cambia las fotos de la plantilla por fotos de Pexels y guarda el crédito del fotógrafo.
- **Claves** (las pone el usuario; nunca se escriben en el repo ni en el chat): `FIGMA_TOKEN` (token personal de Figma con permiso de lectura de archivos) y `PEXELS_API_KEY`, en `.env.local`.
- **Uso:** en Plantillas aparece la sección **Biblioteca** con filtro por categoría; "Usar" crea un diseño nuevo (como las de inicio).

## Tareas
- [x] 14.1 Tabla `library_templates` (migración 0007) y lectura `listLibraryTemplates`
- [x] 14.2 Rutas de imagen `library/…`: `IMAGE_SRC`, `/api/files` y `/api/share`
- [x] 14.3 Conversor Figma → Craft (puro, con prueba sobre un JSON de ejemplo)
- [x] 14.4 Script `import-figma.mts`: descarga el archivo, rasteriza lo necesario, sube imágenes, crea las plantillas con crédito
- [x] 14.5 Galería "Biblioteca" en Plantillas (categorías, crédito, usar)
- [~] 14.6 Fotos de Pexels en el importador (`--pexels`)
- [ ] 14.7 Importar los archivos que elija el usuario y verificar en Chrome (fidelidad, edición, crear diseño)

## Avance (2026-11-27)
- **Hecho:**
  - Tabla `library_templates` (migración `0007`, aplicada) y `src/server/library.ts`.
  - Rutas `library/…` en `IMAGE_SRC`, `/api/files` (cualquier usuario con sesión) y `/api/share` (si el diseño las usa).
  - `createFromTemplate({ library })`.
  - Conversor `src/lib/figma-convert.ts`, probado con `scripts/test-figma-convert.mts`: escala 540×675 → 1080×1350, texto con fuente, alineación, mayúsculas y espaciado; grupo; foto con recorte "cubrir"; cuadrado girado 90° con el origen correcto; estrella rasterizada; nodo oculto omitido; resultado válido para el modelo.
  - Script `scripts/import-figma.mts` (lectura de Figma, rasterizado por lotes, fotos del archivo o de Pexels, `sharp` para medir y comprimir, subida a Blob, `--dry-run` y `--replace`).
  - Galería **Biblioteca** en `/templates` con categorías y crédito (vacía hasta importar). Probada en Chrome local.
- **La posición se calcula desde la caja absoluta** (centro y giro), no desde `relativeTransform`, porque en Figma los hijos de un grupo se miden respecto al frame y no al grupo; así no depende de esa regla.
- **Falta:** el token de Figma y los archivos elegidos para importar de verdad (14.6 y 14.7).
- **Candidatos encontrados en Figma Community** (hay que revisar la licencia de cada uno antes de importar):
  - [24+ Social Media Templates Kit for Instagram Posts (Library Bundle)](https://www.figma.com/community/file/1329188757031069455/24-social-media-templates-kit-for-instagram-posts-library-bundle)
  - [24+ Social Media Templates Kit (Dark & Bright)](https://www.figma.com/community/file/1343611826916990211/24-social-media-templates-kit-for-instagram-posts-dark-bright)
  - [Social Media Templates – Basic Instagram Posts](https://www.figma.com/community/file/1327369423437270391/social-media-templates-basic-instagram-posts)
  - [Social Media Templates Library for Business & Creators](https://www.figma.com/community/file/1289887035593773338/social-media-templates-library-for-business-creators)
  - [Social Media Kit](https://www.figma.com/community/file/1319794110289216751/social-media-kit)
  - [Social Media Content Creation System (Instagram, LinkedIn, X)](https://www.figma.com/community/file/1340718790610162838/social-media-content-creation-system-templates-bundle-kit-for-instagram-linkedin-and-x-modern)
  - [Social Media Templates for Instagram Carousel Posts](https://www.figma.com/community/file/1360603444872820119/social-media-templates-for-instagram-carousel-posts)
  - [BRIX Agency – Social Media Templates Figma Kit (300+)](https://www.figma.com/community/file/1236375586173562090/social-media-templates-figma-kit-brix-agency): ⚠️ BRIX publica su propia licencia de plantillas además de la de Figma; revisarla antes.

## Lo que necesita el usuario
1. **Token de Figma:** Figma → Settings → Security → *Personal access tokens* → permiso de solo lectura para el contenido de archivos. Ponerlo en `.env.local` como `FIGMA_TOKEN=…`.
2. **Elegir plantillas:** en figma.com/community buscar (p. ej. "instagram post template", "story template", "presentation template"), revisar que sea **gratis** y sin condiciones extra en la descripción, presionar **"Open in Figma"** y pasar el enlace de la copia (o del archivo de la comunidad para el crédito).
3. **Clave de Pexels:** pexels.com/api → clave gratuita → `.env.local` como `PEXELS_API_KEY=…`.

## Listo cuando
En Plantillas hay una Biblioteca con muchas plantillas de fuentes libres, con su crédito, que se ven como el original y se abren como diseños editables.
