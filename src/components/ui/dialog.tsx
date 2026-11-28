"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
};

/**
 * Diálogo modal sobre el <dialog> nativo: atrapa el foco, cierra con Esc
 * y con clic fuera. Se controla con `open`.
 */
export function Dialog({ open, onClose, title, description, children, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="dialog-title"
      className={cn(
        "surface m-auto w-[min(440px,calc(100vw-24px))] p-0 shadow-pop backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]",
        className,
      )}
    >
      {open && (
        <div className="p-6">
          <h2 id="dialog-title" className="text-lg font-medium tracking-[-0.01em]">
            {title}
          </h2>
          {description && <div className="mt-1 text-sm text-ink-soft">{description}</div>}
          {children}
        </div>
      )}
    </dialog>
  );
}
