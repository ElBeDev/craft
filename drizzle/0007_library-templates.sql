CREATE TABLE "library_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"kind" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"data" jsonb NOT NULL,
	"credit_author" text NOT NULL,
	"credit_url" text NOT NULL,
	"license" text NOT NULL,
	"photo_credits" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"source_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "library_templates_source_key_unique" UNIQUE("source_key")
);
--> statement-breakpoint
CREATE INDEX "library_templates_category_idx" ON "library_templates" USING btree ("category","created_at");