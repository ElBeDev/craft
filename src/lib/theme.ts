"use client";

import { useSyncExternalStore } from "react";

/**
 * Meta 13: preferencia de tema de este dispositivo. El script del layout raíz
 * (src/app/layout.tsx) la aplica antes del primer pintado; aquí se lee, se
 * cambia y se escucha desde la interfaz.
 */
export type ThemePref = "system" | "light" | "dark";

const KEY = "craft:theme";
const listeners = new Set<() => void>();

export function getThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "light" || v === "dark") return v;
  } catch {}
  return "system";
}

function apply(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}

export function setThemePref(pref: ThemePref) {
  try {
    if (pref === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, pref);
  } catch {}
  apply(pref);
  listeners.forEach((l) => l());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  // Otra pestaña cambió el tema.
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    removeEventListener("storage", onStorage);
  };
}

export const useThemePref = () => useSyncExternalStore(subscribe, getThemePref, (): ThemePref => "system");
