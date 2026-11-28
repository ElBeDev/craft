import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Skeleton } from "@/components/ui/misc";
import { STARTER_TEMPLATES } from "@/lib/starter-templates";
import { listMyTemplates } from "@/server/designs";
import { listLibraryTemplates } from "@/server/library";
import { DesignGrid } from "../dashboard/design-grid";
import { LibraryGallery } from "./library-gallery";
import { StarterGallery } from "./starter-gallery";

export const metadata: Metadata = { title: "Plantillas" };

export default function TemplatesPage() {
  return (
    <div className="mx-auto flex max-w-350 flex-col gap-2.5">
      <Suspense fallback={<Skeleton className="h-60 rounded-card" />}>
        <MyTemplates />
      </Suspense>

      <Card className="p-6 sm:p-8">
        <h2 className="text-xl font-medium tracking-[-0.01em]">Biblioteca</h2>
        <p className="mt-1 text-sm text-ink-soft">Plantillas de la comunidad con licencia libre. Elige una y se crea un diseño nuevo para editar; el crédito de cada autor aparece debajo.</p>
        <Suspense fallback={<Skeleton className="mt-5 h-64 rounded-card" />}>
          <Library />
        </Suspense>
      </Card>

      <Card className="p-6 sm:p-8">
        <h2 className="text-xl font-medium tracking-[-0.01em]">Para empezar</h2>
        <p className="mt-1 text-sm text-ink-soft">Plantillas de Craft. Elige una y se crea un diseño nuevo que puedes cambiar a tu gusto.</p>
        <StarterGallery templates={STARTER_TEMPLATES} />
      </Card>
    </div>
  );
}

async function MyTemplates() {
  const templates = await listMyTemplates();
  return <DesignGrid designs={templates} mode="templates" />;
}

async function Library() {
  const templates = await listLibraryTemplates();
  return <LibraryGallery templates={templates} />;
}
