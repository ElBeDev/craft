import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Counter, Skeleton, Tag, accentBg, type Accent } from "@/components/ui/misc";
import { cn } from "@/lib/cn";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Mis diseños" };

// Tamaños de docs/08-plantillas. La creación real llega en la meta 3.
const FORMATS: { label: string; size: string; w: number; h: number; color: Accent }[] = [
  { label: "Post cuadrado", size: "1080 × 1080", w: 1080, h: 1080, color: "pink" },
  { label: "Post vertical", size: "1080 × 1350", w: 1080, h: 1350, color: "green" },
  { label: "Historia / Reel", size: "1080 × 1920", w: 1080, h: 1920, color: "blue" },
  { label: "Presentación", size: "1920 × 1080", w: 1920, h: 1080, color: "orange" },
  { label: "Miniatura YouTube", size: "1280 × 720", w: 1280, h: 720, color: "ink" },
  { label: "Carta", size: "8.5 × 11 in", w: 2550, h: 3300, color: "pink" },
];

/** Escala un formato para que quepa en la caja de vista previa (px). */
function fit(w: number, h: number, maxW = 112, maxH = 100) {
  const s = Math.min(maxW / w, maxH / h);
  return { width: Math.round(w * s), height: Math.round(h * s) };
}

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-2.5">
      <Card className="p-6 sm:p-8">
        <Suspense fallback={<Skeleton className="h-9 w-64" />}>
          <Greeting />
        </Suspense>
        <p className="mt-2 max-w-prose text-sm text-ink-soft">Elige un formato para empezar un diseño nuevo.</p>

        <div className="mt-6 flex gap-2.5 overflow-x-auto pb-1">
          {FORMATS.map((f) => (
            <div key={f.label} className="group flex w-40 shrink-0 flex-col gap-2" title="Disponible en la siguiente meta">
              <div className="flex h-36 items-center justify-center rounded-card bg-surface-muted p-4">
                <div className={cn("rounded-[6px] shadow-float", accentBg[f.color])} style={fit(f.w, f.h)} />
              </div>
              <div>
                <p className="text-sm font-medium">{f.label}</p>
                <p className="text-xs text-ink-faint">{f.size}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <section className="surface p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-medium tracking-[-0.01em]">Mis diseños</h2>
          <Counter value={0} />
          <Tag color="blue" className="ml-auto">Pronto</Tag>
        </div>
        <div className="mt-6 flex flex-col items-center justify-center rounded-card border border-dashed border-line px-6 py-16 text-center">
          <p className="text-[15px] font-medium">Aún no hay diseños</p>
          <p className="mt-1 max-w-sm text-sm text-ink-soft">
            Aquí vas a ver todo lo que crees. Crear y guardar diseños llega con la meta 3 del plan.
          </p>
        </div>
      </section>
    </div>
  );
}

async function Greeting() {
  const user = await getCurrentUser();
  return (
    <h1 className="text-[28px] font-medium leading-tight tracking-[-0.02em] sm:text-[34px]">
      Hola, {user.name.split(" ")[0]}
    </h1>
  );
}
