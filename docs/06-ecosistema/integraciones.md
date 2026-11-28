# Integraciones de Canva

Las integraciones conectan Canva con otros servicios para mover contenido de un lado a otro sin descargar y volver a subir archivos: almacenamiento en la nube, redes sociales, suites de oficina, herramientas de marketing y CRM, comunicación, videollamadas y asistentes de IA. Algunas funcionan **dentro de Canva** (como apps del panel lateral), otras llevan **Canva dentro de otra herramienta** y otras **publican** tus diseños en otros servicios.

---

## Para qué sirven

- **Importar** archivos y contenido desde donde ya los tienes.
- **Publicar** directamente en redes y en otras plataformas.
- **Trabajar con Canva desde otras herramientas** (Slack, Teams, Office, asistentes de IA).
- **Automatizar** flujos (por ejemplo, generar un diseño cuando cambia un registro en tu CRM).

---

## Tipos de integración

| Tipo | Dirección | Ejemplo |
|---|---|---|
| Importar | Servicio → Canva | Traer fotos de Google Drive |
| Publicar / exportar | Canva → servicio | Publicar un post en Instagram |
| Canva incrustado | Canva dentro de otra app | Diseñar desde Microsoft Teams o Slack |
| Asistentes de IA | Chat → Canva | Pedirle a un asistente que cree o busque un diseño |
| Automatización / API | Sistemas ↔ Canva | Generar diseños desde un CRM. Ver [desarrolladores.md](desarrolladores.md) |

---

## Integraciones a fondo por categoría

### 1. Almacenamiento en la nube
- **Google Drive**, **Dropbox**, **Microsoft OneDrive**, **Box**.
- **Qué puedes hacer**: insertar imágenes, videos y archivos en tu diseño desde el panel **Apps**; en algunos casos, guardar exportaciones directo en esa nube.
- **Cómo**: Apps → elige el servicio → inicia sesión → navega y arrastra.

### 2. Fotos personales
- **Google Fotos**, **Instagram**, **Facebook**.
- Útil para usar tus propias fotos sin descargarlas antes.

### 3. Redes sociales (publicar)
Desde **Compartir → Redes sociales** o desde el [Content Planner](../04-marca-y-marketing/content-planner.md):
- **Instagram** (feed, historias y reels, según el tipo de cuenta).
- **Facebook** (páginas y grupos).
- **TikTok**.
- **LinkedIn** (perfil y páginas de empresa).
- **Pinterest**.
- **X (Twitter)**.
- **YouTube** (videos).
- **Tumblr**, **Slack** y otros destinos.

**Notas**:
- Para Instagram suele hacer falta una cuenta **profesional** (de empresa o creador) vinculada para programar.
- Programar publicaciones requiere un plan de pago.

### 4. Suites de oficina

**Microsoft 365**
- **Importar** archivos de PowerPoint (PPTX), Word (DOCX) y Excel para seguir editándolos en Canva.
- **Exportar** presentaciones a **PPTX**.
- **Canva en Microsoft Teams**: diseñar y colaborar sin salir de Teams.
- Integración con herramientas de Microsoft como Outlook u Office, según la disponibilidad.

**Google Workspace**
- **Google Drive** para archivos.
- **Google Slides**: se puede exportar o importar presentaciones, según la disponibilidad.
- **Google Classroom** para educación.
- **Gmail**: compartir enlaces de diseños.

### 5. Importar archivos
Canva puede abrir y convertir en diseños editables archivos como:
- **PDF** (texto y elementos editables, con mejores resultados si el PDF es sencillo).
- **PPTX** (PowerPoint).
- **DOCX** (Word).
- **XLSX / CSV** (para Sheets o Bulk Create).
- **AI** (Illustrator) y otros formatos de diseño, con compatibilidad parcial.
- Imágenes, videos y audio en formatos comunes.

