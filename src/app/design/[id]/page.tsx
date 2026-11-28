import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/misc";
import { EMPTY_DESIGN, parseDesignData } from "@/editor/model";
import { getCurrentUser } from "@/lib/session";
import { getMyBrand } from "@/server/brand";
import { getMyDesign } from "@/server/designs";
import { EditorShell } from "./editor-shell";

export const metadata: Metadata = { title: "Editor" };

export default function DesignPage({ params }: PageProps<"/design/[id]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: PageProps<"/design/[id]">["params"] }) {
  const { id } = await params;
  const [design, user, brand] = await Promise.all([getMyDesign(id), getCurrentUser(), getMyBrand()]);
  // Si no existe o es de otro usuario: 404, sin revelar cuál de los dos.
  if (!design) notFound();
  return (
    <EditorShell
      // Si el diseño cambia en el servidor (p. ej. al redimensionarlo), el editor se reinicia.
      key={`${design.id}:${design.width}x${design.height}:${design.updatedAt}`}
      userId={user.id}
      brand={brand}
      design={{
        id: design.id,
        title: design.title,
        kind: design.kind,
        width: design.width,
        height: design.height,
        updatedAt: design.updatedAt,
        isTemplate: design.isTemplate,
        shareToken: design.shareToken,
        // Si el contenido guardado no es válido, el editor abre vacío en vez de fallar.
        data: parseDesignData(design.data) ?? EMPTY_DESIGN,
      }}
    />
  );
}

function EditorSkeleton() {
  return (
    <div className="flex h-dvh flex-col p-2.5">
      <Skeleton className="h-12 w-full rounded-card" />
      <div className="grid flex-1 place-items-center">
        <Skeleton className="size-80 rounded-card" />
      </div>
    </div>
  );
}
