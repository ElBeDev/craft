import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/misc";
import { getCurrentUser } from "@/lib/session";
import { getMyBrand } from "@/server/brand";
import { BrandEditor } from "./brand-editor";

export const metadata: Metadata = { title: "Marca" };

export default function BrandPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-2.5">
      <Suspense fallback={<Skeleton className="h-96 rounded-card" />}>
        <Brand />
      </Suspense>
    </div>
  );
}

async function Brand() {
  const [kit, user] = await Promise.all([getMyBrand(), getCurrentUser()]);
  return <BrandEditor initial={kit} userId={user.id} />;
}
