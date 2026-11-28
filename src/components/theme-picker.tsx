"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { setThemePref, useThemePref, type ThemePref } from "@/lib/theme";

const OPTIONS: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: "system", label: "Sistema", icon: Monitor },
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Oscuro", icon: Moon },
];

/** Meta 13: elige el tema de la interfaz en este dispositivo. */
export function ThemePicker({ className }: { className?: string }) {
  const pref = useThemePref();
  return (
    <div role="radiogroup" aria-label="Apariencia" className={cn("grid grid-cols-3 gap-1 rounded-control bg-surface-muted p-1", className)}>
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={pref === value}
          onClick={() => setThemePref(value)}
          className={cn(
            "flex h-8 items-center justify-center gap-1.5 rounded-[4px] text-xs font-medium transition",
            pref === value ? "bg-surface text-ink shadow-float" : "text-ink-soft hover:text-ink",
          )}
        >
          <Icon size={14} aria-hidden /> {label}
        </button>
      ))}
    </div>
  );
}
