import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Logo, Skeleton, Tag } from "@/components/ui/misc";
import { EMPTY_DESIGN, parseDesignData } from "@/editor/model";
import { getSharedDesign } from "@/server/share";
import { SharedViewer } from "./shared-viewer";

// Pública y fuera del proxy: cualquiera con el enlace la ve, sin sesión.
export const metadata: Metadata = {
  title: "Diseño compartido",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function SharedPage({ params }: PageProps<"/v/[token]">) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas-soft">
      <Suspense fallback={<ViewerSkeleton />}>
        <Shared params={params} />
      </Suspense>
    </div>
  );
}

async function Shared({ params }: { params: PageProps<"/v/[token]">["params"] }) {
  const { token } = await params;
  const design = await getSharedDesign(token);
  if (!design) notFound();
  const data = parseDesignData(design.data) ?? EMPTY_DESIGN;
  const n = data.pages.length;
  return (
    <>
      <header className="sticky top-0 z-10 px-2.5 pt-2.5">
        <div className="surface flex h-12 items-center gap-3 px-4">
          <Logo className="text-[19px]" />
          <span aria-hidden className="h-5 w-px bg-line" />
          <h1 className="min-w-0 flex-1 truncate text-[15px] font-medium">{design.title}</h1>
          <span className="hidden text-xs text-ink-faint sm:inline">
            {n} {n === 1 ? "página" : "páginas"}
          </span>
          <Tag color="ink">Solo lectura</Tag>
        </div>
      </header>
      <main className="flex-1 px-4 py-8 sm:px-8">
        <SharedViewer token={token} data={data} width={design.width} height={design.height} />
      </main>
      <footer className="pb-6 text-center text-xs text-ink-faint">Hecho con Craft</footer>
    </>
  );
}

function ViewerSkeleton() {
  return (
    <div className="flex flex-col gap-8 p-2.5">
      <Skeleton className="h-12 w-full rounded-card" />
      <Skeleton className="mx-auto aspect-square w-full max-w-xl rounded-card" />
    </div>
  );
}
