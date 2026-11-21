import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BagContents } from '@/components/bag/bag-contents'
import { BagCount } from '@/components/bag/bag-count'
import { getCopy } from '@/content/copy'
import { readBag, writeBag } from '@/lib/bag/browser'

const copy = getCopy('en')
const words = { ...copy.bag, formats: copy.product.formats, styles: copy.card.styles }

// What the server would answer: the browser never works out a price itself.
const catalogue: Record<string, { title: string; format: 'hardcopy' | 'pdf'; unitPaise: number }> = {
  hc: { title: 'English Handwriting Workbook', format: 'hardcopy', unitPaise: 180000 },
  pdf: { title: 'Kids Workbook', format: 'pdf', unitPaise: 129900 },
}
function fakeServer() {
  return vi.fn(async (_url: string, init: RequestInit) => {
    const { items } = JSON.parse(String(init.body)) as { items: { variantId: string; quantity: number }[] }
    if (items.some((i) => !catalogue[i.variantId])) return new Response(JSON.stringify({ error: 'unknown_item' }), { status: 422 })
    const lines = items.map((i) => {
      const c = catalogue[i.variantId]
      return { variantId: i.variantId, productId: 1, title: c.title, label: '', format: c.format, style: null, quantity: i.quantity, unitPaise: c.unitPaise, linePaise: c.unitPaise * i.quantity }
    })
    const subtotalPaise = lines.reduce((s, l) => s + l.linePaise, 0)
    const shippingPaise = lines.some((l) => l.format === 'hardcopy') ? 18000 : 0
    return new Response(JSON.stringify({ currency: 'INR', lines, subtotalPaise, shippingPaise, totalPaise: subtotalPaise + shippingPaise }))
  })
}

beforeEach(() => {
  writeBag([])
  vi.stubGlobal('fetch', fakeServer())
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('BagCount', () => {
  it('shows the number of items in the bag and follows changes', async () => {
    writeBag([{ variantId: 'hc', quantity: 2 }, { variantId: 'pdf', quantity: 1 }])
    render(<BagCount label="items in your bag" />)
    expect(await screen.findByText('3')).toBeTruthy()
    act(() => writeBag([{ variantId: 'pdf', quantity: 1 }]))
    expect(await screen.findByText('1')).toBeTruthy()
  })
})

describe('BagContents', () => {
  it('shows each line, shipping and the total, all as the server priced them', async () => {
    writeBag([{ variantId: 'hc', quantity: 2 }, { variantId: 'pdf', quantity: 1 }])
    render(<BagContents lang="en" words={words} />)
    expect(await screen.findByText('English Handwriting Workbook')).toBeTruthy()
    expect(screen.getByText('Kids Workbook')).toBeTruthy()
    expect(screen.getByText('₹3,600')).toBeTruthy()
    expect(screen.getByText('₹180')).toBeTruthy()
    expect(screen.getByText('₹4,899')).toBeTruthy()
    expect(screen.getByRole('link', { name: words.checkout }).getAttribute('href')).toBe('/en/checkout')
  })

  it('changes a hard copy quantity with the steppers; a PDF has none', async () => {
    writeBag([{ variantId: 'hc', quantity: 2 }, { variantId: 'pdf', quantity: 1 }])
    render(<BagContents lang="en" words={words} />)
    await screen.findByText('English Handwriting Workbook')
    expect(screen.getAllByRole('button', { name: new RegExp(words.increase) })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: new RegExp(words.increase) }))
    await waitFor(() => expect(readBag()).toEqual([{ variantId: 'hc', quantity: 3 }, { variantId: 'pdf', quantity: 1 }]))
    expect(await screen.findByText('₹5,400')).toBeTruthy()
  })

  it('removes a line', async () => {
    writeBag([{ variantId: 'hc', quantity: 1 }, { variantId: 'pdf', quantity: 1 }])
    render(<BagContents lang="en" words={words} />)
    await screen.findByText('Kids Workbook')
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`${words.remove}.*Kids Workbook`) }))
    await waitFor(() => expect(readBag()).toEqual([{ variantId: 'hc', quantity: 1 }]))
  })

  it('takes out items that are no longer sold, and says so', async () => {
    writeBag([{ variantId: 'hc', quantity: 1 }, { variantId: 'gone', quantity: 1 }])
    render(<BagContents lang="en" words={words} />)
    expect(await screen.findByText(words.removed)).toBeTruthy()
    expect(readBag()).toEqual([{ variantId: 'hc', quantity: 1 }])
  })

  it('says the bag is empty, with a way back to the workbooks', async () => {
    render(<BagContents lang="en" words={words} />)
    expect(await screen.findByText(words.empty)).toBeTruthy()
    expect(screen.getByRole('link', { name: words.browse }).getAttribute('href')).toBe('/en/workbooks')
  })

  it('never sends an amount to the server, only ids and quantities', async () => {
    writeBag([{ variantId: 'hc', quantity: 1 }])
    render(<BagContents lang="en" words={words} />)
    await screen.findByText('English Handwriting Workbook')
    const [, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit]
    expect(JSON.parse(String(init.body))).toEqual({ items: [{ variantId: 'hc', quantity: 1 }] })
  })
})
