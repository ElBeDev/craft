import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Card, Logo } from "@/components/ui/misc";
import { getOptionalUserId } from "@/lib/session";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Entrar" };

export default function SignInPage() {
  return (
    <main className="grid min-h-dvh grid-cols-1 gap-2.5 p-2.5 lg:grid-cols-[1.25fr_1fr]">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>

      <Showcase />

      <section className="flex items-center justify-center py-10 lg:py-0">
        <Card className="w-full max-w-[400px] p-7 sm:p-9">
          <Logo className="text-[26px]" />
          <h1 className="mt-8 text-[28px] font-medium leading-tight tracking-[-0.02em]">Entrar</h1>
          <p className="mt-1.5 text-sm text-ink-soft">Usa el usuario y la contraseña que te dieron.</p>
          <Suspense fallback={<div className="mt-8 h-[228px]" />}>
            <SignInForm />
          </Suspense>
        </Card>
      </section>
    </main>
  );
}

/** Si ya hay sesión válida, no tiene sentido ver esta página. */
async function RedirectIfSignedIn() {
  if (await getOptionalUserId()) redirect("/dashboard");
  return null;
}

/** Panel visual: tarjetas flotantes sobre fondo oscuro, al estilo de la referencia. Es igual en modo claro y oscuro (colores fijos). */
function Showcase() {
  return (
    <section
      aria-hidden
      className="relative hidden overflow-hidden rounded-panel bg-night lg:block"
      style={{
        backgroundImage:
          "radial-gradient(60% 50% at 30% 40%, rgb(92 138 253 / 0.22), transparent 70%), radial-gradient(40% 40% at 80% 75%, rgb(247 164 212 / 0.18), transparent 70%)",
      }}
    >
      <div className="absolute left-[8%] top-[9%] -rotate-3 rounded-card bg-blue px-7 py-5 text-[30px] font-semibold tracking-[-0.03em] text-white shadow-pop">
        1080 × 1080
      </div>

      <Notice className="left-[44%] top-[16%] rotate-[1.5deg]" dot="bg-pink" title="Diseño guardado" body="«Promo de verano» se guardó en tu cuenta." time="hace 2 min" />
      <Notice className="left-[6%] top-[38%] -rotate-1" dot="bg-green" title="Exportado" body="Descargaste «Historia lanzamiento» en PNG." time="hace 13 min" />

      <div className="absolute left-[38%] top-[52%] rotate-2 rounded-card bg-orange px-6 py-4 text-white shadow-pop">
        <p className="text-2xs font-semibold uppercase tracking-wider opacity-80">Nuevo</p>
        <p className="text-xl font-medium">Presentación 16:9</p>
      </div>

      <div className="absolute right-[7%] top-[36%] -rotate-6 rounded-card bg-pink px-5 py-3 text-lg font-medium text-night shadow-pop">
        Capas · Texto · Formas
      </div>

      <Notice className="right-[10%] top-[66%] -rotate-2" dot="bg-blue" title="Autoguardado" body="Todos tus cambios están a salvo." time="ahora" />

      <p className="absolute bottom-8 left-8 max-w-[22ch] text-[30px] font-medium leading-[1.15] tracking-[-0.02em] text-[#f7f5f2]">
        Tu estudio de diseño, montado en la web.
      </p>
    </section>
  );
}

function Notice({ className, dot, title, body, time }: { className: string; dot: string; title: string; body: string; time: string }) {
  return (
    <div className={`absolute w-[min(360px,40%)] rounded-card bg-white/90 p-4 text-night shadow-pop backdrop-blur ${className}`}>
      <div className="flex items-start gap-3">
        <span className={`mt-1 size-9 shrink-0 rounded-control ${dot}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[15px] font-medium">{title}</p>
            <p className="shrink-0 text-xs text-night/50">{time}</p>
          </div>
          <p className="mt-0.5 text-sm text-night/70">{body}</p>
        </div>
      </div>
    </div>
  );
}
