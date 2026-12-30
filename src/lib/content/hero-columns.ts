import type { StaticImageData } from 'next/image'

import { toImage, toStudentImage } from '@/lib/catalogue/load-product'
import { columnPictureProblem } from '@/lib/content/consent'
import type { TestimonialDoc } from '@/lib/content/testimonials'

// The hero's moving columns (D-055, D-057), from admin → Home page. Maimoon's own pictures always show;
// a student's shows only with a website consent record that covers the work and was not withdrawn: the
// same rule as testimonials (D-042), checked here at read time. Shown fields are picked by name, so the
// consent record (a parent's name and contact) never reaches a page.

export type HeroItemDoc = {
  id?: string | null
  image?: unknown
  label: 'before' | 'after' | 'handwriting' | 'drawing'
  owner: 'own' | 'student'
  consent?: TestimonialDoc['consent']
  alt?: string | null
}

export type HeroItem = { id: string; url: string | StaticImageData; alt: string; label: HeroItemDoc['label']; byMaimoon: boolean }

// Below this many showable pictures a column shows Maimoon's own art instead (own-art.ts): a sparse column looks broken.
const MIN_SHOWN = 4

export function toColumnItem(item: HeroItemDoc): HeroItem | null {
  const img = (item.owner === 'own' ? toImage : toStudentImage)(item.image as never)
  if (!img) return null
  if (item.owner !== 'own' && columnPictureProblem(item)) return null
  // Marked a student's in the picture library: its file is closed to visitors, so it can't be shown as Maimoon's.
  if (item.owner === 'own' && (item.image as { whose?: string }).whose === 'student') return null
  return { id: item.id ?? img.url, url: img.url, alt: item.alt?.trim() || img.alt, label: item.label, byMaimoon: item.owner === 'own' }
}

export function heroColumn(items: HeroItemDoc[] | null | undefined): HeroItem[] {
  const shown = (items ?? []).flatMap((i) => toColumnItem(i) ?? [])
  return shown.length >= MIN_SHOWN ? shown : []
}
