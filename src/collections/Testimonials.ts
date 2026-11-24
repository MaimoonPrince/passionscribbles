import { APIError, type CollectionBeforeChangeHook, type CollectionConfig, type FieldAccess } from 'payload'

import { productsWrite, publishedOrStaff } from '@/access/products'
import { hasRole } from '@/access/users'
import { PUBLISH_PROBLEMS, publishProblem, type ConsentLike } from '@/lib/content/consent'

type Staff = Parameters<typeof hasRole>[0]
const ownerOnly: FieldAccess = ({ req: { user } }) => hasRole(user as Staff, 'owner')
const staffOnly: FieldAccess = ({ req: { user } }) => hasRole(user as Staff, 'owner', 'editor', 'fulfilment')

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? (v as { id: number | string }).id : (v as number | string | null | undefined))

// The publish rule (src/lib/content/consent.ts), checked on every save of a published testimonial,
// including an editor's text change after the owner published it.
const checkConsent: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const merged = { ...(originalDoc ?? {}), ...data }
  if (!merged.published) return data
  const consentId = idOf(merged.consent)
  const consent = consentId
    ? ((await req.payload.findByID({ collection: 'consent-records', id: consentId, depth: 0, overrideAccess: true, disableErrors: true, req })) as ConsentLike)
    : null
  const problem = publishProblem(merged, consent)
  if (problem) throw new APIError(PUBLISH_PROBLEMS[problem], 400, null, true)
  return data
}

// Student stories and before/after pairs (docs/05 6.2 and 6.3; docs/06 step 7; plan R7). Editors
// draft them; only the owner links the consent record and publishes (D-042).
export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  labels: { singular: 'Testimonial', plural: 'Testimonials' },
  admin: { useAsTitle: 'label', defaultColumns: ['label', 'kind', 'published', 'updatedAt'] },
  access: { read: publishedOrStaff, create: productsWrite, update: productsWrite, delete: productsWrite },
  hooks: { beforeChange: [checkConsent] },
  fields: [
    // Staff may write a child's name here to find the entry, so it never leaves admin.
    { name: 'label', label: 'Name for this list', type: 'text', required: true, access: { read: staffOnly }, admin: { description: 'For you only, e.g. "Grade 4 cursive, Nov 2026". Never shown.' } },
    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'quote',
      options: [
        { value: 'quote', label: 'Words from a parent or student' },
        { value: 'before-after', label: 'Before and after handwriting' },
      ],
    },
    { name: 'quote', label: 'Their words', type: 'textarea', localized: true, admin: { description: 'Exactly as they said it. Shorten only with their agreement.' } },
    {
      type: 'row',
      fields: [
        { name: 'firstName', label: 'First name shown', type: 'text', admin: { description: 'Empty unless the consent covers a name.' } },
        { name: 'area', label: 'Area', type: 'text', admin: { description: 'e.g. Anna Nagar. Never a street.' } },
        { name: 'grade', label: 'Grade or age', type: 'text', localized: true },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'course', type: 'relationship', relationTo: 'courses' },
        { name: 'product', label: 'Workbook', type: 'relationship', relationTo: 'products' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'before', label: 'Before photo', type: 'upload', relationTo: 'media', admin: { description: '4:3, 1600 × 1200 px. Crop out the child’s name unless the consent covers it.' } },
        { name: 'after', label: 'After photo', type: 'upload', relationTo: 'media', admin: { description: 'The same page area and crop as the before photo.' } },
      ],
    },
    {
      name: 'showsFace',
      label: 'A photo shows a face',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Tick if any photo shows a face. Then the consent must cover a face.' },
    },
    {
      name: 'consent',
      label: 'Consent record',
      type: 'relationship',
      relationTo: 'consent-records',
      access: { read: ownerOnly, create: ownerOnly, update: ownerOnly },
      admin: { position: 'sidebar', description: 'Required to publish. Owner only.' },
    },
    {
      name: 'published',
      type: 'checkbox',
      defaultValue: false,
      access: { create: ownerOnly, update: ownerOnly },
      admin: { position: 'sidebar', description: 'Owner only. Refused without a valid consent record.' },
    },
  ],
}
