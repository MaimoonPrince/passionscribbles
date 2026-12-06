import { render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LiteMotion } from '@/components/shell/lite-motion'
import { LITE_SCRIPT } from '@/lib/lite'

const reduced = (matches: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') && matches, media: q }))

describe('LiteMotion (D-024)', () => {
  beforeEach(() => reduced(false))
  afterEach(() => {
    delete document.documentElement.dataset.motion
    vi.unstubAllGlobals()
  })

  it('puts the Lite script in the server HTML, so it runs before first paint', () => {
    expect(renderToString(<LiteMotion />)).toContain(LITE_SCRIPT)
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
