"use client";

import { Check, Copy, ExternalLink, Link2, Share2 } from "lucide-react";
import { useState, useSyncExternalStore, useTransition } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/field";
import { Popover } from "@/components/ui/popover";
import { toast } from "@/components/ui/toast";
import { setDesignSharing } from "@/server/design-actions";

const noop = () => () => {};

/**
 * Compartir (meta 12): crea o desactiva el enlace de solo lectura del diseño.
 * Quien lo abre ve todas las páginas, sin cuenta y sin poder editar.
 */
export function ShareMenu({ designId, initialToken }: { designId: string; initialToken: string | null }) {
  const [token, setToken] = useState(initialToken);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  // El origen solo existe en el navegador (en el servidor queda vacío).
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const url = token ? `${origin}/v/${token}` : "";

  function toggle(enabled: boolean) {
    start(async () => {
      const res = await setDesignSharing(designId, enabled);
      if (!res.ok) return toast(res.error, "error");
      setToken(res.token ?? null);
      setCopied(false);
      toast(enabled ? "Enlace creado" : "Enlace desactivado: ya no funciona");
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Enlace copiado");
    } catch {
      toast("No se pudo copiar; selecciona el enlace y cópialo.", "error");
    }
  }

  return (
    <Popover
      label="Compartir"
      align="end"
      className="w-80"
      triggerClassName={buttonClasses({ variant: "ghost", size: "sm" })}
      trigger={
        <>
          <Share2 size={15} />
          <span className="hidden 2xl:inline">Compartir</span>
          {token && <span aria-hidden className="size-1.5 rounded-full bg-green" />}
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Link2 size={15} /> Enlace de solo lectura
          </p>
          <p className="mt-1 text-xs text-ink-soft">
            Cualquiera con el enlace puede ver todas las páginas, sin cuenta y sin editar. Muestra lo último guardado.
          </p>
        </div>
        {token ? (
          <>
            <label htmlFor="share-url" className="sr-only">Enlace</label>
            <input id="share-url" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className={inputClasses("h-9 w-full !text-xs")} />
            <div className="flex gap-2">
              <Button size="sm" className="flex-1" onClick={copy}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copiado" : "Copiar enlace"}
              </Button>
              <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "outline", size: "sm" })} title="Abrir en otra pestaña">
                <ExternalLink size={14} /> Abrir
              </a>
            </div>
            <button type="button" disabled={pending} onClick={() => toggle(false)} className="self-start text-xs text-danger hover:underline disabled:opacity-50">
              {pending ? "Desactivando…" : "Desactivar enlace"}
            </button>
          </>
        ) : (
          <Button size="sm" disabled={pending} onClick={() => toggle(true)}>
            <Link2 size={14} /> {pending ? "Creando…" : "Crear enlace"}
          </Button>
        )}
      </div>
    </Popover>
  );
}
