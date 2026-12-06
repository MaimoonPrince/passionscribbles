import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_home_hero_handwriting_label" AS ENUM('before', 'after', 'handwriting');
  CREATE TYPE "public"."enum_home_hero_handwriting_owner" AS ENUM('own', 'student');
  CREATE TYPE "public"."enum_home_hero_drawings_label" AS ENUM('drawing');
  CREATE TYPE "public"."enum_home_hero_drawings_owner" AS ENUM('own', 'student');
  CREATE TABLE "home_hero_handwriting" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL,
  	"label" "enum_home_hero_handwriting_label" NOT NULL,
  	"owner" "enum_home_hero_handwriting_owner" DEFAULT 'own' NOT NULL,
  	"consent_id" integer
  );
  
  ALTER TABLE "home_hero_handwriting" ENABLE ROW LEVEL SECURITY;
  CREATE TABLE "home_hero_handwriting_locales" (
  	"alt" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  ALTER TABLE "home_hero_handwriting_locales" ENABLE ROW LEVEL SECURITY;
  CREATE TABLE "home_hero_drawings" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL,
  	"label" "enum_home_hero_drawings_label" NOT NULL,
  	"owner" "enum_home_hero_drawings_owner" DEFAULT 'own' NOT NULL,
  	"consent_id" integer
  );
  
  ALTER TABLE "home_hero_drawings" ENABLE ROW LEVEL SECURITY;
  CREATE TABLE "home_hero_drawings_locales" (
  	"alt" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  ALTER TABLE "home_hero_drawings_locales" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "home" ADD COLUMN "review_summary_average" numeric;
  ALTER TABLE "home" ADD COLUMN "review_summary_count" numeric;
  ALTER TABLE "home" ADD COLUMN "review_summary_link" varchar;
  ALTER TABLE "home_hero_handwriting" ADD CONSTRAINT "home_hero_handwriting_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_hero_handwriting" ADD CONSTRAINT "home_hero_handwriting_consent_id_consent_records_id_fk" FOREIGN KEY ("consent_id") REFERENCES "public"."consent_records"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_hero_handwriting" ADD CONSTRAINT "home_hero_handwriting_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_hero_handwriting_locales" ADD CONSTRAINT "home_hero_handwriting_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_hero_handwriting"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_hero_drawings" ADD CONSTRAINT "home_hero_drawings_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_hero_drawings" ADD CONSTRAINT "home_hero_drawings_consent_id_consent_records_id_fk" FOREIGN KEY ("consent_id") REFERENCES "public"."consent_records"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_hero_drawings" ADD CONSTRAINT "home_hero_drawings_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_hero_drawings_locales" ADD CONSTRAINT "home_hero_drawings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_hero_drawings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_hero_handwriting_order_idx" ON "home_hero_handwriting" USING btree ("_order");
  CREATE INDEX "home_hero_handwriting_parent_id_idx" ON "home_hero_handwriting" USING btree ("_parent_id");
  CREATE INDEX "home_hero_handwriting_image_idx" ON "home_hero_handwriting" USING btree ("image_id");
  CREATE INDEX "home_hero_handwriting_consent_idx" ON "home_hero_handwriting" USING btree ("consent_id");
  CREATE UNIQUE INDEX "home_hero_handwriting_locales_locale_parent_id_unique" ON "home_hero_handwriting_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_hero_handwriting_locales_parent_id_idx" ON "home_hero_handwriting_locales" USING btree ("_parent_id");
  CREATE INDEX "home_hero_drawings_order_idx" ON "home_hero_drawings" USING btree ("_order");
  CREATE INDEX "home_hero_drawings_parent_id_idx" ON "home_hero_drawings" USING btree ("_parent_id");
  CREATE INDEX "home_hero_drawings_image_idx" ON "home_hero_drawings" USING btree ("image_id");
  CREATE INDEX "home_hero_drawings_consent_idx" ON "home_hero_drawings" USING btree ("consent_id");
  CREATE UNIQUE INDEX "home_hero_drawings_locales_locale_parent_id_unique" ON "home_hero_drawings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_hero_drawings_locales_parent_id_idx" ON "home_hero_drawings_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "home_hero_handwriting" CASCADE;
  DROP TABLE "home_hero_handwriting_locales" CASCADE;
  DROP TABLE "home_hero_drawings" CASCADE;
  DROP TABLE "home_hero_drawings_locales" CASCADE;
  ALTER TABLE "home" DROP COLUMN "review_summary_average";
  ALTER TABLE "home" DROP COLUMN "review_summary_count";
  ALTER TABLE "home" DROP COLUMN "review_summary_link";
  DROP TYPE "public"."enum_home_hero_handwriting_label";
  DROP TYPE "public"."enum_home_hero_handwriting_owner";
  DROP TYPE "public"."enum_home_hero_drawings_label";
  DROP TYPE "public"."enum_home_hero_drawings_owner";`)
}
