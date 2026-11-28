// Punto de entrada del esquema. Las tablas de Better Auth se generan en
// auth-schema.ts con `npm run auth:generate`; las tablas propias de Craft
// se agregan aquí en sus metas.
import { boolean, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

// Ruta relativa (no "@/"): drizzle-kit carga este archivo sin los alias de tsconfig.
import { EMPTY_DESIGN, type DesignData } from "../editor/model";

export { EMPTY_DESIGN, type DesignData };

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
    /** Meta 7: las plantillas propias son diseños con esta marca. */
    isTemplate: boolean("is_template").notNull().default(false),
    /** Meta 12: token del enlace de solo lectura (`/v/<token>`); null = no compartido. */
    shareToken: text("share_token").unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("designs_user_updated_idx").on(t.userId, t.updatedAt), index("designs_user_template_idx").on(t.userId, t.isTemplate, t.updatedAt)],
);

// Meta 5: imágenes subidas por cada usuario (los archivos viven en Vercel Blob, privado).
export const uploads = pgTable(
  "uploads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Ruta en Blob: uploads/<userId>/<archivo> */
    pathname: text("pathname").notNull().unique(),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("uploads_user_created_idx").on(t.userId, t.createdAt)],
);

// Meta 8: kit de marca (uno por usuario).
export const brandKits = pgTable("brand_kits", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Meta 14: biblioteca común de plantillas de fuentes con licencia libre (la ven todas las cuentas).
export const libraryTemplates = pgTable(
  "library_templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    category: text("category").notNull(),
    kind: text("kind").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    data: jsonb("data").$type<DesignData>().notNull(),
    /** Crédito obligatorio (CC BY): autor, enlace al original y licencia. */
    creditAuthor: text("credit_author").notNull(),
    creditUrl: text("credit_url").notNull(),
    license: text("license").notNull(),
    /** Créditos de fotos (p. ej. Pexels): [{ author, url }]. */
    photoCredits: jsonb("photo_credits").$type<{ author: string; url: string }[]>().notNull().default([]),
    /** Origen para no importar dos veces: figma:<archivo>:<nodo>. */
    sourceKey: text("source_key").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("library_templates_category_idx").on(t.category, t.createdAt)],
);
