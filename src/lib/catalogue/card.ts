import type { Copy } from '@/content/copy'
import type { Locale } from '@/lib/i18n'
import { formatInr } from '@/lib/money'

import { seatsLeft } from './batches'

// What a listing card shows (docs/05 section 7.2), kept pure so every rule is unit-tested.

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''))

const num = (n: number) => n.toLocaleString('en-IN')

export function priceLabel(prices: number[], outOfStock: boolean, copy: Copy): string {
  if (outOfStock) return copy.card.backSoon
  const low = Math.min(...prices)
  return prices.every((p) => p === low) ? formatInr(low) : `${copy.card.from} ${formatInr(low)}`
}

// The proof row: only numbers that exist. Null (or missing) hides the item; nothing takes its place.
export function proofItems(p: { ratingPercent?: number | null; studentCount?: number | null }, copy: Copy): string[] {
  const items: string[] = []
  if (p.ratingPercent != null) items.push(fill(copy.card.rating, { n: num(p.ratingPercent) }))
  if (p.studentCount != null) items.push(fill(copy.card.students, { n: num(p.studentCount) }))
  return items
}

export type MetaItem = { icon: 'pages' | 'language' | 'style' | 'ages' | 'classes' | 'teacher' | 'mode' | 'batch'; text: string }

type Lang = keyof Copy['card']['languages']
type Style = keyof Copy['card']['styles']
type Mode = keyof Copy['card']['modes']

// Only the facts that exist: an unknown one is left out, never marked or guessed (D-064).
export function workbookMeta(
  w: { pages?: number | null; language?: Lang[] | null; style?: Style | null; ageRange?: string | null },
  copy: Copy,
): MetaItem[] {
  const c = copy.card
  const items: MetaItem[] = []
  if (w.pages) items.push({ icon: 'pages', text: fill(c.pages, { n: w.pages }) })
  if (w.language?.length) items.push({ icon: 'language', text: w.language.map((l) => c.languages[l]).join(', ') })
  if (w.style) items.push({ icon: 'style', text: c.styles[w.style] })
  if (w.ageRange?.trim()) items.push({ icon: 'ages', text: w.ageRange })
  return items
}

export const formatBatchDate = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(`${locale}-IN`, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(iso))

export function courseMeta(
  course: { classesPerWeek?: number | null; length?: string | null; mode?: Mode | null },
  nextBatch: { startDate: string; seatLimit: number; seatsTaken?: number | null } | null,
  locale: Locale,
  copy: Copy,
): MetaItem[] {
  const c = copy.card
  const schedule = [course.classesPerWeek ? fill(c.classes, { n: course.classesPerWeek }) : null, course.length?.trim() || null].filter(Boolean)
  let batch = c.noBatch
  if (nextBatch) {
    const { left, full } = seatsLeft(nextBatch)
    const seats = full ? c.full : left === 1 ? c.seatLeftOne : fill(c.seatsLeft, { n: left })
    batch = fill(c.nextBatch, { date: formatBatchDate(nextBatch.startDate, locale), seats })
  }
  const items: MetaItem[] = []
  if (schedule.length) items.push({ icon: 'classes', text: schedule.join(' · ') })
  items.push({ icon: 'teacher', text: c.byTeacher })
  if (course.mode) items.push({ icon: 'mode', text: c.modes[course.mode] })
  items.push({ icon: 'batch', text: batch })
  return items
}

// Arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern). Other keys: null.
export function nextTabIndex(key: string, current: number, count: number): number | null {
  if (key === 'ArrowRight') return (current + 1) % count
  if (key === 'ArrowLeft') return (current - 1 + count) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}

/** Drawing courses go under the Drawing tab, every other subject under Courses (D-052). */
export function splitBySubject<T extends { subject?: string | null }>(courses: T[]): { courses: T[]; drawing: T[] } {
  return { courses: courses.filter((c) => c.subject !== 'drawing'), drawing: courses.filter((c) => c.subject === 'drawing') }
}
