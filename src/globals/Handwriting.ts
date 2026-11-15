import type { GlobalConfig } from 'payload'

import { handwritingRead, handwritingUpdate } from '@/access/handwriting'
import { validateRecordingField } from '@/lib/handwriting/storage'

// The name "Passion Scribbles" in Maimoon's own hand, recorded at /tools/handwriting (docs/05 4.1;
// docs/06 step 2). Stored as JSON in the database (D-023). Empty means the hero uses the placeholder.
export const Handwriting: GlobalConfig = {
  slug: 'handwriting',
  label: 'Handwriting',
  access: { read: handwritingRead, update: handwritingUpdate },
  admin: {
    description: 'Record the name at /tools/handwriting (log in first). Saving there fills this in; you never need to edit it here.',
  },
  fields: [
    {
      name: 'recording',
      type: 'json',
      validate: validateRecordingField,
      admin: { readOnly: true, description: 'Written by the recorder page. Under 40 KB.' },
    },
  ],
}
