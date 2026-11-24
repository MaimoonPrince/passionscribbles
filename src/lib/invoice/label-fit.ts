// Picks the TO label's type size so the name and address fit its fixed 88 × 76 mm box (docs/05 8.4).
// The courier sizes (name 16 pt, address 14 pt) are used whenever they fit; longer addresses step down.
// An estimate from character counts: Anek Latin runs about 0.58 em per character, with wrapping waste
// (checked against the real box in a browser, 24 Nov 2026). The CSS keeps the
// PIN, phone and order code at full size whatever this picks, and the e2e test measures the real box.

export type LabelSize = 'normal' | 'compact' | 'tight'

// Height left for the name and address once the caption, PIN, phone and order line are placed (mm).
const SPACE_MM = 34
const INNER_WIDTH_MM = 76 // 88 mm less 6 mm padding each side
const PT_MM = 0.3528

// name pt, address pt, and the line heights the stylesheet uses
const SIZES: Record<LabelSize, { name: number; addr: number }> = {
  normal: { name: 16, addr: 14 },
  compact: { name: 13, addr: 11 },
  tight: { name: 11, addr: 9 },
}

const lines = (text: string, pt: number) => Math.max(1, Math.ceil(text.length / Math.floor(INNER_WIDTH_MM / (pt * PT_MM * 0.58))))
const height = (to: { name: string; lines: string[] }, s: { name: number; addr: number }) =>
  lines(to.name, s.name) * s.name * PT_MM * 1.2 + to.lines.reduce((sum, l) => sum + lines(l, s.addr) * s.addr * PT_MM * 1.22, 0)

export function labelSize(to: { name: string; lines: string[] }): LabelSize {
  if (height(to, SIZES.normal) <= SPACE_MM) return 'normal'
  if (height(to, SIZES.compact) <= SPACE_MM) return 'compact'
  return 'tight'
}

// False when even the smallest size can't hold the whole address: the staff page then asks for that
// label to be written by hand (the PIN, phone and order line still print in full).
export const labelFits = (to: { name: string; lines: string[] }): boolean => height(to, SIZES.tight) <= SPACE_MM
