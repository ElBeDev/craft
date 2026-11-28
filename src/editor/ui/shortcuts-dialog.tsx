"use client";

import { Dialog } from "@/components/ui/dialog";

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: "General",
    items: [
      ["Deshacer / Rehacer", "⌘Z / ⇧⌘Z"],
      ["Copiar / Pegar / Cortar", "⌘C / ⌘V / ⌘X"],
      ["Duplicar", "⌘D"],
      ["Eliminar", "⌫"],
      ["Seleccionar todo / Deseleccionar", "⌘A / Esc"],
      ["Editar texto seleccionado", "Enter o doble clic"],
      ["Agrupar / Desagrupar", "⌘G / ⇧⌘G"],
      ["Bloquear / Ocultar", "⇧⌘L / ⇧⌘H"],
      ["Subir / bajar un nivel", "⌘] / ⌘["],
      ["Al frente / al fondo", "⌥⌘] / ⌥⌘["],
      ["Entrar / salir de un grupo", "Enter o doble clic / ⇧Enter"],
      ["Ver atajos", "?"],
    ],
  },
  {
    title: "Herramientas",
    items: [
      ["Mover", "V"],
      ["Mano (también Espacio mantenido)", "H"],
      ["Texto (clic = ancho auto, arrastrar = ancho fijo)", "T"],
      ["Rectángulo / Elipse / Línea", "R / O / L"],
    ],
  },
  {
    title: "Lienzo",
    items: [
      ["Desplazar", "Rueda o Espacio + arrastrar"],
      ["Zoom hacia el cursor", "⌘ + rueda o pellizcar"],
      ["Acercar / Alejar", "⌘+ / ⌘−"],
      ["Ajustar a la pantalla / 100 %", "⇧1 / ⇧0"],
      ["Empujar 1 px / 10 px", "Flechas / ⇧ + flechas"],
    ],
  },
  {
    title: "Transformar",
    items: [
      ["Mantener proporción · girar de 15° en 15°", "⇧ mientras arrastras"],
      ["Escalar desde el centro", "⌥ mientras arrastras"],
      ["Desactivar guías magnéticas", "⌘ mientras arrastras"],
      ["Texto: asas laterales = ancho, esquinas = tamaño de fuente", ""],
    ],
  },
];

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Atajos de teclado" description="En Windows, ⌘ es Ctrl y ⌥ es Alt." className="w-[min(640px,calc(100vw-24px))]">
      <div className="mt-4 grid max-h-[60vh] gap-5 overflow-y-auto pr-1 sm:grid-cols-2">
        {GROUPS.map((g) => (
          <section key={g.title}>
            <h3 className="mb-1.5 text-2xs font-semibold uppercase tracking-wider text-ink-faint">{g.title}</h3>
            <dl className="flex flex-col">
              {g.items.map(([label, keys]) => (
                <div key={label} className="flex items-baseline justify-between gap-3 border-b border-line py-1.5 text-sm last:border-0">
                  <dt className="text-ink-soft">{label}</dt>
                  {keys && <dd className="shrink-0 font-mono text-xs">{keys}</dd>}
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
