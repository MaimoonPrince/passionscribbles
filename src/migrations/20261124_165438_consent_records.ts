import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_consent_records_may_show" AS ENUM('work', 'work-first-name', 'face');
  CREATE TYPE "public"."enum_consent_records_where" AS ENUM('website', 'social', 'both');
  CREATE TYPE "public"."enum_consent_records_how_given" AS ENUM('signed-form', 'whatsapp', 'email', 'online-form');
  CREATE TABLE "consent_records" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_or_adult_name" varchar NOT NULL,
  	"subject_child_first_name" varchar,
  	"contact" varchar,
  	"may_show" "enum_consent_records_may_show" NOT NULL,
  	"where" "enum_consent_records_where" NOT NULL,
  	"given_on" timestamp(3) with time zone NOT NULL,
  	"how_given" "enum_consent_records_how_given" NOT NULL,
  	"evidence_note" varchar,
  	"withdrawn_on" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "consent_records" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "consent_records_id" integer;
  CREATE INDEX "consent_records_updated_at_idx" ON "consent_records" USING btree ("updated_at");
  CREATE INDEX "consent_records_created_at_idx" ON "consent_records" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_consent_records_fk" FOREIGN KEY ("consent_records_id") REFERENCES "public"."consent_records"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_consent_records_id_idx" ON "payload_locked_documents_rels" USING btree ("consent_records_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "consent_records" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_consent_records_fk";
  
  DROP INDEX "payload_locked_documents_rels_consent_records_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "consent_records_id";
  DROP TYPE "public"."enum_consent_records_may_show";
  DROP TYPE "public"."enum_consent_records_where";
  DROP TYPE "public"."enum_consent_records_how_given";`)
}
