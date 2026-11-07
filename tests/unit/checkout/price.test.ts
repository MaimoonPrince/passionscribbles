import { describe, expect, it, vi } from 'vitest'

import { handleCheckout, type VariantLookup } from '@/lib/checkout/price'

// What the database knows. The browser never gets a say in these numbers.
const catalogue: VariantLookup = vi.fn(async (ids: string[]) => {
  const all = {
    hc1: { productTitle: 'English Handwriting Workbook', label: 'Hard copy', format: 'hardcopy' as const, pricePaise: 180000 },
    pdf1: { productTitle: 'Kids Handwriting Workbook', label: 'PDF', format: 'pdf' as const, pricePaise: 129900 },
  }
  return new Map(ids.filter((id) => id in all).map((id) => [id, all[id as keyof typeof all]]))
})

describe('checkout pricing: the server decides every amount', () => {
  it('prices a cart from the database', async () => {
    const res = await handleCheckout({ items: [{ variantId: 'hc1', quantity: 2 }, { variantId: 'pdf1', quantity: 1 }] }, catalogue)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      currency: 'INR',
      lines: [
        { variantId: 'hc1', title: 'English Handwriting Workbook', label: 'Hard copy', quantity: 2, unitPaise: 180000, linePaise: 360000 },
        { variantId: 'pdf1', title: 'Kids Handwriting Workbook', label: 'PDF', quantity: 1, unitPaise: 129900, linePaise: 129900 },
      ],
      totalPaise: 489900,
    })
  })

  it('ignores any price, total or discount the browser sends', async () => {
    const tampered = {
      items: [{ variantId: 'hc1', quantity: 1, pricePaise: 100, unitPaise: 1, price: 1 }],
      totalPaise: 1,
      discount: 99,
    }
    const res = await handleCheckout(tampered, catalogue)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ totalPaise: 180000, lines: [{ unitPaise: 180000, linePaise: 180000 }] })
  })

  it('refuses an item the database does not know', async () => {
    const res = await handleCheckout({ items: [{ variantId: 'nope', quantity: 1 }] }, catalogue)
    expect(res).toEqual({ status: 422, body: { error: 'unknown_item' } })
  })

  it('refuses more than one copy of a PDF', async () => {
    const res = await handleCheckout({ items: [{ variantId: 'pdf1', quantity: 2 }] }, catalogue)
    expect(res).toEqual({ status: 422, body: { error: 'pdf_quantity' } })
  })

  it('refuses the same item listed twice', async () => {
    const res = await handleCheckout({ items: [{ variantId: 'hc1', quantity: 1 }, { variantId: 'hc1', quantity: 1 }] }, catalogue)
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
    const res = await handleCheckout(body, catalogue)
    expect(res).toEqual({ status: 400, body: { error: 'invalid_request' } })
  })
})
