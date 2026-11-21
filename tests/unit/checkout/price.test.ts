import { describe, expect, it, vi } from 'vitest'

import { handleQuote, MAX_TOTAL_PAISE, quoteBag, type CatalogueVariant, type VariantLookup } from '@/lib/checkout/price'

// What the database knows. The browser never gets a say in these numbers.
// (Unpublished products never come back from the lookup: it reads with visitor access.)
const all: Record<string, CatalogueVariant> = {
  hc1: { productId: 11, productTitle: 'English Handwriting Workbook', label: 'Hard copy', format: 'hardcopy', style: 'slanting', pricePaise: 180000, outOfStock: false },
  pdf1: { productId: 12, productTitle: 'Kids Handwriting Workbook', label: 'PDF', format: 'pdf', style: null, pricePaise: 129900, outOfStock: false },
  gone: { productId: 13, productTitle: 'Old Workbook', label: 'Hard copy', format: 'hardcopy', style: null, pricePaise: 50000, outOfStock: true },
  big: { productId: 14, productTitle: 'Big Kit', label: 'Hard copy', format: 'hardcopy', style: null, pricePaise: 10_000_000, outOfStock: false },
}
const lookupFrom = (table: Record<string, CatalogueVariant>): VariantLookup =>
  vi.fn(async (ids: string[]) => new Map(ids.filter((id) => id in table).map((id) => [id, table[id]])))
const catalogue = lookupFrom(all)
const shipping = { indiaPaise: 18000 }

const hc1Line = { variantId: 'hc1', productId: 11, title: 'English Handwriting Workbook', label: 'Hard copy', format: 'hardcopy', style: 'slanting' }
const pdf1Line = { variantId: 'pdf1', productId: 12, title: 'Kids Handwriting Workbook', label: 'PDF', format: 'pdf', style: null }

describe('quoteBag: the server decides every amount', () => {
  it('prices a bag from the database and adds India shipping once for the hard copy', async () => {
    const res = await quoteBag([{ variantId: 'hc1', quantity: 2 }, { variantId: 'pdf1', quantity: 1 }], catalogue, shipping)
    expect(res).toEqual({
      ok: true,
      quote: {
        currency: 'INR',
        lines: [
          { ...hc1Line, quantity: 2, unitPaise: 180000, linePaise: 360000 },
          { ...pdf1Line, quantity: 1, unitPaise: 129900, linePaise: 129900 },
        ],
        subtotalPaise: 489900,
        shippingPaise: 18000,
        totalPaise: 507900,
      },
    })
  })

  it('charges no shipping on a PDF-only bag', async () => {
    const res = await quoteBag([{ variantId: 'pdf1', quantity: 1 }], catalogue, shipping)
    expect(res).toMatchObject({ ok: true, quote: { subtotalPaise: 129900, shippingPaise: 0, totalPaise: 129900 } })
  })

  it('charges shipping once per order, however many hard copies', async () => {
    const res = await quoteBag([{ variantId: 'hc1', quantity: 5 }], catalogue, shipping)
    expect(res).toMatchObject({ ok: true, quote: { shippingPaise: 18000, totalPaise: 918000 } })
  })

  it('uses the shipping charge from Settings, whatever it is', async () => {
    const res = await quoteBag([{ variantId: 'hc1', quantity: 1 }], catalogue, { indiaPaise: 0 })
    expect(res).toMatchObject({ ok: true, quote: { shippingPaise: 0, totalPaise: 180000 } })
  })

  it('refuses an out-of-stock workbook', async () => {
    expect(await quoteBag([{ variantId: 'gone', quantity: 1 }], catalogue, shipping)).toEqual({ ok: false, error: 'out_of_stock' })
  })

  it('refuses an item the database does not know (or an unpublished one)', async () => {
    expect(await quoteBag([{ variantId: 'nope', quantity: 1 }], catalogue, shipping)).toEqual({ ok: false, error: 'unknown_item' })
  })

  it('refuses more than one copy of a PDF', async () => {
    expect(await quoteBag([{ variantId: 'pdf1', quantity: 2 }], catalogue, shipping)).toEqual({ ok: false, error: 'pdf_quantity' })
  })

  it(`refuses a total above the safe limit (${MAX_TOTAL_PAISE} paise)`, async () => {
    expect(await quoteBag([{ variantId: 'big', quantity: 6 }], catalogue, shipping)).toEqual({ ok: false, error: 'too_large' })
  })

  it('refuses to work with a price or shipping charge that is not whole paise (a data error, never rounded)', async () => {
    const bad = lookupFrom({ hc1: { ...all.hc1, pricePaise: 1800.5 } })
    await expect(quoteBag([{ variantId: 'hc1', quantity: 1 }], bad, shipping)).rejects.toThrow(/whole paise/)
    await expect(quoteBag([{ variantId: 'hc1', quantity: 1 }], catalogue, { indiaPaise: 180.5 })).rejects.toThrow(/whole paise/)
  })

  it('every amount it returns is a whole number', async () => {
    const res = await quoteBag([{ variantId: 'hc1', quantity: 3 }, { variantId: 'pdf1', quantity: 1 }], catalogue, shipping)
    if (!res.ok) throw new Error('expected a quote')
    const q = res.quote
    for (const n of [q.subtotalPaise, q.shippingPaise, q.totalPaise, ...q.lines.flatMap((l) => [l.unitPaise, l.linePaise])]) {
      expect(Number.isSafeInteger(n)).toBe(true)
    }
  })
})

