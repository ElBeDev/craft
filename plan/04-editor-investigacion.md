# Investigación: cómo trabajan los mejores editores (2026-11-27)

Referencia para la [meta 4](04-editor.md). Se estudiaron Canva, Figma (y Figma Slides), Adobe Express, Kittl, Penpot, Polotno Studio, Photopea, y tldraw/Excalidraw para microinteracciones. Se tomaron **patrones generales**, no marca ni diseño visual de nadie.

Canva y Adobe Express bloquean la lectura automática de su ayuda (403). Sus datos vienen de fragmentos de búsqueda en sus dominios oficiales. **[NV]** = no verificado en una fuente oficial.

## 1. Distribución de la interfaz
- **Canva:** barra contextual horizontal **fija sobre el lienzo**, distinta según el elemento. La precisión y las capas van en un panel "Posición".
- **Figma (UI3):** probó paneles flotantes y los retiró porque estorbaban. Hoy usa paneles acoplados y redimensionables, con las herramientas abajo.
- **Figma Slides:** esconde lo avanzado tras un "modo diseño".
- **Adobe Express:** recibe quejas porque su barra flotante tapa el contenido y no se puede mover.
- **Polotno:** se organiza en SidePanel, Toolbar, Workspace, ZoomButtons y PagesTimeline.
- **→ Craft:**
  - Barra superior: título, guardado, deshacer, exportar.
  - Riel de íconos a la izquierda con un panel plegable de unos 320 px.
  - **Barra contextual fija** sobre el lienzo, nunca flotante encima del objeto.
  - Panel derecho "Posición" plegable: X/Y/W/H/rotación, alinear y capas.
  - Zoom abajo.

## 2. Lienzo
- **Zoom:**
  - Figma: pinch, ⌘+/−, Shift+1 ajustar, Shift+2 a la selección.
  - Kittl: el porcentaje se puede escribir.
  - tldraw: la rueda hace paneo en trackpad y zoom con ratón.
  - **→ Craft:** rueda = paneo; Ctrl/⌘ + rueda y pinch = zoom hacia el cursor.
- **Paneo:** Espacio + arrastrar, y tecla H.
- **Selección (Figma y Penpot):**
  - Clic selecciona el grupo.
  - Doble clic o Enter entra al grupo; Shift+Enter sale.
  - ⌘/Ctrl + clic hace selección profunda.
  - Shift + clic suma o quita.
  - Arrastrar en vacío dibuja un marco de selección.
  - Esc deselecciona.
- **Transformador:**
  - Shift mantiene la proporción y, al rotar, salta de 15° en 15°.
  - Alt escala desde el centro.
  - Konva 10 ya trae ambos comportamientos (`keepRatio || shiftKey`, `centeredScaling || altKey`, snap de 15° con Shift desde 10.8).
- **Snapping:**
  - Bordes y centros de la página y de otros elementos.
  - Guías magenta con etiqueta de distancia.
  - Umbral de unos 8 px de pantalla, ajustado según el zoom (tldraw).
  - ⌘/Ctrl mantenido desactiva el ajuste.
- **Empujar:** flechas mueven 1 px y Shift + flechas 10 px. Una ráfaga cuenta como un solo paso de deshacer.

## 3. Texto
- **Figma:** clic crea ancho automático; arrastrar, ancho fijo. Redimensionar a mano lo pasa a fijo.
- **Canva:** asas laterales = ancho y reacomodo del texto; esquinas = escala todo, fuente incluida.
- **Canva:** ⇧⌘. / ⇧⌘, cambian el tamaño de fuente. El panel Texto trae Título, Subtítulo, Cuerpo y combinaciones prediseñadas.
- **→ Craft:**
  - T y clic, o T y arrastrar, para crear.
  - Doble clic edita en el lugar.
  - Barra contextual: fuente, tamaño, color, negrita, cursiva, alineación, interlineado, espaciado y mayúsculas.

## 4. Formas, líneas e imágenes
- Un clic en el panel inserta al centro de la vista; arrastrar coloca donde se suelta **[NV]**.
- Canva:
  - Soltar una foto sobre un marco la ajusta dentro.
  - Doble clic recoloca o recorta, sin destruir la imagen.
  - "Reemplazar" en la barra.
- Photopea: Enter confirma el recorte y Esc cancela.

