'use client'

import { Moon, Sun } from 'lucide-react'
import { useSyncExternalStore } from 'react'

import { chooseTheme } from '@/lib/theme'

const watch = (changed: () => void) => {
  const observer = new MutationObserver(changed)
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

// Light or dark, on every page (D-062). The icon follows <html data-theme> in CSS, so it is right from the
// first paint, before React wakes up.
export function ThemeSwitch({ label }: { label: string }) {
  const dark = useSyncExternalStore(watch, () => document.documentElement.dataset.theme === 'dark', () => false)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={label}
      title={label}
      onClick={() => chooseTheme(dark ? 'light' : 'dark')}
      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-pill border border-line bg-surface text-fg transition-[background-color,transform] duration-200 hover:bg-ground active:scale-[0.96]"
    >
      <Sun aria-hidden className="size-5 dark:hidden" />
      <Moon aria-hidden className="hidden size-5 dark:block" />
    </button>
  )
}
