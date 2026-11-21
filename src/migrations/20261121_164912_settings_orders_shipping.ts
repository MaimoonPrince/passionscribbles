import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ADD COLUMN "shipping_india_paise" numeric DEFAULT 18000 NOT NULL;
  ALTER TABLE "settings" ADD COLUMN "shipping_confirmed" boolean DEFAULT false;
  ALTER TABLE "settings" ADD COLUMN "order_alert_email" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" DROP COLUMN "shipping_india_paise";
  ALTER TABLE "settings" DROP COLUMN "shipping_confirmed";
  ALTER TABLE "settings" DROP COLUMN "order_alert_email";`)
}
