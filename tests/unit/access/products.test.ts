import { describe, expect, it } from 'vitest'

import { productsRead, productsWrite } from '@/access/products'

const req = (user: { id: number; role: 'owner' | 'editor' | 'fulfilment' } | null) => ({ req: { user } }) as never

describe('products access', () => {
  it('visitors see only published products', () => {
    expect(productsRead(req(null))).toEqual({ published: { equals: true } })
  })

  it('staff see every product, published or not', () => {
    expect(productsRead(req({ id: 1, role: 'owner' }))).toBe(true)
    expect(productsRead(req({ id: 2, role: 'editor' }))).toBe(true)
    expect(productsRead(req({ id: 3, role: 'fulfilment' }))).toBe(true)
  })

  it('owners and editors can add and change products', () => {
    expect(productsWrite(req({ id: 1, role: 'owner' }))).toBe(true)
    expect(productsWrite(req({ id: 2, role: 'editor' }))).toBe(true)
  })

  it('fulfilment staff and visitors cannot', () => {
    expect(productsWrite(req({ id: 3, role: 'fulfilment' }))).toBe(false)
    expect(productsWrite(req(null))).toBe(false)
  })
})
