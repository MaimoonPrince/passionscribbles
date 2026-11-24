import type { Access, CollectionConfig } from 'payload'

import { hasRole } from '@/access/users'

type Staff = Parameters<typeof hasRole>[0]

// Permission to show a student's work, name or face (docs/02 section 14; docs/06 step 7; plan R7).
// It holds a parent's and a child's names and a contact, so only the owner can see or change it,
// in admin, the REST API and GraphQL alike. No testimonial is published without one.
export const consentOwnerOnly: Access = ({ req: { user } }) => hasRole(user as Staff, 'owner')

export const MAY_SHOW = ['work', 'work-first-name', 'face'] as const
export type MayShow = (typeof MAY_SHOW)[number]
export const WHERE = ['website', 'social', 'both'] as const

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
