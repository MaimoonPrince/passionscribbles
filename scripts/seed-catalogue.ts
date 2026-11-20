// Sample catalogue for development: run with `pnpm payload run scripts/seed-catalogue.ts`.
// Only facts from the founder's flyers and poster (docs/02 section 21). Every price is unconfirmed.
// Anything unknown (ages, most page counts, descriptions, batches) stays empty; the site shows
// "[to confirm]" or hides it. Re-runnable: creates or updates by slug, never deletes.
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const rupees = (r: number) => r * 100

type Doc = Record<string, unknown> & { slug: string }

async function upsert(collection: 'products' | 'courses', data: Doc) {
  const found = await payload.find({ collection, where: { slug: { equals: data.slug } }, overrideAccess: true, limit: 1, depth: 0 })
  const doc = found.docs[0]
    ? await payload.update({ collection, id: found.docs[0].id, data, overrideAccess: true, locale: 'en' })
    : await payload.create({ collection, data: data as never, overrideAccess: true, locale: 'en' })
  console.log(`${found.docs[0] ? 'updated' : 'created'} ${collection}/${data.slug}`)
  return doc.id
}

const hardcopy = (sku: string, price: number, style?: string) => ({ label: `Hard copy${style ? ` (${style})` : ''}`, format: 'hardcopy', style, sku, pricePaise: rupees(price), confirmed: false })

const ids: Record<string, number | string> = {}
const workbooks: Doc[] = [
  { slug: 'english-handwriting-workbook', title: 'English Handwriting Workbook', language: ['english'], variants: [hardcopy('SAMPLE-EN-HW', 1800)] },
  { slug: 'tamil-handwriting-workbook', title: 'Tamil Handwriting Workbook', language: ['tamil'], variants: [hardcopy('SAMPLE-TA-HW', 1800)] },
  { slug: 'phonics-launchpad-workbook', title: 'Phonics Launchpad Workbook', language: ['english'], pages: 92, variants: [hardcopy('SAMPLE-PHONICS', 1599)] },
  {
    slug: 'kids-handwriting-and-hand-lettering-workbook',
    title: 'Kids Handwriting and Hand-Lettering Workbook',
    language: ['english'],
    badge: 'pdf',
    variants: [
      hardcopy('SAMPLE-KHL-BOTH', 1800, 'both'),
      hardcopy('SAMPLE-KHL-STRAIGHT', 1500, 'straight'),
      hardcopy('SAMPLE-KHL-SLANTING', 1500, 'slanting'),
      { label: 'PDF', format: 'pdf', sku: 'SAMPLE-KHL-PDF', pricePaise: rupees(1299), confirmed: false },
    ],
  },
  { slug: 'drawing-workbook', title: 'Drawing Workbook', variants: [hardcopy('SAMPLE-DRAWING', 1600)] },
  {
    slug: 'language-basics-workbook',
    title: 'Language Basics Workbook',
    language: ['english', 'tamil', 'maths', 'hindi'],
    variants: [hardcopy('SAMPLE-LANG-BASICS', 1600)],
  },
]
for (const w of workbooks) ids[w.slug] = await upsert('products', { ...w, published: true })

const course = (slug: string, title: string, fee: number, months: number, workbook: string, extra: Record<string, unknown> = {}): Doc => ({
  slug,
  title,
  published: true,
  feePaise: rupees(fee),
  billing: 'per-month',
  feeConfirmed: false,
  length: `${months} months`,
  classesPerWeek: 3,
  sessionMinutes: 90,
  requiredWorkbook: ids[workbook],
  ...extra,
})

await upsert('courses', course('handwriting-classes', 'Handwriting Classes', 2499, 3, 'english-handwriting-workbook', { mode: 'both' }))
await upsert('courses', course('language-and-academic-basics', 'Language & Academic Basics', 2299, 3, 'language-basics-workbook', { mode: 'both' }))
await upsert('courses', course('drawing-classes', 'Drawing Classes', 1499, 3, 'drawing-workbook', { mode: 'both' }))
await upsert(
  'courses',
  course('phonics-launchpad', 'Phonics Launchpad: English Basics', 2299, 2, 'phonics-launchpad-workbook', {
    learn: [
      { text: 'Letter sounds and CVC words' },
      { text: 'Blends, digraphs and long vowels' },
      { text: 'Sight words, sentences and punctuation' },
      { text: 'Fluency passages, dictation, story writing and a final assessment' },
    ],
  }),
)
await upsert(
  'courses',
  course('kids-handwriting-and-hand-lettering-workshop', 'Kids Handwriting and Hand-Lettering Workshop', 2499, 2, 'kids-handwriting-and-hand-lettering-workbook', { mode: 'both' }),
)
process.exit(0)
