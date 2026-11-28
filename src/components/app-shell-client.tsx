"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";
import { authClient } from "@/lib/auth-client";

/** Link que cierra su popover al navegar. */
export function PopoverLink({ popoverId, onClick, ...props }: ComponentProps<typeof Link> & { popoverId: string }) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        document.getElementById(popoverId)?.hidePopover();
        onClick?.(e);
      }}
    />
  );
}

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signOut();
        // Carga completa a propósito: descarta la caché privada (use cache: private) del usuario anterior.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/sign-in");
      }}
      className="flex h-10 w-full items-center rounded-control px-3 text-left text-sm font-medium text-danger hover:bg-surface-muted disabled:opacity-50"
    >
      {pending ? "Cerrando sesión…" : "Cerrar sesión"}
    </button>
  );
}
