import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Skeleton } from "@/components/ui/misc";
import { ThemePicker } from "@/components/theme-picker";
import { getCurrentUser } from "@/lib/session";
import { NameForm, PasswordForm, SessionsForm } from "./forms";

export const metadata: Metadata = { title: "Mi cuenta" };

export default function AccountPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-2.5">
      <Card className="p-6 sm:p-8">
        <h1 className="text-[28px] font-medium tracking-[-0.02em]">Mi cuenta</h1>
        <Suspense fallback={<Skeleton className="mt-2 h-5 w-40" />}>
          <Username />
        </Suspense>
      </Card>

      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-medium">Nombre</h2>
        <Suspense fallback={<Skeleton className="mt-5 h-[76px]" />}>
          <NameSection />
        </Suspense>
      </Card>

      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-medium">Apariencia</h2>
        <p className="mt-1 text-sm text-ink-soft">Se guarda en este dispositivo. «Sistema» sigue el modo claro u oscuro de tu equipo.</p>
        <ThemePicker className="mt-5 max-w-sm" />
      </Card>

      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-medium">Contraseña</h2>
        <PasswordForm />
      </Card>

      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-medium">Sesiones</h2>
        <p className="mt-1 text-sm text-ink-soft">Cierra la sesión en todos los demás dispositivos. Este se queda abierto.</p>
        <SessionsForm />
      </Card>
    </div>
  );
}

async function Username() {
  const user = await getCurrentUser();
  return <p className="mt-1 text-sm text-ink-soft">Entras como @{user.username}</p>;
}

async function NameSection() {
  const user = await getCurrentUser();
  return <NameForm initialName={user.name} />;
}
