# Canva Sheets

Canva Sheets es la hoja de cálculo de Canva, lanzada con la Visual Suite 2.0. Funciona como una hoja tradicional (celdas, filas, columnas y fórmulas), pero con diseño visual, conexión a datos externos e IA integrada. Su gran ventaja es que los datos alimentan gráficos y diseños de Canva, y los actualizan cuando cambian.

---

## Para qué sirve

- **Seguimiento de proyectos** y tareas.
- **Calendarios de contenido** para redes sociales.
- **Presupuestos** y control de gastos sencillos.
- **Inventarios** pequeños.
- **Reportes de métricas** con gráficos que se actualizan solos.
- **Fuente de datos para [Bulk Create](../04-marca-y-marketing/bulk-create.md)**: cada fila se convierte en un diseño.
- **Bases de datos ligeras**: listas de clientes, contactos o productos.

---

## Cómo acceder

1. **Crear un diseño → Hoja de cálculo (Sheet)**.
2. O importa un archivo **CSV o XLSX**.
3. O conecta una fuente de datos externa (según las integraciones disponibles).
4. O pídele a Canva AI que genere una hoja con estructura (*"Haz un tracker de contenido para Instagram de diciembre"*).

---

## Funciones a fondo

### Lo básico de una hoja
- Celdas, filas, columnas, pestañas o páginas.
- Formato de números, moneda, porcentaje y fecha.
- Ordenar y filtrar.
- Inmovilizar filas de encabezado.
- Combinar celdas, ajustar texto y cambiar alineación.

### Fórmulas
- Funciones comunes como `SUM`, `AVERAGE`, `COUNT`, `IF`, `MIN`, `MAX` y búsquedas.
- La sintaxis es parecida a la de Excel y Google Sheets.
- La IA puede **escribir la fórmula** si le describes lo que necesitas (*"suma las ventas de la columna C solo si la columna B dice 'pagado'"*).

### Diseño visual
- Estilos de tabla, colores de encabezado y filas alternadas.
- Formato condicional por colores.
- Íconos, imágenes y stickers dentro de la hoja.
- Aplica tu [Brand Kit](../04-marca-y-marketing/brand-kit.md) para que coincida con tu marca.

### Gráficos conectados
- Crea gráficos desde la hoja y úsalos en [Presentaciones](presentaciones.md), [Docs](docs.md) o cualquier diseño.
- Cuando cambias un dato, el gráfico se actualiza en todos los diseños que lo usan.
- Ver [Elementos y gráficos](../07-editor/elementos-y-graficos.md).

### Magic Formulas y Magic Insights
- **Magic Formulas**: genera fórmulas a partir de una instrucción en lenguaje natural.
- **Magic Insights**: analiza los datos y resume tendencias, valores altos y bajos, y anomalías.
- **Magic Charts**: sugiere el gráfico adecuado para los datos seleccionados.
- Los nombres exactos pueden variar; búscalos en el menú de IA dentro de la hoja.

### Columnas con IA
- Columnas que se llenan con IA a partir de otras columnas, por ejemplo: generar un copy para cada producto, clasificar comentarios como positivos o negativos, o traducir una columna.

### Conexión con datos externos
- Importar desde otras herramientas mediante integraciones y conectores (por ejemplo, herramientas de analítica o de anuncios, según disponibilidad).
- Ver [Integraciones](../06-ecosistema/integraciones.md).

### Bulk Create desde Sheets
1. Haz una tabla con columnas como *Nombre*, *Cargo* y *Foto*.
2. Conéctala a un diseño base.
3. Canva genera un diseño por fila (gafetes, certificados, posts de producto).
4. Ver [Bulk Create](../04-marca-y-marketing/bulk-create.md).

---

## Paso a paso: calendario de contenido

1. Crea una hoja con las columnas: **Fecha**, **Red**, **Formato**, **Tema**, **Copy**, **Estado** y **Enlace al diseño**.
2. Pon validación o colores a la columna *Estado* (Idea, En diseño, Aprobado, Publicado).
3. Usa una columna con IA para generar un primer copy a partir del *Tema*.
4. Ordena por fecha y filtra por red social.
5. Enlaza cada fila con su diseño en Canva.
6. Programa las publicaciones con el [Content Planner](../04-marca-y-marketing/content-planner.md).

## Paso a paso: reporte mensual con gráficos que se actualizan

1. Crea la hoja con las métricas mensuales (seguidores, alcance, ventas).
2. Selecciona los datos y crea un gráfico de líneas.
3. Inserta el gráfico en una presentación de reporte.
4. El siguiente mes, solo actualiza la hoja; la presentación se actualiza sola.
5. Pídele a Magic Insights un resumen de lo más destacado para la primera diapositiva.

---

## Exportar y compartir

- **CSV / XLSX** para llevar los datos a otro programa (revisa formatos y fórmulas).
- **PDF o PNG** de la hoja con su diseño.
- **Enlace** con permisos de ver, comentar o editar.
- Usar la hoja como fuente de gráficos y de Bulk Create dentro de Canva.

---

## Consejos y buenas prácticas

- **Una fila por registro y una columna por dato.** No mezcles información en una misma celda.
- **Encabezados claros y sin repetir**: así funcionan bien Bulk Create y la IA.
- **Revisa las fórmulas que genera la IA** con un par de casos que conozcas.
- **No uses Sheets para datos sensibles** de clientes si tu empresa tiene reglas de privacidad estrictas.
- **Separa los datos del diseño**: una pestaña con datos crudos y otra con la vista bonita.

---

## Plan requerido

| Función | Gratis | Pro / Teams |
|---|---|---|
| Crear hojas, fórmulas y gráficos | ✅ | ✅ |
| Funciones de IA (Magic Formulas, Insights) | Uso limitado | Mayor uso |
| Bulk Create | ❌ | ✅ |
| Conectores de datos | Según la integración | Según la integración |

---

## Limitaciones

- No reemplaza a Excel para modelos financieros complejos, tablas dinámicas avanzadas, macros o millones de filas.
- Algunas funciones de Excel no tienen equivalente o se comportan distinto.
- Al importar XLSX complejos, el formato y ciertas fórmulas pueden cambiar.

---

## Relacionado

- [Bulk Create](../04-marca-y-marketing/bulk-create.md)
- [Presentaciones](presentaciones.md)
- [Docs](docs.md)
- [Canva AI](../03-inteligencia-artificial/canva-ai.md)
- [Integraciones](../06-ecosistema/integraciones.md)
- [Índice general](../README.md)
