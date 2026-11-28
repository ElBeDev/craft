import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Accent = "pink" | "blue" | "green" | "orange" | "ink";

export const accentBg: Record<Accent, string> = {
  pink: "bg-pink text-night", // rosa y verde son claros en ambos modos
  blue: "bg-blue text-white",
  green: "bg-green text-night",
  orange: "bg-orange text-white",
  ink: "bg-ink text-on-ink",
};

/** Etiqueta de color, como NEW / STAFF PICK en la referencia. */
export function Tag({ color = "pink", children, className }: { color?: Accent; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center rounded-control px-2 text-2xs font-semibold uppercase tracking-wide", accentBg[color], className)}>
      {children}
    </span>
  );
}

/** Contador entre paréntesis dentro de un círculo: (3) */
export function Counter({ value, className }: { value: number | string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-line-strong px-1.5 text-xs font-medium tabular-nums",
        className,
      )}
    >
      ({value})
    </span>
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("surface", className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-control bg-surface-sunken", className)} />;
}

/** Marca de Craft: texto con © como superíndice. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-start text-[22px] font-semibold leading-none tracking-[-0.04em]", className)}>
      Craft<span className="ml-0.5 text-[10px] font-medium tracking-normal">©</span>
    </span>
  );
}
