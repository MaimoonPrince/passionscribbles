import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { chooseTheme, currentTheme, THEME_SCRIPT } from '@/lib/theme'

const device = (dark: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: dark && q.includes('dark') }))
const runScript = () => {
  new Function(THEME_SCRIPT)()
  return document.documentElement.dataset.theme
}

// A small stand-in: newer Node versions put their own empty localStorage in front of the test browser's.
const storage = (saved: string | null = null) =>
  vi.stubGlobal('localStorage', { getItem: () => saved, setItem: (_key: string, value: string) => void (saved = value) })

describe('light and dark theme (D-062)', () => {
  beforeEach(() => storage())
  afterEach(() => {
    vi.unstubAllGlobals()
    delete document.documentElement.dataset.theme
  })

  it.each([
    ['nothing chosen, light device', null, false, 'light'],
    ['nothing chosen, dark device', null, true, 'dark'],
    ['light chosen on a dark device', 'light', true, 'light'],
    ['dark chosen on a light device', 'dark', false, 'dark'],
    ['an unknown saved value', 'purple', false, 'light'],
  ])('with %s, the head script and currentTheme agree', (_name, saved, dark, expected) => {
    device(dark)
    storage(saved)
    expect(currentTheme()).toBe(expected)
    expect(runScript()).toBe(expected)
  })

  it('still works when the browser blocks storage', () => {
    device(true)
    const blocked = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    expect(currentTheme()).toBe('dark')
    expect(runScript()).toBe('dark')
    chooseTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('remembers the choice', () => {
    device(false)
    chooseTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(currentTheme()).toBe('dark')
  })

  it('has no colour rule that listens to the device behind the button\'s back', () => {
    const css = readFileSync(join(__dirname, '..', '..', '..', 'src', 'app', '(frontend)', 'globals.css'), 'utf8')
    expect(css).not.toContain('prefers-color-scheme')
  })
})
