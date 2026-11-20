import type { GlobalConfig } from 'payload'

import { homeRead, homeUpdate } from '@/access/home'
import { validateSiteLink } from '@/lib/home'

// The home page words and pictures (docs/05 section 6.2; docs/06 steps 8 and 9; founder form F).
// Anything left empty shows a marked placeholder, or the section is hidden where the brief says so.
export const Home: GlobalConfig = {
  slug: 'home',
  label: 'Home page',
  access: { read: homeRead, update: homeUpdate },
  fields: [
    {
      name: 'proofReel',
      label: 'Proof reel (student handwriting)',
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
      admin: { description: 'Empty uses the three headings from the design brief with [to confirm] text.' },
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
      admin: { description: 'A4 PDF. The free-sheet section appears on the home page only once this is uploaded.' },
    },
  ],
}
