import { describe, expect, it } from 'vitest'

import { LITE_SCRIPT, shouldUseLite, type Signals } from '@/lib/lite'

const phone: Signals = { override: null, reducedMotion: false, saveData: false, deviceMemory: 8, cores: 8, touch: true }

describe('shouldUseLite (docs/05 section 4.5)', () => {
  it('is off on a capable device', () => {
    expect(shouldUseLite(phone)).toBe(false)
  })

  it.each<[string, Partial<Signals>]>([
    ['reduced motion', { reducedMotion: true }],
    ['Save-Data', { saveData: true }],
    ['2 GB of memory or less', { deviceMemory: 2 }],
    ['4 cores or fewer on a touch device', { cores: 4 }],
  ])('is on with %s', (_name, change) => {
    expect(shouldUseLite({ ...phone, ...change })).toBe(true)
  })

  it('does not count 4 cores on a desktop without touch', () => {
    expect(shouldUseLite({ ...phone, cores: 4, touch: false })).toBe(false)
  })

  it('treats unknown memory as fine (Safari and Firefox do not report it)', () => {
    expect(shouldUseLite({ ...phone, deviceMemory: null })).toBe(false)
  })

  it('obeys ?lite=1 and ?lite=0 over everything else', () => {
    expect(shouldUseLite({ ...phone, override: '1' })).toBe(true)
    expect(shouldUseLite({ ...phone, reducedMotion: true, override: '0' })).toBe(false)
  })
})

// The head script must reach the same answer as shouldUseLite. Run it against a fake browser.
function runScript(s: Signals) {
  const root = { dataset: {} as Record<string, string> }
  const fakeWindow = {
    location: { search: s.override === null ? '' : `?lite=${s.override}` },
    matchMedia: (q: string) => ({ matches: q.includes('reduce') ? s.reducedMotion : false }),
  }
  const fakeNavigator = {
    connection: { saveData: s.saveData },
    deviceMemory: s.deviceMemory ?? undefined,
    hardwareConcurrency: s.cores,
    maxTouchPoints: s.touch ? 5 : 0,
  }
  new Function('window', 'navigator', 'document', LITE_SCRIPT)(fakeWindow, fakeNavigator, { documentElement: root })
  return root.dataset.motion
}

describe('LITE_SCRIPT (runs in <head> before first paint, D-024)', () => {
  it.each<[string, Partial<Signals>]>([
    ['capable phone', {}],
    ['reduced motion', { reducedMotion: true }],
    ['Save-Data', { saveData: true }],
    ['low memory', { deviceMemory: 1 }],
    ['low-power touch', { cores: 2 }],
    ['desktop, 4 cores, no touch', { cores: 4, touch: false }],
    ['forced lite', { override: '1' }],
    ['forced full', { override: '0', saveData: true }],
  ])('agrees with shouldUseLite for a %s', (_name, change) => {
    const s = { ...phone, ...change }
    expect(runScript(s)).toBe(shouldUseLite(s) ? 'lite' : 'full')
  })

  it('stays tiny', () => {
    expect(LITE_SCRIPT.length).toBeLessThan(600)
  })
})
