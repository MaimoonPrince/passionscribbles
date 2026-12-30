'use client'

import { useLayoutEffect, useSyncExternalStore } from 'react'

import { LITE_SCRIPT, shouldUseLite } from '@/lib/lite'
import { currentTheme, THEME_SCRIPT } from '@/lib/theme'

type Nav = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }

const noSubscribe = () => () => {}

// Lite or full motion (D-024) and the light or dark theme (D-062). In the server's HTML, two tiny scripts
// set <html data-motion> and <html data-theme> before first paint. When React instead builds the page in the browser (switching language remounts this layout),
// it would strip those attributes and cannot run a <script>, so it renders none and applies the same
// rules (shouldUseLite, currentTheme) before the page paints.
export function LiteMotion() {
  // true on the server and while hydrating its HTML; false when React builds the page in the browser.
  const fromServer = useSyncExternalStore(noSubscribe, () => false, () => true)

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme ??= currentTheme()
    if (root.dataset.motion) return
    const n = navigator as Nav
    const q = /[?&]lite=([01])/.exec(window.location.search)
    const lite = shouldUseLite({
      override: q ? q[1] : null,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      saveData: Boolean(n.connection?.saveData),
      deviceMemory: n.deviceMemory ?? null,
      cores: n.hardwareConcurrency || 8,
      touch: n.maxTouchPoints > 0,
    })
    root.dataset.motion = lite ? 'lite' : 'full'
  }, [])

  return fromServer ? <script dangerouslySetInnerHTML={{ __html: `${LITE_SCRIPT};${THEME_SCRIPT}` }} /> : null
}