describe('handleQuote: the request the browser sends', () => {
  it('answers 200 with the quote', async () => {
    const res = await handleQuote({ items: [{ variantId: 'pdf1', quantity: 1 }] }, catalogue, shipping)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ currency: 'INR', totalPaise: 129900 })
  })

  it('ignores any price, total, shipping or discount the browser sends', async () => {
    const tampered = {
      items: [{ variantId: 'hc1', quantity: 1, pricePaise: 100, unitPaise: 1, price: 1 }],
      totalPaise: 1,
      subtotalPaise: 1,
      shippingPaise: 0,
      discount: 99,
      currency: 'USD',
    }
    const res = await handleQuote(tampered, catalogue, shipping)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      currency: 'INR',
      subtotalPaise: 180000,
      shippingPaise: 18000,
      totalPaise: 198000,
      lines: [{ unitPaise: 180000, linePaise: 180000 }],
    })
  })

  it.each([
    ['unknown item', { items: [{ variantId: 'nope', quantity: 1 }] }, 'unknown_item'],
    ['two PDFs', { items: [{ variantId: 'pdf1', quantity: 2 }] }, 'pdf_quantity'],
    ['out of stock', { items: [{ variantId: 'gone', quantity: 1 }] }, 'out_of_stock'],
  ])('answers 422 for %s', async (_name, body, error) => {
    expect(await handleQuote(body, catalogue, shipping)).toEqual({ status: 422, body: { error } })
  })

  it('refuses the same item listed twice', async () => {
    const res = await handleQuote({ items: [{ variantId: 'hc1', quantity: 1 }, { variantId: 'hc1', quantity: 1 }] }, catalogue, shipping)
    expect(res).toEqual({ status: 400, body: { error: 'invalid_request' } })
  })

  it.each([
    ['no body', undefined],
    ['not an object', 'hello'],
    ['empty cart', { items: [] }],
    ['zero quantity', { items: [{ variantId: 'hc1', quantity: 0 }] }],
    ['too many of one item', { items: [{ variantId: 'hc1', quantity: 11 }] }],
    ['fractional quantity', { items: [{ variantId: 'hc1', quantity: 1.5 }] }],
    ['quantity as text', { items: [{ variantId: 'hc1', quantity: '2' }] }],
    ['missing variant id', { items: [{ quantity: 1 }] }],
    ['absurdly long id', { items: [{ variantId: 'x'.repeat(65), quantity: 1 }] }],
    ['too many lines', { items: Array.from({ length: 21 }, (_, i) => ({ variantId: `v${i}`, quantity: 1 })) }],
  ])('refuses a malformed request (%s) without echoing it back', async (_name, body) => {
    const res = await handleQuote(body, catalogue, shipping)
    expect(res).toEqual({ status: 400, body: { error: 'invalid_request' } })
  })
})
