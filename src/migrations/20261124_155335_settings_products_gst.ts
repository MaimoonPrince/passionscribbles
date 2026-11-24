import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_settings_seller_state" AS ENUM('Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal');
  ALTER TABLE "products_variants" ADD COLUMN "hsn_code" varchar;
  ALTER TABLE "products_variants" ADD COLUMN "gst_rate_percent" numeric;
  ALTER TABLE "settings" ADD COLUMN "seller_state" "enum_settings_seller_state";
  ALTER TABLE "settings" ADD COLUMN "gstin" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products_variants" DROP COLUMN "hsn_code";
  ALTER TABLE "products_variants" DROP COLUMN "gst_rate_percent";
  ALTER TABLE "settings" DROP COLUMN "seller_state";
  ALTER TABLE "settings" DROP COLUMN "gstin";
  DROP TYPE "public"."enum_settings_seller_state";`)
}
