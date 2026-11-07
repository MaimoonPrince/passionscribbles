import type { CollectionConfig, PayloadRequest } from 'payload'

import {
  ROLES,
  canChangeRole,
  firstUserIsOwner,
  usersCreate,
  usersDelete,
  usersReadOrUpdate,
} from '@/access/users'

// Staff accounts only (the founder and her team). Customers get their own collection in phase 6b.
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Staff member', plural: 'Staff' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'role'],
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000, // 10 minutes
  },
  access: {
    create: usersCreate,
    read: usersReadOrUpdate,
    update: usersReadOrUpdate,
    delete: usersDelete,
  },
  hooks: {
    beforeChange: [firstUserIsOwner],
  },
  fields: [
    // Email and password are added by Payload's auth.
    {
      name: 'role',
      type: 'select',
      required: true,
      // Shows "Owner" on the create-first-user screen; firstUserIsOwner enforces it either way.
      defaultValue: async ({ req }: { req: PayloadRequest }) =>
        (await req.payload.count({ collection: 'users', overrideAccess: true })).totalDocs === 0 ? 'owner' : 'editor',
      options: ROLES.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })),
      access: { create: canChangeRole, update: canChangeRole },
      admin: {
        description: 'Owner: everything. Editor: content and products. Fulfilment: orders to post.',
      },
    },
  ],
}
