import { describe, expect, it } from 'vitest'

import { courseMeta, nextTabIndex, priceLabel, proofItems, splitBySubject, workbookMeta } from '@/lib/catalogue/card'
import { getCopy } from '@/content/copy'

const en = getCopy('en')
const ta = getCopy('ta')

describe('priceLabel (docs/05 section 7.2 item 6)', () => {
  it('shows one price when every format costs the same', () => {
    expect(priceLabel([180000], false, en)).toBe('₹1,800')
    expect(priceLabel([160000, 160000], false, en)).toBe('₹1,600')
  })

  it('shows "From" the lowest when formats differ', () => {
    expect(priceLabel([180000, 150000, 129900], false, en)).toBe('From ₹1,299')
  })

  it('says "Back soon" when out of stock', () => {
    expect(priceLabel([180000], true, en)).toBe('Back soon')
  })

  it('uses the page language', () => {
    expect(priceLabel([180000, 129900], false, ta)).toBe(`${ta.card.from} ₹1,299`)
  })
})

describe('proofItems: only real numbers, nothing in their place', () => {
  it('shows nothing when both are empty', () => {
    expect(proofItems({ ratingPercent: null, studentCount: null }, en)).toEqual([])
    expect(proofItems({}, en)).toEqual([])
  })

  it('shows only the one that exists', () => {
    expect(proofItems({ ratingPercent: 96, studentCount: null }, en)).toEqual(['96% rating'])
    expect(proofItems({ ratingPercent: null, studentCount: 1200 }, en)).toEqual(['1,200 students'])
  })

  it('never invents or rounds', () => {
    expect(proofItems({ ratingPercent: 0, studentCount: 0 }, en)).toEqual(['0% rating', '0 students'])
  })
})

describe('workbookMeta: the 2×2 grid', () => {
  it('lists only the facts that exist, never a marked or guessed one', () => {
    const meta = workbookMeta({ pages: 92, language: ['english'], style: null, ageRange: null }, en)
    expect(meta).toEqual([
      { icon: 'pages', text: '92 pages' },
      { icon: 'language', text: 'English' },
    ])
  })

  it('joins several languages and names styles in the page language', () => {
    const meta = workbookMeta({ pages: null, language: ['english', 'tamil'], style: 'both', ageRange: '5–8' }, ta)
    expect(meta.map((m) => m.icon)).toEqual(['language', 'style', 'ages'])
    expect(meta.map((m) => m.text)).toEqual([`${ta.card.languages.english}, ${ta.card.languages.tamil}`, ta.card.styles.both, '5–8'])
  })
})

describe('courseMeta', () => {
  const course = { classesPerWeek: 3, length: '3 months', mode: 'both' as const }

  it('shows classes and length, the teacher, the mode and the next batch with seats left', () => {
    const meta = courseMeta(course, { startDate: '2027-01-06', seatLimit: 12, seatsTaken: 8 }, 'en', en)
    expect(meta.map((m) => m.icon)).toEqual(['classes', 'teacher', 'mode', 'batch'])
    expect(meta[0].text).toBe('3 classes a week · 3 months')
    expect(meta[1].text).toBe('By Maimoon')
    expect(meta[2].text).toBe(en.card.modes.both)
    expect(meta[3].text).toBe('Next batch 6 Jan 2027 · 4 seats left')
  })

  it('leaves out the schedule and the mode until they are known', () => {
    expect(courseMeta({ classesPerWeek: null, length: ' ', mode: null }, null, 'en', en).map((m) => m.icon)).toEqual(['teacher', 'batch'])
  })

  it('says when the next batch is full, and when no batch is open yet', () => {
    expect(courseMeta(course, { startDate: '2027-01-06', seatLimit: 8, seatsTaken: 8 }, 'en', en)[3].text).toBe('Next batch 6 Jan 2027 · Full')
    expect(courseMeta(course, null, 'en', en)[3].text).toBe(en.card.noBatch)
  })
})

describe('nextTabIndex: arrow keys move between tabs (a proper tablist)', () => {
  it.each([
    ['ArrowRight', 0, 1],
    ['ArrowRight', 1, 0],
    ['ArrowLeft', 0, 1],
    ['Home', 1, 0],
    ['End', 0, 1],
  ])('%s from %i goes to %i', (key, from, to) => {
    expect(nextTabIndex(key, from, 2)).toBe(to)
  })

  it('ignores other keys', () => {
    expect(nextTabIndex('Enter', 0, 2)).toBeNull()
  })
})

describe('splitBySubject (D-052)', () => {
  it('puts drawing courses under Drawing and every other subject under Courses, keeping the order', () => {
    const list = [
      { id: 1, subject: 'handwriting' },
      { id: 2, subject: 'drawing' },
      { id: 3, subject: 'other' },
      { id: 4, subject: null }, // a course saved before the field existed
      { id: 5, subject: 'drawing' },
    ]
    const { courses, drawing } = splitBySubject(list)
    expect(courses.map((c) => c.id)).toEqual([1, 3, 4])
    expect(drawing.map((c) => c.id)).toEqual([2, 5])
  })
})
