import { describe, expect, it, vi } from 'vitest'

import { BAG_EVENT, readBag, writeBag } from '@/lib/bag/browser'

describe('the bag cookie in the browser', () => {
  it('writes and reads back the bag, and tells the page it changed', () => {
    const changed = vi.fn()
    window.addEventListener(BAG_EVENT, changed)
    writeBag([{ variantId: 'a', quantity: 2 }])
    expect(readBag()).toEqual([{ variantId: 'a', quantity: 2 }])
    expect(changed).toHaveBeenCalledTimes(1)
    window.removeEventListener(BAG_EVENT, changed)
  })

  it('stores only ids and quantities', () => {
    writeBag([{ variantId: 'a', quantity: 1 }])
    expect(decodeURIComponent(document.cookie)).toContain('ps_bag=[{"v":"a","q":1}]')
  })

  it('an empty bag removes the cookie', () => {
    writeBag([{ variantId: 'a', quantity: 1 }])
    writeBag([])
    expect(document.cookie).not.toContain('ps_bag=')
    expect(readBag()).toEqual([])
  })
})