### 6. Marketing, CRM y correo
- **HubSpot**: usar diseños de Canva en correos, páginas y publicaciones de HubSpot.
- **Salesforce** (incluye herramientas de marketing): llevar diseños a campañas.
- **Mailchimp** y otros servicios de email marketing: insertar diseños en correos.
- **Plataformas de anuncios** (Meta, Google y otras), según la región. Ver [anuncios-y-campanas.md](../04-marca-y-marketing/anuncios-y-campanas.md).

### 7. Comunicación y colaboración
- **Slack**: compartir diseños, recibir notificaciones de comentarios o aprobaciones y publicar en canales.
- **Microsoft Teams**: diseñar y colaborar dentro de Teams.
- **Zoom**: usar presentaciones de Canva y fondos virtuales.

### 8. Gestión de proyectos
- **Asana**, **Monday.com**, **Trello**, **Jira** y otras: vincular diseños a tareas, ver vistas previas y recibir actualizaciones (según la disponibilidad de cada app).

### 9. Sitios web y e-commerce
- **Canva Websites** publica en dominios propios.
- Integración con plataformas de tienda para usar diseños como imágenes de producto o banners (según la plataforma).
- **Incrustar** diseños de Canva en otras webs con un código embebido (embed).

### 10. Asistentes de IA
- Canva tiene integraciones con asistentes de IA (por ejemplo **ChatGPT** y **Claude**) que permiten, desde el chat, **crear diseños, buscar los tuyos, rellenar plantillas o exportar**, conectando tu cuenta de Canva.
- Por detrás se apoya en el **servidor MCP de Canva** y su API. Ver [desarrolladores.md](desarrolladores.md).

### 11. Automatización sin código
- Herramientas como **Zapier** o **Make** pueden conectar Canva con otros servicios mediante sus conectores, según la disponibilidad (por ejemplo, crear un diseño desde una plantilla de marca cuando llega un nuevo registro).

### 12. Gestión de activos digitales (DAM)
- En Enterprise, conexión con sistemas DAM para usar recursos aprobados por la marca y guardar los diseños terminados.

---

## Paso a paso: conectar y desconectar un servicio

**Conectar**
1. Abre un diseño → **Apps**, o ve a **Configuración → Apps conectadas / Integraciones**.
2. Elige el servicio.
3. Inicia sesión y **acepta los permisos**.

**Desconectar**
1. Ve a **Configuración** de tu cuenta.
2. Busca la sección de **apps conectadas** o **cuentas vinculadas**.
3. Haz clic en **Desconectar** junto al servicio.
4. Opcional: revoca el acceso también desde el servicio externo (por ejemplo, en los permisos de tu cuenta de Google).

---

## Consejos y buenas prácticas

- **Conecta solo lo que usas** y revisa periódicamente las cuentas vinculadas.
- **Cuentas de empresa**: en Teams o Enterprise, coordina con el administrador qué integraciones están permitidas.
- **Redes sociales**: si un post programado falla, normalmente es porque el token de la cuenta expiró; vuelve a conectarla.
- **Importar PDFs o PPTX**: revisa siempre las fuentes y el espaciado después de importar, porque pueden cambiar.

---

## Plan requerido

- **Todos los planes**: la mayoría de las importaciones, compartir en redes manualmente y las apps de almacenamiento.
- **Pro / Teams**: programación de publicaciones, algunas integraciones de marketing.
- **Enterprise**: SSO, DAM, integraciones corporativas y acceso avanzado a la API.

---

## Limitaciones

- La disponibilidad varía por **país** y **plataforma** (web, escritorio, móvil).
- Las integraciones dependen de las **APIs de terceros**, que pueden cambiar.
- La importación de archivos complejos (PSD, AI, PDF con muchas capas) es **imperfecta**.

---

## Relacionado

- [Apps Marketplace](apps-marketplace.md)
- [Para desarrolladores](desarrolladores.md)
- [Content Planner](../04-marca-y-marketing/content-planner.md)
- [Exportación](../07-editor/exportacion.md)
- [Colaboración](../07-editor/colaboracion.md)
- [Canva Enterprise](../01-planes/enterprise.md)
- [Índice general](../README.md)
