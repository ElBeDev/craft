"use client";

import { useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Popover sobre la Popover API nativa (cierra con Esc y clic fuera).
 * Se coloca debajo del botón y se mantiene dentro de la ventana.
 */
export function Popover({
  trigger,
  children,
  label,
  className,
  triggerClassName,
  align = "center",
}: {
  trigger: ReactNode;
  children: ReactNode;
  label: string;
  className?: string;
  triggerClassName?: string;
  align?: "start" | "center" | "end";
}) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const place = (e: React.ToggleEvent<HTMLDivElement>) => {
    if (e.newState !== "open" || !btn.current || !panel.current) return;
    const r = btn.current.getBoundingClientRect();
    const p = panel.current;
    const w = p.offsetWidth;
    const h = p.offsetHeight;
    let left = align === "start" ? r.left : align === "end" ? r.right - w : r.left + r.width / 2 - w / 2;
    left = Math.min(Math.max(8, left), window.innerWidth - w - 8);
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
    p.style.left = `${left}px`;
    p.style.top = `${top}px`;
  };

  return (
    <>
      <button ref={btn} type="button" popoverTarget={id} aria-label={label} title={label} className={triggerClassName}>
        {trigger}
      </button>
      <div ref={panel} id={id} popover="auto" onToggle={place} className={cn("surface fixed p-3 shadow-pop", className)}>
        {children}
      </div>
    </>
  );
}
