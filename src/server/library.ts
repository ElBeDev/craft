import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { libraryTemplates } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";

/** Meta 14: plantillas de la biblioteca común (fuentes con licencia libre). */
export type LibraryTemplate = {
  id: string;
  title: string;
  category: string;
  kind: string;
  width: number;
  height: number;
  data: typeof libraryTemplates.$inferSelect.data;
  creditAuthor: string;
  creditUrl: string;
  license: string;
  photoCredits: { author: string; url: string }[];
};

const columns = {
  id: libraryTemplates.id,
  title: libraryTemplates.title,
  category: libraryTemplates.category,
  kind: libraryTemplates.kind,
  width: libraryTemplates.width,
  height: libraryTemplates.height,
  data: libraryTemplates.data,
  creditAuthor: libraryTemplates.creditAuthor,
  creditUrl: libraryTemplates.creditUrl,
  license: libraryTemplates.license,
  photoCredits: libraryTemplates.photoCredits,
};

export async function listLibraryTemplates(): Promise<LibraryTemplate[]> {
  await getCurrentUser(); // solo con sesión
  return db.select(columns).from(libraryTemplates).orderBy(libraryTemplates.category, desc(libraryTemplates.createdAt));
}

export async function getLibraryTemplate(id: string) {
  const [row] = await db.select(columns).from(libraryTemplates).where(eq(libraryTemplates.id, id)).limit(1);
  return row ?? null;
}
