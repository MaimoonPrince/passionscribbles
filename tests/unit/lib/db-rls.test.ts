import { getTableConfig, integer, pgTable, text } from '@payloadcms/db-postgres/drizzle/pg-core'
import { describe, expect, it } from 'vitest'

import { enableRowLevelSecurity } from '@/lib/db-rls'

// The hook only touches `schema.tables`; the rest of the hook arguments are unused.
type HookArgs = Parameters<typeof enableRowLevelSecurity>[0]

describe('row level security on every table (D-038)', () => {
  it('turns RLS on for every table Payload builds and returns the same schema', async () => {
    const orders = pgTable('orders', { id: integer('id').primaryKey(), email: text('email') })
    const users = pgTable('users', { id: integer('id').primaryKey() })
    expect(getTableConfig(orders).enableRLS).toBe(false)

    const schema = { enums: {}, relations: {}, tables: { orders, users } }
    const result = await enableRowLevelSecurity({ schema } as unknown as HookArgs)

    expect(result).toBe(schema)
    expect(getTableConfig(orders).enableRLS).toBe(true)
    expect(getTableConfig(users).enableRLS).toBe(true)
  })
})
