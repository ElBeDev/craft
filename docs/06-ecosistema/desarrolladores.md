# Canva para desarrolladores

Canva ofrece una plataforma para desarrolladores (en **canva.dev**) con tres piezas principales: el **Apps SDK**, para crear apps que funcionan **dentro** del editor; la **Connect API**, una API REST para que **tu sistema** trabaje con Canva (diseños, recursos, exportaciones, plantillas); y el **servidor MCP**, que conecta asistentes y agentes de IA con Canva. Este documento explica cada una, cuándo usarla y cómo empezar.

> Los detalles técnicos (endpoints, scopes, límites) cambian. Usa siempre la documentación oficial en canva.dev como fuente de verdad.

---

## ¿Qué pieza necesito?

| Quiero… | Usa |
|---|---|
| Agregar un botón o panel dentro del editor de Canva | **Apps SDK** |
| Que mi app web o mi backend cree, lea o exporte diseños de los usuarios | **Connect API** |
| Generar cientos de diseños con datos desde mi sistema | **Connect API** (Autofill + plantillas de marca) |
| Que un asistente de IA (Claude, ChatGPT, etc.) use Canva | **Servidor MCP de Canva** |
| Que un agente de código me ayude a construir apps de Canva | **Servidor MCP para desarrolladores (Dev MCP)** |

---

## 1. Apps SDK

### Qué es
Un kit para crear **apps que corren dentro del editor de Canva**, en el panel lateral. Pueden insertar contenido en el diseño, leer y modificar elementos, abrir diálogos y conectarse con tu servicio.

### Tecnología
- **JavaScript / TypeScript**, normalmente con **React**.
- **App UI Kit**: componentes de interfaz con el estilo de Canva (botones, formularios, tarjetas), para que la app se vea nativa.
- **Canva CLI** para crear, correr y previsualizar la app.
- La app corre en un **iframe aislado (sandbox)** dentro del editor.

### Qué puede hacer una app
- **Insertar** imágenes, videos, audio, texto, formas y elementos agrupados.
- **Leer y editar** el contenido seleccionado o el diseño (según las APIs disponibles y los permisos).
- **Subir recursos** a la cuenta del usuario.
- **Autenticar** al usuario con tu servicio (OAuth) para traer su contenido.
- **Arrastrar y soltar** desde el panel al lienzo.
- **Exportar** el diseño para enviarlo a tu servicio.
- Responder a la **selección** del usuario (por ejemplo, editar la imagen seleccionada).
- **Internacionalización** para mostrarse en varios idiomas.

### Empezar (resumen)
```bash
# Requiere Node.js
npx @canva/cli@latest create        # crea un proyecto desde una plantilla
cd mi-app
npm start                           # levanta el servidor de desarrollo
```
1. Crea la app en el **Developer Portal** de Canva (canva.dev).
2. Configura la URL de desarrollo para que Canva cargue tu app local.
3. Abre el editor, entra a tu app desde **Apps** y prueba en tiempo real.

### Publicación
- **Apps públicas**: pasan una **revisión** de Canva (calidad, seguridad, diseño, privacidad) y aparecen en el [Apps Marketplace](apps-marketplace.md) para todos.
- **Apps privadas / de equipo**: solo para tu organización; ideales para herramientas internas.

### Buenas prácticas
- Sigue las **guías de diseño** de Canva y usa el App UI Kit.
- Pide solo los **permisos** que necesitas.
- Maneja los **estados de carga y error** con claridad.
- Prueba en **varios tamaños de panel** y en los distintos tipos de diseño (presentación, video, documento).

---

## 2. Connect API

### Qué es
Una **API REST** que permite a tus aplicaciones trabajar con Canva **en nombre de un usuario** que autoriza el acceso.

### Autenticación
- **OAuth 2.0** con el flujo de *authorization code* y **PKCE**.
- Pides **scopes** (permisos) específicos, por ejemplo lectura de diseños, escritura de recursos o lectura de carpetas.
- Recibes un **access token** (de corta duración) y un **refresh token**.

### Recursos principales

| Recurso | Qué permite (ejemplos) |
|---|---|
| **Usuarios** | Obtener el perfil y la identidad del usuario conectado |
| **Diseños** | Listar, buscar, obtener metadatos y crear diseños nuevos (por tipo o tamaño) |
| **Recursos (assets)** | Subir imágenes o videos a la cuenta del usuario, consultar y borrar |
| **Carpetas** | Crear carpetas, listar su contenido y mover elementos |
| **Exportaciones** | Exportar un diseño a PNG, JPG, PDF, MP4, etc., como trabajo asíncrono |
| **Importación de diseños** | Convertir archivos externos (por ejemplo PDF o PPTX) en diseños de Canva |
| **Comentarios** | Leer y crear comentarios en diseños |
| **Plantillas de marca y Autofill** | Rellenar plantillas de marca con datos (texto, imágenes) para generar diseños; normalmente para Enterprise |
| **Webhooks / notificaciones** | Recibir eventos (por ejemplo, comentarios o diseños compartidos), según la disponibilidad |

