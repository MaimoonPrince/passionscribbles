import type { Access, CollectionAfterChangeHook, CollectionBeforeDeleteHook, CollectionConfig, PayloadRequest } from 'payload'

import { hasRole } from '@/access/users'
import { publishProblem, type ConsentLike } from '@/lib/content/consent'

type Staff = Parameters<typeof hasRole>[0]

// Permission to show a student's work, name or face (docs/02 section 14; docs/06 step 7; plan R7).
// It holds a parent's and a child's names and a contact, so only the owner can see or change it,
// in admin, the REST API and GraphQL alike. No testimonial is published without one.
export const consentOwnerOnly: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner')

export const MAY_SHOW = ['work', 'work-first-name', 'face'] as const
export type MayShow = (typeof MAY_SHOW)[number]
export const WHERE = ['website', 'social', 'both'] as const

// Published testimonials that use this consent record.
const linked = async (req: PayloadRequest, id: number | string) =>
  (await req.payload.find({ collection: 'testimonials', where: { and: [{ consent: { equals: id } }, { published: { equals: true } }] }, depth: 0, limit: 1000, overrideAccess: true, req })).docs

const unpublish = (req: PayloadRequest, id: number | string) =>
  req.payload.update({ collection: 'testimonials', id, data: { published: false }, depth: 0, overrideAccess: true, req })

// Withdrawn, or narrowed (social only, work only): every testimonial that now shows more than the
// record allows comes off the site in the same save (docs/02 section 14).
export const recheckTestimonials: CollectionAfterChangeHook = async ({ doc, req, operation }) => {
  if (operation !== 'update') return doc
  for (const t of await linked(req, doc.id)) if (publishProblem(t, doc as ConsentLike)) await unpublish(req, t.id)
  return doc
}

// A deleted record leaves its testimonials without consent: take them all off first.
export const unpublishBeforeDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  for (const t of await linked(req, id)) await unpublish(req, t.id)
}

export const ConsentRecords: CollectionConfig = {
  slug: 'consent-records',
  labels: { singular: 'Consent record', plural: 'Consent records' },
  admin: {
    useAsTitle: 'parentOrAdultName',
    defaultColumns: ['parentOrAdultName', 'mayShow', 'where', 'givenOn', 'withdrawnOn'],
    description: 'Who agreed to what. Only the owner sees these. A testimonial can be published only with one.',
    hidden: ({ user }) => !hasRole(user as Staff, 'owner'),
  },
  access: { read: consentOwnerOnly, create: consentOwnerOnly, update: consentOwnerOnly, delete: consentOwnerOnly },
  hooks: { afterChange: [recheckTestimonials], beforeDelete: [unpublishBeforeDelete] },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'parentOrAdultName', label: 'Parent (or adult student) who agreed', type: 'text', required: true },
        { name: 'subjectChildFirstName', label: "Child's first name", type: 'text', admin: { description: 'Only if the work is a child’s. First name only.' } },
        { name: 'contact', label: 'Their phone or email', type: 'text', admin: { description: 'To reach them if they change their mind.' } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'mayShow',
          label: 'What they agreed to show',
          type: 'select',
          required: true,
          options: [
            { value: 'work', label: 'The work only (no name, no face)' },
            { value: 'work-first-name', label: 'The work and a first name' },
            { value: 'face', label: 'The work, a first name and a photo with a face' },
          ],
        },
        {
          name: 'where',
          label: 'Where it may appear',
          type: 'select',
          required: true,
          options: [
            { value: 'website', label: 'This website' },
            { value: 'social', label: 'Social media' },
            { value: 'both', label: 'Both' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'givenOn', label: 'Given on', type: 'date', required: true },
        {
          name: 'howGiven',
          label: 'How it was given',
          type: 'select',
          required: true,
          options: [
            { value: 'signed-form', label: 'Signed form' },
            { value: 'whatsapp', label: 'WhatsApp message' },
            { value: 'email', label: 'Email' },
            { value: 'online-form', label: 'Online form' },
          ],
        },
      ],
    },
    {
      name: 'evidenceNote',
      label: 'Where the evidence is kept',
      type: 'textarea',
      admin: { description: 'e.g. "WhatsApp chat with Priya, 12 Nov 2026" or "signed form in the green file". Uploading a copy comes once private storage is set up.' },
    },
    {
      name: 'withdrawnOn',
      label: 'Withdrawn on',
      type: 'date',
      admin: { description: 'Fill this the day they ask to stop. Every testimonial using this record is taken off the site at once.' },
    },
  ],
}
