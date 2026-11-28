import Link from "next/link";
import { Suspense } from "react";
import { Logo, Skeleton } from "@/components/ui/misc";
import { getCurrentUser } from "@/lib/session";
import { PopoverLink, SignOutButton } from "./app-shell-client";
import { ThemePicker } from "./theme-picker";

const NAV = [
  { href: "/dashboard", label: "Mis diseños", ready: true },
  { href: "/templates", label: "Plantillas", ready: true },
  { href: "/brand", label: "Marca", ready: true },
  { href: "#", label: "Subidas", ready: false },
];

/** Barra superior flotante + área de contenido (plan/02-sistema-visual.md). */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="surface fixed inset-x-2.5 top-2.5 z-40 flex h-12 items-center justify-between px-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            popoverTarget="app-menu"
            className="flex h-8 items-center gap-5 rounded-control bg-ink px-2.5 text-sm font-medium text-on-ink hover:bg-ink-strong"
          >
            Menú <span aria-hidden className="text-xs opacity-80">[+]</span>
          </button>
          <Link href="/dashboard" className="hidden h-8 items-center rounded-control px-3 text-sm font-medium hover:bg-surface-muted sm:flex">
            Mis diseños
          </Link>
          <Link href="/templates" className="hidden h-8 items-center rounded-control px-3 text-sm font-medium hover:bg-surface-muted md:flex">
            Plantillas
          </Link>
        </div>

        <Link href="/dashboard" aria-label="Craft, inicio" className="absolute left-1/2 -translate-x-1/2">
          <Logo />
        </Link>

        <Suspense fallback={<Skeleton className="h-8 w-28" />}>
          <AccountMenu />
        </Suspense>
      </header>

      <nav id="app-menu" popover="auto" aria-label="Navegación" className="surface fixed left-2.5 top-[68px] w-72 p-2 shadow-pop">
        <p className="px-3 pb-1 pt-2 text-2xs font-semibold uppercase tracking-wider text-ink-faint">Craft</p>
        <ul>
          {NAV.map((item) => (
            <li key={item.label}>
              {item.ready ? (
                <PopoverLink popoverId="app-menu" href={item.href} className="flex h-10 items-center rounded-control px-3 text-[15px] font-medium hover:bg-surface-muted">
                  {item.label}
                </PopoverLink>
              ) : (
                <span className="flex h-10 items-center justify-between rounded-control px-3 text-[15px] text-ink-faint" aria-disabled>
                  {item.label}
                  <span className="rounded-control bg-surface-sunken px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-wide">Pronto</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>

      <main className="px-2.5 pb-10 pt-[76px]">{children}</main>
    </div>
  );
}

async function AccountMenu() {
  const user = await getCurrentUser();
  const initial = (user.name || user.username).charAt(0).toUpperCase();
  return (
    <>
      <button
        type="button"
        popoverTarget="account-menu"
        className="flex h-8 items-center gap-2 rounded-control border border-line-strong pl-2.5 pr-1 text-sm font-medium hover:bg-surface-muted"
      >
        Cuenta
        <span aria-hidden className="flex size-6 items-center justify-center rounded-full bg-pink text-xs font-semibold text-night">
          {initial}
        </span>
      </button>
      <div id="account-menu" popover="auto" className="surface fixed right-2.5 top-[68px] w-64 p-2 shadow-pop">
        <div className="px-3 py-2">
          <p className="truncate text-[15px] font-medium">{user.name}</p>
          <p className="truncate text-sm text-ink-faint">@{user.username}</p>
        </div>
        <hr className="my-1 border-line" />
        <p className="px-3 pb-1.5 pt-1 text-2xs font-semibold uppercase tracking-wider text-ink-faint">Apariencia</p>
        <ThemePicker className="mx-1 mb-1" />
        <hr className="my-1 border-line" />
        <PopoverLink popoverId="account-menu" href="/account" className="flex h-10 items-center rounded-control px-3 text-sm font-medium hover:bg-surface-muted">
          Mi cuenta
        </PopoverLink>
        <SignOutButton />
      </div>
    </>
  );
}