### Trabajos asíncronos
Exportar, importar y autofill son **asíncronos**:
1. Haces un `POST` para crear el trabajo (job).
2. Recibes un `job.id`.
3. Consultas el estado con `GET` hasta que esté `success` o `failed`.
4. En el caso de las exportaciones, recibes **URLs de descarga temporales**.

### Ejemplo conceptual: exportar un diseño a PDF
```http
POST /rest/v1/exports
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "design_id": "DAF...",
  "format": { "type": "pdf" }
}
```
Después consultas `GET /rest/v1/exports/{exportId}` hasta obtener las URLs.
*(La forma exacta del cuerpo y los nombres de los campos pueden variar; revisa la referencia oficial.)*

### Casos de uso
- **Plataformas de impresión o e-commerce**: el cliente diseña en Canva y tu sistema recibe el PDF para producir.
- **CRMs y herramientas de marketing**: generar banners personalizados por cliente con Autofill.
- **Gestores de contenido**: traer diseños de Canva a un CMS o un DAM.
- **Reportes automáticos**: rellenar una plantilla de reporte con datos cada mes.

### Buenas prácticas
- Guarda los tokens de forma **segura** (en el servidor, nunca en el navegador).
- Respeta los **límites de tasa (rate limits)** y usa reintentos con *backoff*.
- Pide **solo los scopes** necesarios.
- Las **URLs de descarga** expiran: descarga el archivo y guárdalo en tu almacenamiento.

---

## 3. Servidor MCP de Canva

### Qué es
**MCP (Model Context Protocol)** es un estándar abierto para conectar asistentes de IA con herramientas externas. Canva ofrece un **servidor MCP** que permite a asistentes como Claude, ChatGPT u otros clientes compatibles **actuar sobre tu cuenta de Canva** después de que la autorizas.

### Qué puede hacer un asistente con él (ejemplos)
- **Buscar** tus diseños.
- **Crear** un diseño nuevo a partir de una descripción.
- **Rellenar plantillas** con contenido.
- **Resumir** o leer el contenido de un diseño.
- **Exportar** un diseño (por ejemplo, a PDF o PNG).
- **Subir** archivos como recursos.
- **Organizar** en carpetas y leer o agregar comentarios.

*(El conjunto de herramientas exacto depende de la versión del servidor.)*

### Cómo se usa
1. En tu asistente de IA, agrega el **conector de Canva** (o configura el servidor MCP remoto de Canva en tu cliente MCP).
2. **Autoriza** con tu cuenta de Canva (OAuth).
3. Pide cosas en lenguaje natural: *"Crea una presentación de 5 diapositivas sobre nuestros resultados del trimestre con mi Brand Kit"*.

### Dev MCP (para desarrolladores)
- Un servidor MCP pensado para **agentes de código** (en el IDE o la terminal).
- Da al agente acceso a la **documentación de Canva**, ejemplos y utilidades para **construir apps con el Apps SDK** o integraciones con la Connect API.

### Consideraciones
- El asistente actúa **con tus permisos**: revisa lo que hace antes de compartir o publicar.
- En organizaciones, el administrador puede **controlar** qué integraciones de IA están permitidas.

---

## Otras herramientas para desarrolladores

- **Developer Portal** (canva.dev): crear integraciones y apps, configurar credenciales y scopes.
- **Documentación y referencia de la API**.
- **Ejemplos de código** (*starter kits*) en repositorios públicos.
- **Comunidad de desarrolladores** y foros.
- **Canva Developers Fund / programas** para apps destacadas (según la disponibilidad).

---

## Paso a paso: elegir y empezar

1. **Define el caso**: ¿dentro del editor (Apps SDK), desde tu sistema (Connect API) o desde una IA (MCP)?
2. **Crea una cuenta de desarrollador** en canva.dev.
3. **Registra tu integración o app** y obtén las credenciales.
4. **Sigue el quickstart** correspondiente.
5. **Prueba** con una cuenta de Canva de pruebas.
6. **Revisa la seguridad**: tokens, scopes y manejo de datos.
7. **Publica** (app pública con revisión, o integración privada).

---

## Limitaciones

- Algunas funciones de la API (como **Autofill** o ciertos endpoints de marca) pueden requerir **Enterprise** o una aprobación especial.
- Hay **rate limits** por endpoint.
- Las apps no tienen acceso completo a todo el diseño; solo a lo que exponen las APIs del SDK.
- La revisión de apps públicas puede tardar e implicar cambios.

---

## Relacionado

- [Apps Marketplace](apps-marketplace.md)
- [Integraciones](integraciones.md)
- [Plantillas de marca](../04-marca-y-marketing/plantillas-de-marca.md)
- [Bulk Create](../04-marca-y-marketing/bulk-create.md)
- [Canva Code](../02-diseno-y-contenido/canva-code.md)
- [Canva Enterprise](../01-planes/enterprise.md)
- [Índice general](../README.md)
