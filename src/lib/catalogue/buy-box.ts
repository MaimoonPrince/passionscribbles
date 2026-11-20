import type { Copy } from '@/content/copy'
import type { Locale } from '@/lib/i18n'

import { seatsLeft } from './batches'
import { formatBatchDate } from './card'

// Rules for the sticky buy box (docs/05 section 7.3), pure and unit-tested.

export type Format = 'hardcopy' | 'pdf'
export type Style = 'straight' | 'slanting' | 'both'
export type Variant = { id: string; format: Format; style?: Style | null; pricePaise: number }

const FORMAT_ORDER: Format[] = ['hardcopy', 'pdf']
const STYLE_ORDER: Style[] = ['straight', 'slanting', 'both']

export const formatsOf = (variants: Variant[]) => FORMAT_ORDER.filter((f) => variants.some((v) => v.format === f))

export const stylesFor = (variants: Variant[], format: Format) =>
  STYLE_ORDER.filter((s) => variants.some((v) => v.format === format && v.style === s))

export function pickVariant(variants: Variant[], format: Format, style: Style | null): Variant | undefined {
  const ofFormat = variants.filter((v) => v.format === format)
  return ofFormat.find((v) => (v.style ?? null) === style) ?? ofFormat[0]
}

export function defaultChoice(variants: Variant[]): { format: Format; style: Style | null } {
  const format = formatsOf(variants)[0] ?? 'hardcopy'
  return { format, style: stylesFor(variants, format)[0] ?? null }
}

type Day = keyof Copy['product']['days']
export type BatchInput = {
  id: number | string
  days: Day[]
  startTime: string
  endTime: string
  mode: 'online' | 'offline'
  startDate: string
  seatLimit: number
  seatsTaken?: number | null
}

const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')

export function batchRow(b: BatchInput, locale: Locale, copy: Copy) {
  const { left, full } = seatsLeft(b)
  const order: Day[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
  return {
    id: b.id,
    days: order.filter((d) => b.days.includes(d)).map((d) => copy.product.days[d]).join(' · '),
    time: `${b.startTime}–${b.endTime} ${copy.product.ist}`,
    mode: copy.card.modes[b.mode],
    starts: fill(copy.product.starts, { date: formatBatchDate(b.startDate, locale) }),
    seats: full ? copy.card.full : left === 1 ? copy.card.seatLeftOne : fill(copy.card.seatsLeft, { n: String(left) }),
    full,
  }
}
