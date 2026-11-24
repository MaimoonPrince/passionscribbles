import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN "invoice_number" varchar;
  ALTER TABLE "orders" ADD COLUMN "invoiced_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "invoice_seller" jsonb;
  ALTER TABLE "orders" ADD COLUMN "invoice_token_hash" varchar;
  CREATE UNIQUE INDEX "orders_invoice_number_idx" ON "orders" USING btree ("invoice_number");
  CREATE UNIQUE INDEX "orders_invoice_token_hash_idx" ON "orders" USING btree ("invoice_token_hash");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "orders_invoice_number_idx";
  DROP INDEX "orders_invoice_token_hash_idx";
  ALTER TABLE "orders" DROP COLUMN "invoice_number";
  ALTER TABLE "orders" DROP COLUMN "invoiced_at";
  ALTER TABLE "orders" DROP COLUMN "invoice_seller";
  ALTER TABLE "orders" DROP COLUMN "invoice_token_hash";`)
}
