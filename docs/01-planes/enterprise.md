# Canva Enterprise

Canva Enterprise es el plan para organizaciones grandes. Incluye todo lo de [Canva Teams](teams.md) y agrega seguridad de nivel corporativo (SSO, aprovisionamiento de usuarios, auditoría), gobierno de marca para varias marcas o regiones, administración avanzada, controles sobre la IA, integraciones empresariales y soporte dedicado. Se contrata con el equipo de ventas de Canva mediante un acuerdo a la medida.

---

## Para quién es

- Empresas con **cientos o miles de empleados** que crean contenido.
- Corporativos con **varias marcas, países o unidades de negocio**.
- Organizaciones con **requisitos de TI, seguridad o cumplimiento** (bancos, salud, gobierno, educación superior).
- Equipos de marketing que necesitan escalar la producción sin perder control de marca.

---

## Cómo se contrata

1. Contacta a **ventas de Canva** desde la página de Enterprise.
2. Canva evalúa el número de usuarios, las necesidades de seguridad y las integraciones.
3. Se firma un **contrato** con condiciones, facturación y soporte acordados.
4. Hay un proceso de **implementación** (onboarding) con ayuda de Canva: SSO, migración de equipos existentes y configuración de marca.

---

## Funciones a fondo

### 1. Todo lo de Teams
Contenido premium, IA, Brand Kits, plantillas de marca, aprobaciones, Content Planner y colaboración. Ver [teams.md](teams.md).

### 2. Seguridad e identidad
- **SSO (inicio de sesión único)** con SAML a través de proveedores como Okta, Microsoft Entra ID (Azure AD), Google Workspace, OneLogin y similares.
- **Aprovisionamiento automático de usuarios (SCIM)**: altas y bajas sincronizadas con el directorio de la empresa.
- **Verificación de dominio**: reclamar todas las cuentas creadas con el correo de la empresa.
- **Controles de compartir**: limitar si se puede compartir fuera de la organización o publicar enlaces públicos.
- **Registros de auditoría** para saber quién hizo qué.
- Cumplimiento con estándares de seguridad reconocidos (Canva publica sus certificaciones en su Trust Center).

### 3. Gobierno de marca
- **Brand Kits ilimitados** organizados por marca, región o campaña.
- **Controles de marca estrictos**: colores, fuentes y logos aprobados; restricciones por grupo.
- **Plantillas de marca bloqueadas** y distribuidas por grupo.
- **Gestión de recursos (asset management)**: bibliotecas centrales de fotos, logos y videos aprobados, con etiquetas y búsqueda.

### 4. Organización a escala
- **Varios equipos o grupos** dentro de una sola organización (por país, departamento o marca).
- **Administración centralizada**: un panel para ver todos los equipos, asientos y uso.
- **Roles granulares** para administradores, diseñadores de marca, revisores y miembros.

### 5. Flujos de trabajo
- **Aprobaciones de varios pasos** para piezas sensibles (legal, marca, dirección).
- **Solicitudes de diseño**: miembros no diseñadores piden una pieza al equipo creativo.
- Integración con herramientas de gestión de proyectos. Ver [integraciones.md](../06-ecosistema/integraciones.md).

### 6. Controles de IA
- Opción de **activar o desactivar** herramientas de IA por organización o grupo.
- Compromisos sobre el uso de los datos de la empresa (por ejemplo, que el contenido no se use para entrenar modelos sin permiso). Revisa el contrato y la política vigente.
- La IA puede usar el Brand Kit para generar contenido dentro de la marca.

### 7. Integraciones empresariales
- Conectores con **Microsoft 365, Google Workspace, Slack, Salesforce, HubSpot, Box, Dropbox** y sistemas de gestión de activos digitales (DAM).
- Acceso a la **Connect API** para automatizar flujos. Ver [desarrolladores.md](../06-ecosistema/desarrolladores.md).

### 8. Soporte
- **Gerente de cuenta** dedicado.
- Soporte prioritario y acuerdos de nivel de servicio (SLA) según el contrato.
- Capacitación para administradores y usuarios.

### 9. Almacenamiento
- Según el contrato, normalmente amplio o a la medida.

---

## Paso a paso: implementación típica

1. **Descubrimiento**: inventario de equipos que ya usan Canva por su cuenta (es común que haya decenas de cuentas Pro sueltas).
2. **Verificación de dominio** y consolidación de cuentas existentes.
3. **Configurar SSO y SCIM** con TI.
4. **Definir la estructura**: organización → grupos o equipos → carpetas.
5. **Cargar las marcas**: Brand Kits, bibliotecas de recursos y plantillas oficiales.
6. **Configurar políticas**: compartir externo, IA, aprobaciones.
7. **Piloto** con un departamento.
8. **Lanzamiento** al resto de la organización con capacitación.
9. **Medir** el uso y la adopción con los reportes del panel de administración.

---

## Consejos y buenas prácticas

- **Nombra un "dueño de marca" por marca**, responsable de su Brand Kit y sus plantillas.
- **Empieza con pocas plantillas, muy buenas**, en vez de cientos que nadie usa.
- **Revisa los registros de auditoría** periódicamente, sobre todo los enlaces públicos.
- **Desactiva la IA generativa** en grupos donde el riesgo legal sea alto, si tu política lo requiere.
- **Documenta el flujo de aprobación** para que todos sepan quién revisa qué.

---

## Limitaciones

- Requiere contrato y un proceso de venta; no es inmediato como Pro o Teams.
- La configuración inicial (SSO, estructura, marca) requiere tiempo de TI y marketing.
- Algunas funciones dependen del contrato específico.

---

## Relacionado

- [Comparativa de planes](comparativa.md)
- [Canva Teams](teams.md)
- [Plantillas de marca](../04-marca-y-marketing/plantillas-de-marca.md)
- [Integraciones](../06-ecosistema/integraciones.md)
- [Para desarrolladores](../06-ecosistema/desarrolladores.md)
- [Índice general](../README.md)
