# Preparar archivos para imprimir

Esta guía explica cómo preparar un diseño de Canva para que salga bien impreso, ya sea con [Canva Print](canva-print.md) o con una imprenta externa. Cubre los conceptos que más causan problemas: **sangrado**, **márgenes seguros**, **resolución**, **color (RGB vs CMYK)**, **tipografía** y **exportación en PDF para impresión**.

---

## Por qué importa

Lo que ves en pantalla no siempre sale igual en papel. Los errores más comunes son:
- **Bordes blancos** porque el fondo no llegaba hasta el borde (falta de sangrado).
- **Texto cortado** porque estaba demasiado cerca del borde (fuera del margen seguro).
- **Imágenes pixeladas** por baja resolución.
- **Colores apagados o distintos** por la diferencia entre RGB y CMYK.

---

## 1. Tamaño correcto

- **Diseña desde el inicio con el tamaño final** del producto (por ejemplo, 9 × 5 cm o carta).
- Para crear un tamaño personalizado: **Crear un diseño → Tamaño personalizado**, y elige mm, cm o pulgadas (no píxeles) si vas a imprimir.
- Si cambias el tamaño después, revisa todo; los elementos se pueden mover o recortar.

---

## 2. Sangrado (bleed)

### Qué es
Una franja extra (normalmente de **3 mm** por lado, aunque algunas imprentas piden 5 mm o 1/8 de pulgada) **fuera** del tamaño final. La imprenta corta dentro de esa franja, y como el corte nunca es perfecto, el sangrado evita que queden filos blancos.

### Cómo activarlo en Canva
1. **Archivo → Ver configuración → Mostrar sangrado de impresión.**
2. Aparece un borde punteado alrededor del lienzo.
3. Estira los fondos, fotos y formas que tocan el borde **hasta el límite exterior** del sangrado.

### Reglas
- Todo lo que debe llegar "al borde" debe **llegar hasta el sangrado**.
- **Nunca pongas texto ni logos** en la zona de sangrado: se cortan.

---

## 3. Margen seguro (safe zone)

### Qué es
Una zona **hacia adentro** del borde final donde no se debe poner nada importante. Protege contra variaciones del corte.

### Cómo verlo en Canva
- **Archivo → Ver configuración → Mostrar márgenes.**

### Reglas
- Texto, logos, teléfonos y QR siempre **dentro del margen**.
- Valores típicos: **3–5 mm** en piezas pequeñas (tarjetas) y **5–10 mm** o más en piezas grandes.
- En **folletos plegados**, deja margen también a cada lado de los **pliegues**.

### Diagrama

```
┌───────────────────────────────┐  ← Límite del sangrado (se corta)
│ ┌───────────────────────────┐ │  ← Corte final (tamaño real)
│ │ ┌───────────────────────┐ │ │  ← Margen seguro
│ │ │                       │ │ │
│ │ │   Texto y logos aquí  │ │ │
│ │ │                       │ │ │
│ │ └───────────────────────┘ │ │
│ └───────────────────────────┘ │
└───────────────────────────────┘
  Fondo e imágenes hasta el borde exterior
```

---

## 4. Resolución de imágenes

### Regla general
Para impresión de calidad se usan **300 ppp (DPI)** al tamaño final. Para formatos grandes vistos de lejos (lonas, posters grandes), puede bastar con **100–150 ppp**.

### Cuántos píxeles necesitas

| Tamaño impreso | Píxeles a 300 ppp (aprox.) |
|---|---|
| Tarjeta 9 × 5 cm | 1063 × 591 px |
| Media carta (14 × 21.6 cm) | 1654 × 2551 px |
| Carta (21.6 × 27.9 cm) | 2551 × 3295 px |
| A4 (21 × 29.7 cm) | 2480 × 3508 px |
| Poster 45 × 60 cm | 5315 × 7087 px |

Fórmula: `píxeles = (cm ÷ 2.54) × 300`.

### Cómo revisar en Canva
- Haz zoom al **100% o más** y revisa si se ven bordes "escalonados" o borrosos.
- Canva Print puede mostrar una **advertencia de baja resolución**.
- Las fotos de stock de Canva normalmente tienen buena resolución; las que **descargas de redes sociales o WhatsApp** casi nunca la tienen.

### Gráficos vectoriales
- Las formas, los íconos vectoriales, los textos y los SVG **no pierden calidad** al escalar.
- Los logos conviene tenerlos en **SVG** o en PNG de muy alta resolución.

