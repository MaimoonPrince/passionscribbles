import { render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LiteMotion } from '@/components/shell/lite-motion'
import { LITE_SCRIPT } from '@/lib/lite'
import { THEME_SCRIPT } from '@/lib/theme'

const reduced = (matches: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') && matches, media: q }))

describe('LiteMotion (D-024)', () => {
  beforeEach(() => reduced(false))
  afterEach(() => {
    delete document.documentElement.dataset.motion
    delete document.documentElement.dataset.theme
    vi.unstubAllGlobals()
  })

  it('puts the Lite and theme scripts in the server HTML, so they run before first paint', () => {
    const html = renderToString(<LiteMotion />)
    expect(html).toContain(LITE_SCRIPT)
    expect(html).toContain(THEME_SCRIPT)
  })

  it('renders no script when React builds the page in the browser (no console error)', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { container } = render(<LiteMotion />)
    expect(container.querySelector('script')).toBeNull()
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  it('sets data-motion again after the browser rebuilt the page without it (e.g. switching language)', () => {
    render(<LiteMotion />)
    expect(document.documentElement.dataset.motion).toBe('full')
  })

  it('sets the chosen theme again after the browser rebuilt the page (D-062)', () => {
    vi.stubGlobal('localStorage', { getItem: () => 'dark' })
    render(<LiteMotion />)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('follows the same rule as the script: reduced motion means Lite', () => {
    reduced(true)
    render(<LiteMotion />)
    expect(document.documentElement.dataset.motion).toBe('lite')
  })

  it('leaves a value the script already set', () => {
    document.documentElement.dataset.motion = 'lite'
    render(<LiteMotion />)
    expect(document.documentElement.dataset.motion).toBe('lite')
  })
})
