# Meta 2 — Sistema visual y estructura de la app

**Objetivo:** Craft se ve y se siente como una herramienta de trabajo con la personalidad de [vs-goods.store](https://vs-goods.store/). Es una **aplicación**: no tiene hero de marketing, ni scroll largo, ni banners promocionales. Tiene una barra superior, paneles, cuadrículas y un lienzo.

**Depende de:** meta 0.

## Qué tomamos de la referencia (medido el 2026-11-27)

Medido con los estilos calculados de la página en el navegador:

| Rasgo | En vs-goods.store | En Craft |
|---|---|---|
| Fondo | Beige cálido `#DAD1C3` y `#E8E2D9` | Fondo de la app y del área del lienzo |
| Superficies | Blanco `#FFFFFF` y hueso `#F7F5F2` / `#F5F3EF` | Tarjetas, paneles y barra superior |
| Texto | Casi negro `#222423` | Texto principal y botones primarios (fondo oscuro) |
| Acentos | Rosa `#F7A4D4`, azul `#5C8AFD`, verde `#79FBA1`, naranja `#FF6A4D` | Etiquetas, estados y miniaturas de tipos de diseño. Nunca para texto largo |
| Radios | 12px en tarjetas, 6px en botones pequeños, 999px en píldoras | Igual |
| Tipografía | Grotesca geométrica (Roobert, de pago), peso 500, botones de 13px | Alternativa libre parecida (Geist por defecto; se evalúa en 2.1) |
| Barra superior | Flotante, con margen alrededor, blanca y redondeada. Izquierda: "Menu [+]" oscuro; centro: logo; derecha: "Account" con borde y contador "(0)" en círculo | Igual de estructura, con nuestro contenido |
| Botones | Botón partido: texto a la izquierda y un segmento con el ícono ⏎ a la derecha | Acciones principales ("Crear diseño ⏎", "Entrar ⏎") |
| Tarjetas de producto | Imagen arriba y panel blanco abajo con título, subtítulo gris y etiqueta de color (NEW, STAFF PICK) | Tarjetas de diseño en "Mis diseños" |
| Detalles | Corchetes y paréntesis como adorno: `[+]`, `(0)` | Contadores y atajos: "Mis diseños (12)", "Nuevo [+]" |

**No se copia:** el logo, los textos, las imágenes ni los mockups de VS/Goods. Solo tomamos el lenguaje visual.

## Estructura de la app (shell)

```
┌───────────────────────────────────────────────────────────────┐
│ [Menú [+]] [Mis diseños]        Craft©        [(3)] [Cuenta ●]│  ← barra flotante blanca, r=12
├───────────────────────────────────────────────────────────────┤
│ fondo beige                                                   │
│   ┌ Crear diseño ─────────────────────────────────────────┐   │
│   │ [Post 1:1][Historia 9:16][Presentación 16:9][Carta]…  │   │  ← tiras de colores (acentos)
│   └───────────────────────────────────────────────────────┘   │
│   Mis diseños (12)                         [Buscar…] [Orden]  │
│   ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐             │
│   │miniatura│ │miniatura│ │miniatura│ │miniatura│             │  ← tarjetas tipo producto
│   ├─────────┤ ├─────────┤ ├─────────┤ ├─────────┤             │
│   │Título   │ │Título   │ │Título   │ │Título   │             │
│   │1080×1080│ │ …   NEW │ │         │ │         │             │
│   └─────────┘ └─────────┘ └─────────┘ └─────────┘             │
└───────────────────────────────────────────────────────────────┘
```

**Editor (meta 4):** la misma barra flotante (con título editable, deshacer y exportar), un riel de herramientas a la izquierda, un panel de contenido plegable, el lienzo centrado sobre el beige y un panel de propiedades a la derecha. Todos los paneles son tarjetas blancas de r=12 que flotan con margen.

**Menú [+]:** abre un panel lateral con la navegación: Mis diseños, Plantillas, Marca y Subidas. Las secciones que aún no existen se ven deshabilitadas con la etiqueta "Pronto".

## Tareas
- [~] 2.1 Elegir la tipografía. **Provisional: Geist** (ya venía con Next; grotesca limpia y cercana). Falta compararla con alternativas. Probar Geist contra 1–2 alternativas libres con `next/font` y anotar la decisión en PLAN.md
- [x] 2.2 Tokens en `src/app/globals.css` (tema de Tailwind): colores, radios, sombras suaves, espaciado y tamaños de texto. Modo claro primero; el oscuro queda para después
- [~] 2.3 Componentes base. **Hechos:** `Button` (primario, outline, ghost, danger, partido con ⏎), `Field`, `Card`, `Tag`, `Counter`, `Skeleton`, `Logo`; los menús usan la Popover API nativa. `Dialog` (sobre `<dialog>` nativo) y `Toast` hechos en la meta 3. **Falta:** nada de lo básico en `src/components/ui/`: `Button` (primario oscuro, secundario con borde, partido con ⏎), `Input`, `Label`, `Card`, `Tag` (rosa, azul, verde, naranja), `Counter` `(n)`, `Dialog`, `Menu`/`Dropdown`, `Toast`, `Skeleton`
- [x] 2.4 `AppShell`: barra flotante y área de contenido. `MenuPanel` con la navegación
- [ ] 2.5 Página interna `/dev/ui` (solo en desarrollo) que muestre todos los componentes para revisarlos
- [~] 2.6 Accesibilidad básica: foco visible, contraste AA en texto y navegación con teclado en menús y diálogos
- [~] 2.7 Responsive: la barra y la cuadrícula funcionan en móvil. El editor puede pedir pantalla grande

## Resultado parcial (2026-11-27)
- Tokens en `src/app/globals.css` (`@theme` de Tailwind 4): canvas `#dad1c3`, surface, ink `#222423`, acentos pink/blue/green/orange; radios card 12px, control 6px y panel 18px
- `AppShell` (`src/components/app-shell.tsx`): barra flotante con "Menú [+]", logo centrado y "Cuenta" con inicial; panel de navegación con secciones "Pronto"
- `/sign-in` con panel oscuro de tarjetas flotantes y la tarjeta del formulario
- Revisado en Chrome a 1457px. Falta revisar en móvil (2.7) y hacer `/dev/ui` (2.5)

## Listo cuando
`/dev/ui` muestra todos los componentes con el estilo acordado, y el shell se usa en las pantallas de las metas 1 y 3.
