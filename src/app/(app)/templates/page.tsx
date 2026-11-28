import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Skeleton } from "@/components/ui/misc";
import { STARTER_TEMPLATES } from "@/lib/starter-templates";
import { listMyTemplates } from "@/server/designs";
import { DesignGrid } from "../dashboard/design-grid";
import { StarterGallery } from "./starter-gallery";

export const metadata: Metadata = { title: "Plantillas" };

export default function TemplatesPage() {
  return (
    <div className="mx-auto flex max-w-350 flex-col gap-2.5">
      <Suspense fallback={<Skeleton className="h-60 rounded-card" />}>
        <MyTemplates />
      </Suspense>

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