## 5. Capas
- **Canva:**
  - Arrastrar con una línea de inserción para reordenar.
  - ⌘] / ⌘[ suben o bajan un nivel.
  - ⌘G / ⇧⌘G agrupan y desagrupan.
- **Penpot:** doble clic en el nombre lo renombra; ojo y candado en cada fila.
- **→ Craft:**
  - Fila con miniatura, nombre editable, y ojo y candado al pasar el cursor.
  - Lo bloqueado no se puede seleccionar en el lienzo, pero sí desde el panel.

## 6. Color
- **Canva:** colores del documento, cuentagotas, paleta de marca.
- **Figma:** cuentagotas con la tecla I y degradados.
- **→ Craft:**
  - HEX y opacidad, recientes y colores del documento.
  - Después: cuentagotas (EyeDropper API, solo en Chromium), "Mi paleta" y degradados.

## 7. Historial y guardado
- **Canva:** guarda cada pocos segundos y muestra "Todos los cambios guardados".
- **Figma:** punto de control cada 30 min, versiones con nombre (⌥⌘S) y restauración no destructiva.
- **Kittl:** pierde el historial de deshacer al recargar (mala práctica).
- **→ Craft:**
  - Guardado automático con espera de unos 1 s y tres estados: Guardando…, Guardado, Sin conexión.
  - Aviso al salir si hay cambios sin guardar.
  - Después: cola local y versiones.

## 8. Menú contextual, atajos y comandos
- **Menú contextual según la selección:** copiar, pegar, duplicar, eliminar, orden, agrupar, bloquear, ocultar y "Seleccionar capa".
- **Paleta de comandos:** Figma usa ⌘K; Canva usa "/" o ⌘E.
- **→ Craft:** paleta de comandos después del MVP.
- **Atajos:** se bloquea la acción del navegador (`preventDefault`) en ⌘+, ⌘−, ⌘0 y ⌘D.

## 9. Lo que hace grande a un editor
- **Respuesta inmediata:** medidas en vivo al redimensionar y ángulo al rotar.
- **Estados vacíos útiles:** panel abierto en Texto y una pista en el lienzo.
- **Rendimiento:** Konva con capas separadas (contenido y controles) y `listening:false` en lo decorativo. Hay quejas reales de lentitud con muchas capas.
- **Accesibilidad:** foco visible, `prefers-reduced-motion` y "?" para ver los atajos. Canva reconoce en su VPAT que el lienzo no es plenamente accesible con teclado.
- **Nunca tapar el lienzo.**

## Atajos acordados para Craft

| Acción | Mac | Windows |
|---|---|---|
| Deshacer / Rehacer | ⌘Z / ⇧⌘Z | Ctrl+Z / Ctrl+Shift+Z o Ctrl+Y |
| Copiar / Pegar / Duplicar | ⌘C / ⌘V / ⌘D | Ctrl+C / Ctrl+V / Ctrl+D |
| Eliminar | ⌫ / Supr | Backspace / Supr |
| Agrupar / Desagrupar | ⌘G / ⇧⌘G | Ctrl+G / Ctrl+Shift+G |
| Subir / bajar un nivel | ⌘] / ⌘[ | Ctrl+] / Ctrl+[ |
| Al frente / al fondo | ⌥⌘] / ⌥⌘[ | Ctrl+Alt+] / Ctrl+Alt+[ |
| Bloquear / Ocultar | ⇧⌘L / ⇧⌘H | Ctrl+Shift+L / Ctrl+Shift+H |
| Seleccionar todo / Deseleccionar | ⌘A / Esc | Ctrl+A / Esc |
| Entrar / salir de un grupo | Enter / ⇧Enter | Enter / Shift+Enter |
| Empujar | Flechas (⇧ = 10 px) | Flechas (Shift = 10 px) |
| Zoom + / − | ⌘+ / ⌘− | Ctrl++ / Ctrl+− |
| Ajustar / selección / 100 % | ⇧1 / ⇧2 / ⇧0 | Shift+1 / Shift+2 / Shift+0 |
| Mano | Espacio mantenido, H | Espacio mantenido, H |
| Mover / Texto / Rect. / Elipse / Línea | V / T / R / O / L | V / T / R / O / L |
| Tamaño de fuente ± | ⇧⌘. / ⇧⌘, | Ctrl+Shift+. / Ctrl+Shift+, |
| Ver atajos | ? | ? |

## Fuentes principales
- **Figma:**
  - https://help.figma.com/hc/en-us/articles/360040449873
  - https://help.figma.com/hc/en-us/articles/360039956914
  - https://help.figma.com/hc/en-us/articles/27378154668951
  - https://help.figma.com/hc/en-us/articles/360041065034
  - https://www.figma.com/blog/our-approach-to-designing-ui3/
- **Canva:**
  - https://www.canva.com/help/canva-keyboard-shortcuts/
  - https://www.canva.com/help/using-frames/
  - https://www.canva.com/help/layer-group-align/
  - https://www.canva.com/help/changes-didnt-save/
- **Adobe Express:** https://community.adobe.com/questions-329/contextual-bar-please-get-rid-or-relocate-this-menu-bar-1470131
- **Kittl:**
  - https://help.kittl.com/editing-and-design/basic-handling
  - https://www.kittl.com/blogs/kittl-keyboard-shortcuts-guide/
- **Penpot:** https://help.penpot.app/user-guide/designing/layers/
- **Polotno:** https://polotno.com/docs/overview
- **Photopea:**
  - https://www.photopea.com/learn/free-transform
  - https://www.photopea.com/learn/navigation
- **tldraw:**
  - https://tldraw.dev/sdk-features/snapping
  - https://tldraw.dev/sdk-features/camera
- **Konva:** https://github.com/konvajs/konva/blob/master/src/shapes/Transformer.ts y su CHANGELOG (10.6–10.11)

## Proyectos de código revisados (GitHub, 2026-11-27)

| Proyecto | Licencia | Veredicto |
|---|---|---|
| konva 10.11 / react-konva 19.3.2 | MIT | **Base elegida.** react-konva pide React ^19.3.0, el mismo que usamos |
| fabric.js 7.4 | MIT | Alternativa sólida, pero se lleva peor con el estado de React |
| Polotno SDK 4.24 | Comercial | **Descartado:** exige suscripción en producción, incluso para uso interno |
| tldraw 5.6 | Licencia propia | Descartado: orientado a pizarras y con licencia de producción |
| Davronov-Alimardon/canva-clone | Apache-2.0 | Solo ideas: usa Next 14 y Fabric 5 |
| salgum1114/react-design-editor | MIT | Solo ideas: usa Fabric y Ant Design |
| Penpot | MPL-2.0 | Aplicación completa en Clojure: referencia de UX, no de código |
