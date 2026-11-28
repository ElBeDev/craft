# Bulk Create (Creación masiva)

**Bulk Create** genera **muchos diseños a la vez** a partir de una sola plantilla y una tabla de datos (CSV, Excel, Google Sheets o datos escritos a mano). Cada fila de la tabla se convierte en un diseño distinto, con su texto e imagen correspondiente.

[← Volver al índice](../README.md)

---

## Para qué sirve

- **Certificados y diplomas** con el nombre de cada participante.
- **Gafetes / credenciales** para eventos.
- **Tarjetas de presentación** para todo el equipo.
- **Posts de productos** con nombre, precio y foto de cada uno.
- **Invitaciones personalizadas**.
- **Etiquetas** de producto o envío.
- **Anuncios** con variaciones de texto para pruebas A/B.
- **Fichas de menú** o catálogo.

## Cómo acceder

1. Abre (o crea) el diseño que servirá de plantilla.
2. Panel lateral → **Apps** → **Bulk Create** (Creación masiva).
3. Elige cómo ingresar los datos: **subir archivo** (CSV/XLSX), conectar una hoja o **escribir manualmente**.

## Funciones a fondo

### Fuente de datos
- **CSV** o **Excel (XLSX)**: la primera fila son los encabezados (nombres de las columnas).
- **Canva Sheets / Google Sheets**: según la integración disponible. Ver [Sheets](../02-diseno-y-contenido/sheets.md).
- **Manual**: una tabla dentro de Canva para pocos registros.

### Conectar datos (vincular campos)
- Selecciona un elemento del diseño (texto o imagen) → clic derecho → **Conectar datos**.
- Elige la columna correspondiente.
- En texto, puedes insertar el campo dentro de una frase: "¡Felicidades, {Nombre}!".

### Imágenes variables
- Puedes conectar **marcos o imágenes** a una columna de imágenes.
- Las imágenes se asignan subiéndolas o con URLs, según la opción disponible.

### Generar
- Revisa la vista previa de los registros.
- Clic en **Generar**: Canva crea un diseño nuevo con **una página por fila**.

### Exportar
- Descarga todo como **PDF** (una página por registro) o como **PNG/JPG** en un ZIP.
- Ver [Exportación](../07-editor/exportacion.md).

## Ejemplo de CSV: certificados

```csv
Nombre,Curso,Fecha,Horas
María González López,Diseño gráfico básico,15 de noviembre de 2026,20
José Hernández Ruiz,Diseño gráfico básico,15 de noviembre de 2026,20
Ana Martínez Soto,Marketing digital,22 de noviembre de 2026,16
Luis Ramírez Torres,Marketing digital,22 de noviembre de 2026,16
```

Campos en el diseño:
- Texto grande: `{Nombre}`
- Texto: "Por haber concluido satisfactoriamente el curso **{Curso}** con duración de {Horas} horas."
- Texto: "Guadalajara, Jalisco, a {Fecha}"

## Ejemplo de CSV: posts de producto

```csv
Producto,Precio,Descuento,Imagen
Tenis Runner Pro,$1299,20%,runner-pro.png
Sudadera Classic,$799,15%,sudadera-classic.png
Gorra Urban,$349,10%,gorra-urban.png
```

## Paso a paso: gafetes para un evento

1. Crea un diseño de gafete (por ejemplo, 9 × 13 cm).
2. Diseña con logo del evento, espacio para nombre, empresa y cargo.
3. Prepara tu archivo CSV con columnas: `Nombre`, `Empresa`, `Cargo`.
4. Apps → Bulk Create → **Subir datos** → selecciona el CSV.
5. Conecta cada texto a su columna (clic derecho → Conectar datos).
6. Revisa la vista previa; revisa nombres largos.
7. **Generar**.
8. Revisa todas las páginas.
9. Descarga como **PDF para impresión** con marcas de corte. Ver [Preparar archivos para imprimir](../05-impresion/preparar-archivos-para-imprimir.md).

## Consejos y buenas prácticas

- **Limpia los datos antes**: sin espacios extra, mayúsculas consistentes, sin filas vacías.
- **Guarda el CSV en UTF‑8** para que acentos y la ñ se vean bien.
- **Prueba con el nombre más largo** de tu lista para que no se desborde el texto; activa el ajuste automático de tamaño si está disponible o deja espacio extra.
- **Nombres de columna simples**: sin acentos ni símbolos raros (`Nombre`, `Precio`).
- **Revisa todo antes de imprimir**: un error en el CSV se multiplica en cientos de piezas.
- Combina con [plantillas de marca](plantillas-de-marca.md) para que el equipo pueda generar material consistente.

## Plan requerido

| Plan | Acceso |
|---|---|
| Gratis | No incluido. |
| Pro / Teams / Enterprise | Incluido. |
| Educación / ONG | Incluido según el plan. |

## Limitaciones

- Hay un límite de filas por generación; para listas muy grandes, divídelas en lotes.
- Las imágenes variables pueden requerir subirlas una por una o usar un formato específico.
- Si cambias la plantilla después de generar, no se actualizan los diseños ya creados: hay que generar de nuevo.
- Los textos muy largos pueden desbordar el diseño sin aviso.

## Relacionado

- [Plantillas de marca](plantillas-de-marca.md)
- [Sheets](../02-diseno-y-contenido/sheets.md)
- [Exportación](../07-editor/exportacion.md)
- [Plantillas de documentos](../08-plantillas/documentos.md)
- [Canva Print](../05-impresion/canva-print.md)
