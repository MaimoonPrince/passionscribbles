import type { Locale } from '@/lib/i18n'

import { en, type Copy } from './en'
import { hi } from './hi'
import { ta } from './ta'

export type { Copy }

const copies: Record<Locale, Copy> = { en, ta, hi }

export const getCopy = (locale: Locale): Copy => copies[locale]
