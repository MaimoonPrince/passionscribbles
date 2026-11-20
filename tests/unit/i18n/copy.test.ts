import { describe, expect, it } from 'vitest'

import { getCopy } from '@/content/copy'
import { LOCALES } from '@/lib/i18n'

// Lists (e.g. the three reasons) are walked like objects, by index.
type Tree = { [key: string]: string | Tree }

const leaves = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [[prefix + k, v]] : leaves(v, `${prefix}${k}.`)))

describe('copy files', () => {
  const english = leaves(getCopy('en') as unknown as Tree)

  it.each(LOCALES)('%s has exactly the English keys, none empty', (locale) => {
    const entries = leaves(getCopy(locale) as unknown as Tree)
    expect(entries.map(([k]) => k).sort()).toEqual(english.map(([k]) => k).sort())
    for (const [key, value] of entries) expect(value.trim(), key).not.toBe('')
  })

  it('keeps brand names in English in every language', () => {
    for (const locale of LOCALES) {
      const { brands } = getCopy(locale)
      expect(brands).toEqual({ mpTutoringAcademy: 'MP Tutoring Academy', modernKannamma: 'Modern Kannamma' })
    }
  })
})
