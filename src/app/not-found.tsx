import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Card, Logo } from "@/components/ui/misc";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-2.5">
      <Card className="w-full max-w-md p-8 text-center">
        <Logo />
        <p className="mt-8 text-5xl font-medium tracking-[-0.04em]">(404)</p>
        <h1 className="mt-3 text-lg font-medium">No encontramos esto</h1>
        <p className="mt-1 text-sm text-ink-soft">El diseño o la página no existe, o no es tuyo.</p>
        <Link href="/dashboard" className={buttonClasses({ className: "mt-6" })}>
          Ir a Mis diseños
        </Link>
      </Card>
    </main>
  );
}
