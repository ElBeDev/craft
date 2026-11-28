import { Card, Logo } from "@/components/ui/misc";

export default function SharedNotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas-soft p-2.5">
      <Card className="w-full max-w-md p-8 text-center">
        <Logo />
        <p className="mt-8 text-5xl font-medium tracking-[-0.04em]">(404)</p>
        <h1 className="mt-3 text-lg font-medium">Este enlace no está disponible</h1>
        <p className="mt-1 text-sm text-ink-soft">No existe o quien lo compartió lo desactivó.</p>
      </Card>
    </main>
  );
}
