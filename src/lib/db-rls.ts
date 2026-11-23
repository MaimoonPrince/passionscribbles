import type { postgresAdapter } from '@payloadcms/db-postgres'

type SchemaHook = NonNullable<Parameters<typeof postgresAdapter>[0]['afterSchemaInit']>[number]

// Row Level Security on every table Payload builds (D-038). With RLS on and no policies, Supabase's
// public data API (the anon and authenticated roles) can read or change nothing. Payload connects
// as the tables' owner with BYPASSRLS, so it is unaffected. Declaring it here keeps dev push mode
// from switching it off again and puts it into generated migrations.
export const enableRowLevelSecurity: SchemaHook = ({ schema }) => {
  for (const table of Object.values(schema.tables)) table.enableRLS()
  return schema
}
