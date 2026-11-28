"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";

type Status = { kind: "ok" | "error"; text: string } | null;

function StatusLine({ status }: { status: Status }) {
  if (!status) return null;
  return (
    <p role={status.kind === "error" ? "alert" : "status"} className={status.kind === "error" ? "text-sm text-danger" : "text-sm text-ink-soft"}>
      {status.text}
    </p>
  );
}

export function NameForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  return (
    <form
      className="mt-5 flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
        if (!name) return setStatus({ kind: "error", text: "El nombre no puede quedar vacío." });
        setPending(true);
        const { error } = await authClient.updateUser({ name });
        setPending(false);
        if (error) return setStatus({ kind: "error", text: "No se pudo guardar el nombre." });
        setStatus({ kind: "ok", text: "Nombre guardado." });
        router.refresh();
      }}
    >
      <Field label="Cómo quieres que te llamemos" name="name" defaultValue={initialName} maxLength={60} autoComplete="name" />
      <StatusLine status={status} />
      <div>
        <Button type="submit" loading={pending}>Guardar</Button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  return (
    <form
      className="mt-5 flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const formEl = e.currentTarget;
        const form = new FormData(formEl);
        const currentPassword = String(form.get("current") ?? "");
        const newPassword = String(form.get("new") ?? "");
        if (newPassword.length < 8) return setStatus({ kind: "error", text: "La nueva contraseña debe tener al menos 8 caracteres." });
        if (newPassword !== form.get("confirm")) return setStatus({ kind: "error", text: "Las contraseñas nuevas no coinciden." });
        setPending(true);
        const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
        setPending(false);
        if (error) return setStatus({ kind: "error", text: "La contraseña actual no es correcta." });
        formEl.reset();
        setStatus({ kind: "ok", text: "Contraseña actualizada. Se cerraron tus otras sesiones." });
      }}
    >
      <Field label="Contraseña actual" name="current" type="password" autoComplete="current-password" required />
      <Field label="Nueva contraseña" name="new" type="password" autoComplete="new-password" hint="Mínimo 8 caracteres." required />
      <Field label="Repite la nueva contraseña" name="confirm" type="password" autoComplete="new-password" required />
      <StatusLine status={status} />
      <div>
        <Button type="submit" loading={pending}>Cambiar contraseña</Button>
      </div>
    </form>
  );
}

export function SessionsForm() {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  return (
    <div className="mt-5 flex flex-col gap-3">
      <div>
        <Button
          variant="outline"
          loading={pending}
          onClick={async () => {
            setPending(true);
            const { error } = await authClient.revokeOtherSessions();
            setPending(false);
            setStatus(error ? { kind: "error", text: "No se pudieron cerrar las sesiones." } : { kind: "ok", text: "Listo: solo queda abierta esta sesión." });
          }}
        >
          Cerrar las demás sesiones
        </Button>
      </div>
      <StatusLine status={status} />
    </div>
  );
}
