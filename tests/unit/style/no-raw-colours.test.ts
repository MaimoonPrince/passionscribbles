import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

import { describe, expect, it } from 'vitest'

// Never list (docs/05, section 11; D-045): no colour outside the palette tokens, and no raw colour value
// outside globals.css. Components use token classes such as `bg-paper` or `text-ink`.
const ROOT = join(__dirname, '..', '..', '..', 'src')
const ALLOWED = new Set([
  join('app', '(frontend)', 'globals.css'), // the one home of the tokens
  join('app', '(payload)', 'custom.scss'), // Payload's own admin styles
  'payload-types.ts', // generated
  join('app', '(payload)', 'admin', 'importMap.js'), // generated
])
const RAW_COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/gi

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })
}

describe('colours come only from the tokens', () => {
  it('has no raw colour values outside globals.css', () => {
    const offenders = files(ROOT)
      .filter((f) => /\.(tsx?|css|scss|js|mjs)$/.test(f))
      .map((f) => relative(ROOT, f))
      .filter((f) => !ALLOWED.has(f.split('/').join(sep)))
      .flatMap((f) => {
        const text = readFileSync(join(ROOT, f), 'utf8')
          .replace(/\/\/.*$/gm, '') // ignore comments
          .replace(/\/\*[\s\S]*?\*\//g, '')
        const hits = text.match(RAW_COLOUR) ?? []
        // A bare "#" followed by hex digits can also be a URL fragment; only flag the colour-shaped ones.
        return hits.filter((h) => !/^#\d+$/.test(h) || h.length === 4 || h.length === 7).map((h) => `${f}: ${h}`)
      })
    expect(offenders).toEqual([])
  })

  it('defines exactly the redesign-v2 palette in globals.css', () => {
    const css = readFileSync(join(ROOT, 'app', '(frontend)', 'globals.css'), 'utf8')
    const hexes = [...css.matchAll(/--color-[a-z0-9-]+:\s*(#[0-9A-Fa-f]{6})/g)].map((m) => m[1].toUpperCase())
    expect(hexes.sort()).toEqual(
      ['#0E0B1F', '#1A1630', '#FFF7EC', '#FFFFFF', '#15120E', '#4A4339', '#FFC928', '#FF5A3C', '#2F5BFF', '#1FC79A', '#B9A6FF', '#FFD3C9'].sort(),
    )
  })
})
