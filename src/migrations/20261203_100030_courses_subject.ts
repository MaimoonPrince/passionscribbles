import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_courses_subject" AS ENUM('handwriting', 'drawing', 'other');
  ALTER TABLE "courses" ADD COLUMN "subject" "enum_courses_subject" DEFAULT 'handwriting' NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses" DROP COLUMN "subject";
  DROP TYPE "public"."enum_courses_subject";`)
}
