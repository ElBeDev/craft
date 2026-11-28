import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Skeleton } from "@/components/ui/misc";
import { getCurrentUser } from "@/lib/session";
import { listMyDesigns } from "@/server/designs";
import { CreateStrip } from "./create-strip";
import { DesignGrid } from "./design-grid";

export const metadata: Metadata = { title: "Mis diseños" };

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-2.5">
      <Card className="p-6 sm:p-8">
        <Suspense fallback={<Skeleton className="h-9 w-64" />}>
          <Greeting />
        </Suspense>
        <p className="mt-2 max-w-prose text-sm text-ink-soft">Elige un formato para empezar un diseño nuevo.</p>
        <CreateStrip />
      </Card>

      <Suspense fallback={<GridSkeleton />}>
        <Designs />
      </Suspense>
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

async function Designs() {
  const designs = await listMyDesigns();
  return <DesignGrid designs={designs} />;
}

function GridSkeleton() {
  return (
    <section className="surface p-6 sm:p-8">
      <Skeleton className="h-8 w-48" />
      <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2.5">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[236px] rounded-card" />
        ))}
      </div>
    </section>
  );
}
