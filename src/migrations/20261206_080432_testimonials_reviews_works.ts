import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_testimonials_subject" AS ENUM('handwriting', 'drawing');
  CREATE TYPE "public"."enum_testimonials_source" AS ENUM('google', 'whatsapp', 'other');
  ALTER TYPE "public"."enum_testimonials_kind" ADD VALUE 'work';
  ALTER TYPE "public"."enum_testimonials_kind" ADD VALUE 'review';
  ALTER TABLE "testimonials" ADD COLUMN "work_id" integer;
  ALTER TABLE "testimonials" ADD COLUMN "subject" "enum_testimonials_subject" DEFAULT 'handwriting';
  ALTER TABLE "testimonials" ADD COLUMN "source" "enum_testimonials_source" DEFAULT 'google';
  ALTER TABLE "testimonials" ADD COLUMN "stars" numeric;
  ALTER TABLE "testimonials" ADD COLUMN "reviewed_on" timestamp(3) with time zone;
  ALTER TABLE "testimonials" ADD COLUMN "source_link" varchar;
  ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_work_id_media_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "testimonials_work_idx" ON "testimonials" USING btree ("work_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "testimonials" DROP CONSTRAINT "testimonials_work_id_media_id_fk";
  
  ALTER TABLE "testimonials" ALTER COLUMN "kind" SET DATA TYPE text;
  ALTER TABLE "testimonials" ALTER COLUMN "kind" SET DEFAULT 'quote'::text;
  DROP TYPE "public"."enum_testimonials_kind";
  CREATE TYPE "public"."enum_testimonials_kind" AS ENUM('quote', 'before-after');
  ALTER TABLE "testimonials" ALTER COLUMN "kind" SET DEFAULT 'quote'::"public"."enum_testimonials_kind";
  ALTER TABLE "testimonials" ALTER COLUMN "kind" SET DATA TYPE "public"."enum_testimonials_kind" USING "kind"::"public"."enum_testimonials_kind";
  DROP INDEX "testimonials_work_idx";
  ALTER TABLE "testimonials" DROP COLUMN "work_id";
  ALTER TABLE "testimonials" DROP COLUMN "subject";
  ALTER TABLE "testimonials" DROP COLUMN "source";
  ALTER TABLE "testimonials" DROP COLUMN "stars";
  ALTER TABLE "testimonials" DROP COLUMN "reviewed_on";
  ALTER TABLE "testimonials" DROP COLUMN "source_link";
  DROP TYPE "public"."enum_testimonials_subject";
  DROP TYPE "public"."enum_testimonials_source";`)
}
