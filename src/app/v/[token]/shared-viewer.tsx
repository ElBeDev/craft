"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/misc";

// Konva solo funciona en el navegador.
export const SharedViewer = dynamic(() => import("./shared-pages"), {
  ssr: false,
  loading: () => <Skeleton className="mx-auto aspect-square w-full max-w-xl rounded-card" />,
});
