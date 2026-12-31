// The bag lives in a cookie holding only variant IDs and quantities (docs/02 section 7; plan R5
// step 8). It is readable by the page so the header count needs no server call; prices always come
// from POST /api/bag/quote. The server re-checks everything at checkout with zod; this file runs on every
// page in the browser, so it checks by hand (zod alone was 90 KB there, D-070).

export const BAG_COOKIE = 'ps_bag'
export const BAG_MAX_LINES = 20
const MAX_QUANTITY = 10

export type BagLine = { variantId: string; quantity: number }

export function parseBag(raw: string | null | undefined): BagLine[] {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(decodeURIComponent(raw))
  } catch {
    return []
  }
  if (!Array.isArray(data)) return []

  const lines: BagLine[] = []
  for (const item of data) {
    const { v, q } = (item ?? {}) as { v?: unknown; q?: unknown }
    if (typeof v !== 'string' || !v || v.length > 64) continue
    if (typeof q !== 'number' || !Number.isInteger(q) || q < 1 || q > MAX_QUANTITY) continue
    if (lines.some((l) => l.variantId === v)) continue
    lines.push({ variantId: v, quantity: q })
    if (lines.length === BAG_MAX_LINES) break
  }
  return lines
}

export const serialiseBag = (lines: BagLine[]): string =>
  encodeURIComponent(JSON.stringify(lines.map((l) => ({ v: l.variantId, q: l.quantity }))))

export type AddResult = { ok: true; lines: BagLine[] } | { ok: false; error: 'full' }

export function addLine(lines: BagLine[], variantId: string, format: 'hardcopy' | 'pdf'): AddResult {
  const existing = lines.find((l) => l.variantId === variantId)
  if (existing) {
    // A PDF is always one copy; a hard copy stops at 10.
    const quantity = format === 'pdf' ? 1 : Math.min(existing.quantity + 1, MAX_QUANTITY)
    return { ok: true, lines: lines.map((l) => (l === existing ? { ...l, quantity } : l)) }
  }
  if (lines.length >= BAG_MAX_LINES) return { ok: false, error: 'full' }
  return { ok: true, lines: [...lines, { variantId, quantity: 1 }] }
}

export function setQuantity(lines: BagLine[], variantId: string, quantity: number): BagLine[] {
  if (quantity < 1) return removeLine(lines, variantId)
  const q = Math.min(Math.floor(quantity), MAX_QUANTITY)
  return lines.map((l) => (l.variantId === variantId ? { ...l, quantity: q } : l))
}

export const removeLine = (lines: BagLine[], variantId: string): BagLine[] => lines.filter((l) => l.variantId !== variantId)
