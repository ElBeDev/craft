// Punto de entrada del esquema. Las tablas de Better Auth se generan en
// auth-schema.ts con `npm run auth:generate`; las tablas propias de Craft
// se agregan aquí en sus metas.
import { index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

/** Contenido del lienzo. El esquema real se define en la meta 4 (versionado). */
export type DesignData = { version: 1; background: string; elements: unknown[] };

export const EMPTY_DESIGN: DesignData = { version: 1, background: "#ffffff", elements: [] };

// Meta 3: diseños de cada usuario.
export const designs = pgTable(
  "designs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Diseño sin título"),
    kind: text("kind").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    data: jsonb("data").$type<DesignData>().notNull().default(EMPTY_DESIGN),
    thumbnailUrl: text("thumbnail_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("designs_user_updated_idx").on(t.userId, t.updatedAt)],
);
