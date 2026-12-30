// The two themes (D-062): the visitor's choice from the header button, kept on this device only; until
// they choose, the device's own light or dark setting. <html data-theme> carries it for globals.css.

export type Theme = 'light' | 'dark'

export const THEME_KEY = 'ps-theme'

/** The theme to use now. Storage can be blocked (private browsing), so reading it may throw. */
export function currentTheme(): Theme {
  let saved: string | null = null
  try {
    saved = localStorage.getItem(THEME_KEY)
  } catch {}
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function chooseTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {}
}

// The same rule as currentTheme, run in <head> before first paint so the page never flashes the wrong
// theme (kept in step by tests/unit/lib/theme.test.ts).
export const THEME_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}if(t!=='light'&&t!=='dark')t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t})()`
