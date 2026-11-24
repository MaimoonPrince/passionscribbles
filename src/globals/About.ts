import type { GlobalConfig } from 'payload'

import { homeRead, homeUpdate } from '@/access/home'

// The About page words (docs/05 6.3; docs/06 step 3; founder form F; plan R7). Her portrait and short
// story live in admin → Home page ("You'll learn from") and are reused here, so nothing is entered twice.
export const About: GlobalConfig = {
  slug: 'about',
  label: 'About page',
  access: { read: homeRead, update: homeUpdate },
  fields: [
    {
      name: 'story',
      label: 'Her story',
      type: 'richText',
      localized: true,
      admin: { description: 'The longer story, in her words (form Q50). The portrait and the short version are in Home page → You’ll learn from.' },
    },
    {
      name: 'brands',
      label: 'The three brands, one line each',
      type: 'group',
      fields: [
        { name: 'passionScribbles', label: 'Passion Scribbles', type: 'text', localized: true },
        { name: 'mpTutoringAcademy', label: 'MP Tutoring Academy', type: 'text', localized: true },
        { name: 'modernKannamma', label: 'Modern Kannamma', type: 'text', localized: true },
      ],
    },
  ],
}