---

## 5. Color: RGB vs CMYK

### La diferencia
- **RGB** (rojo, verde, azul): cómo emiten color las pantallas. Puede mostrar colores muy brillantes (neones, azules eléctricos).
- **CMYK** (cian, magenta, amarillo, negro): las tintas de impresión. Su gama es más reducida, así que algunos colores RGB salen más apagados.

### En Canva
- El editor trabaja en **RGB**.
- Al descargar como **PDF impresión**, puedes elegir el **perfil de color CMYK** (disponible en planes de pago; la opción exacta puede variar). Canva hace la conversión.
- Canva Print maneja la conversión por ti.

### Consejos de color
- **Evita neones y RGB muy saturados** si la fidelidad es crítica, o haz una prueba.
- Si tu marca tiene **colores CMYK o Pantone oficiales**, pide a la imprenta una prueba de color.
- **Negro de texto**: el negro normal funciona bien para texto.
- **Negro de fondo grande**: un "negro enriquecido" (con algo de C, M y Y además de K) se ve más profundo, pero pregúntale a tu imprenta qué recomienda; en Canva no controlas los porcentajes CMYK directamente.
- **No confíes 100% en la pantalla**: el brillo de los monitores y teléfonos varía mucho.

---

## 6. Tipografía

- **Tamaño mínimo** de unos **6–7 pt** para texto pequeño, y **9–12 pt** para leer cómodamente.
- **Contraste suficiente** entre texto y fondo.
- Evita **texto fino** sobre fondos de foto con mucho detalle.
- Canva **incrusta las fuentes** en el PDF, así que no tienes que mandarlas a la imprenta.
- Si la imprenta pide **texto convertido a contornos**, el PDF de Canva normalmente es suficiente; si insisten, consulta con ellos.

---

## 7. Líneas y detalles finos

- Las líneas de menos de ~0.25 pt pueden **desaparecer** al imprimir.
- Los bordes alrededor de una tarjeta, pegados al corte, se ven **disparejos** porque el corte varía. Si quieres un marco, aléjalo del borde o evítalo.

---

## 8. Exportar en PDF para impresión

1. Haz clic en **Compartir → Descargar**.
2. En **Tipo de archivo** elige **PDF para impresión**.
3. Activa **Marcas de corte y sangrado** si vas a imprimir con una imprenta externa.
4. Activa **Aplanar PDF** si la imprenta tiene problemas con las transparencias (convierte todo a una sola capa).
5. **Perfil de color**: elige CMYK si está disponible y la imprenta lo pide.
6. Selecciona las **páginas** que quieres.
7. Descarga.

Ver [exportacion.md](../07-editor/exportacion.md) para todos los formatos.

### PDF estándar vs PDF impresión

| | PDF estándar | PDF impresión |
|---|---|---|
| Uso | Pantalla, correo, compartir | Imprenta |
| Calidad de imagen | Comprimida | Alta |
| Peso | Ligero | Pesado |
| Marcas de corte y sangrado | No | Opcional |
| CMYK | No | Opcional (planes de pago) |

---

## 9. Checklist antes de mandar a imprimir

- [ ] El tamaño del diseño es **igual al tamaño final** del producto.
- [ ] El **sangrado** está activado y los fondos llegan hasta el borde exterior.
- [ ] Todo el texto y los logos están **dentro del margen seguro**.
- [ ] Las imágenes se ven **nítidas al 100%** (300 ppp al tamaño final).
- [ ] Revisé **ortografía, teléfonos, correos, URLs y fechas**.
- [ ] Probé que los **códigos QR** funcionan al escanearlos desde la pantalla.
- [ ] Los colores son razonables para CMYK (sin neones críticos).
- [ ] No hay líneas ultrafinas ni marcos pegados al corte.
- [ ] Exporté como **PDF para impresión** con las opciones que pide la imprenta.
- [ ] Para piezas plegadas, revisé el orden de los paneles.
- [ ] Hice una **impresión de prueba** en casa o pedí una muestra si es un tiraje grande.

---

## Relacionado

- [Canva Print](canva-print.md)
- [Productos impresos](productos-impresos.md)
- [Exportación](../07-editor/exportacion.md)
- [Lienzo y composición](../07-editor/lienzo-y-composicion.md)
- [Imágenes y fotos](../07-editor/imagenes-y-fotos.md)
- [Texto y tipografía](../07-editor/texto-y-tipografia.md)
- [Índice general](../README.md)
