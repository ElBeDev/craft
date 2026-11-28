"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";

type Toast = { id: number; text: string; kind: "ok" | "error" };

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Muestra un aviso breve abajo a la derecha. */
export function toast(text: string, kind: Toast["kind"] = "ok") {
  const id = nextId++;
  toasts = [...toasts, { id, text, kind }];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 3500);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const empty: Toast[] = [];

export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => toasts, () => empty);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {list.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className={cn(
            "pointer-events-auto flex items-center gap-3 rounded-card px-4 py-3 text-sm font-medium shadow-pop",
            t.kind === "error" ? "bg-orange text-white" : "bg-ink text-on-ink",
          )}
        >
          <span aria-hidden className={cn("size-2 rounded-full", t.kind === "error" ? "bg-white" : "bg-green")} />
          {t.text}
        </div>
      ))}
    </div>
  );
}
