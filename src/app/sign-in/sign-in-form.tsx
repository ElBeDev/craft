"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { authClient, safeNext } from "@/lib/auth-client";

export function SignInForm() {
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.username({
      username: String(form.get("username") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    });
    if (error) {
      setPending(false);
      setError(
        error.status === 429
          ? "Demasiados intentos. Espera un minuto y vuelve a probar."
          : "Usuario o contraseña incorrectos.",
      );
      return;
    }
    // Carga completa: descarta cualquier caché del cliente de la sesión anterior.
    window.location.assign(safeNext(searchParams.get("next")));
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4" noValidate>
      <Field label="Usuario" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus />
      <Field label="Contraseña" name="password" type="password" autoComplete="current-password" required />
      {error && (
        <p role="alert" className="rounded-control bg-orange/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" enter loading={pending} className="mt-2 w-full">
        Entrar
      </Button>
    </form>
  );
}
