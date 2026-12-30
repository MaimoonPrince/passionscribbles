import type { Field, FieldAccess, GlobalConfig } from 'payload'

import { homeRead, homeUpdate } from '@/access/home'
import { hasRole } from '@/access/users'
import { validateReviewLink, validateSiteLink } from '@/lib/home'

type Staff = Parameters<typeof hasRole>[0]
const ownerOnly: FieldAccess = ({ req: { user } }) => hasRole(user as Staff, 'owner')

// One hero column (D-055): pictures marked as Maimoon's own or a student's. A student's picture shows
// only once the owner links a website consent record (D-042, D-057); until then the site hides it.
const heroColumn = (name: string, label: string, labels: { label: string; value: string }[]): Field => ({
  name,
  label,
  type: 'array',
  maxRows: 16,
  admin: {
    description:
      '3:4 (tall), 900 × 1200 px, WebP or JPG; crop out a child’s name unless the consent covers it. At least 4 that may be shown, or the column keeps its placeholders. Uploads appear on the live site only after file storage is set up.',
  },
  fields: [
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    {
      type: 'row',
      fields: [
        { name: 'label', type: 'select', required: true, options: labels },
        {
          name: 'owner',
          label: 'Whose work',
          type: 'select',
          required: true,
          defaultValue: 'own',
          options: [
            { label: "Maimoon's own work", value: 'own' },
            { label: "A student's work", value: 'student' },
          ],
        },
      ],
    },
    {
      name: 'consent',
      label: 'Consent record (a student’s work only)',
      type: 'relationship',
      relationTo: 'consent-records',
      access: { read: ownerOnly, create: ownerOnly, update: ownerOnly },
      admin: { description: 'Owner only. Without it, a student’s picture is hidden on the site.' },
    },
    { name: 'alt', label: 'Short description for screen readers', type: 'text', localized: true, admin: { description: 'e.g. "Neat cursive page, Grade 3". Empty is fine.' } },
  ],
})

// The home page words and pictures (docs/05 section 6.2; docs/06 steps 8 and 9; founder form F).
// Anything left empty shows a marked placeholder, or the section is hidden where the brief says so.
export const Home: GlobalConfig = {
  slug: 'home',
  label: 'Home page',
  access: { read: homeRead, update: homeUpdate },
  fields: [
    {
      type: 'collapsible',
      label: 'Hero columns (moving pictures beside the lettering)',
      fields: [
        heroColumn('heroHandwriting', 'Left column: handwriting', [
          { label: 'Before', value: 'before' },
          { label: 'After', value: 'after' },
          { label: 'Handwriting', value: 'handwriting' },
        ]),
        heroColumn('heroDrawings', 'Right column: drawings', [{ label: 'Drawing', value: 'drawing' }]),
      ],
    },
    {
      name: 'reviewSummary',
      label: 'Review stars (shown only when both numbers are filled)',
      type: 'group',
      admin: { description: 'Copy these from your Google Business profile. Never estimate them.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'average', label: 'Average rating', type: 'number', min: 1, max: 5, admin: { step: 0.1, description: 'e.g. 4.9' } },
            { name: 'count', label: 'Number of reviews', type: 'number', min: 1, admin: { step: 1, description: 'e.g. 120' } },
          ],
        },
        { name: 'link', label: 'Link to the reviews', type: 'text', validate: validateReviewLink, admin: { description: 'Your Google reviews page (https://…). Optional.' } },
      ],
    },
    {
      name: 'proofReel',
      label: 'Proof reel (no longer on the home page; move these to the hero columns)',
      type: 'array',
      maxRows: 30,
      admin: { description: 'At least 12 close-ups, 3:2, 960 × 660 px, each marked before or after. Fewer than 12 keeps the placeholders. Only with consent.' },
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        {
          name: 'kind',
          type: 'select',
          required: true,
          options: [
            { label: 'Before', value: 'before' },
            { label: 'After', value: 'after' },
          ],
        },
      ],
    },
    {
      name: 'promise',
      label: 'The promise paragraph',
      type: 'textarea',
      localized: true,
      admin: { description: 'About 45 words: why handwriting matters and how you teach it (form Q48).' },
    },
    {
      name: 'reasons',
      label: 'Three reasons (01, 02, 03)',
      type: 'array',
      maxRows: 3,
      admin: { description: 'One short line each (form Q49). Empty uses the three lines from the design brief.' },
      fields: [{ name: 'text', type: 'text', required: true, localized: true }],
    },
    {
      name: 'offer',
      label: 'Featured offer (hidden while the title is empty)',
      type: 'group',
      fields: [
        { name: 'title', type: 'text', localized: true },
        { name: 'line', type: 'text', localized: true },
        {
          name: 'facts',
          type: 'array',
          maxRows: 3,
          fields: [
            { name: 'value', type: 'text', required: true, admin: { description: 'A big number or short fact, e.g. "3"' } },
            { name: 'label', type: 'text', required: true, localized: true },
          ],
        },
        { name: 'buttonLabel', type: 'text', localized: true },
        { name: 'buttonLink', type: 'text', validate: validateSiteLink, admin: { description: 'e.g. /courses/phonics-launchpad' } },
      ],
    },
    {
      type: 'collapsible',
      label: "You'll learn from",
      fields: [
        { name: 'portrait', type: 'upload', relationTo: 'media', admin: { description: '4:5 (tall), 1200 × 1500 px, natural light, plain background.' } },
        { name: 'story', label: 'Your story', type: 'textarea', localized: true, admin: { description: 'About 60 words (form Q50).' } },
      ],
    },
    {
      name: 'perfectFor',
      label: 'Our classes are perfect for…',
      type: 'array',
      maxRows: 3,
      admin: { description: 'Empty uses the three headings from the design brief, without text.' },
      fields: [
        { name: 'heading', type: 'text', required: true, localized: true },
        { name: 'body', label: 'Two sentences', type: 'textarea', required: true, localized: true },
        { name: 'linkLabel', type: 'text', localized: true },
        { name: 'linkHref', type: 'text', validate: validateSiteLink },
      ],
    },
    {
      name: 'faq',
      label: 'Questions, answered',
      type: 'array',
      maxRows: 8,
      admin: { description: '6 to 8 questions parents always ask (form Q51).' },
      fields: [
        { name: 'question', type: 'text', required: true, localized: true },
        { name: 'answer', type: 'textarea', required: true, localized: true },
      ],
    },
    {
      name: 'freeSheet',
      label: 'Free practice sheet (PDF)',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Not in use yet: PDFs cannot be uploaded until private files are set up. The free-sheet section stays hidden until then.' },
    },
  ],
}
