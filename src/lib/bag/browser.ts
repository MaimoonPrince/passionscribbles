import { BAG_COOKIE, parseBag, serialiseBag, type BagLine } from '@/lib/bag/cookie'

// Reading and writing the bag cookie in the browser. Every change fires BAG_EVENT so the header
// count and the drawer update without a reload.
export const BAG_EVENT = 'ps-bag-change'
export const BAG_OPEN_EVENT = 'ps-bag-open'

// Asks the bag drawer (in the page layout) to open, e.g. right after "Add to bag".
export const openBagDrawer = (): void => {
  window.dispatchEvent(new Event(BAG_OPEN_EVENT))
}
const THIRTY_DAYS = 60 * 60 * 24 * 30

export function readBag(): BagLine[] {
  const pair = document.cookie.split('; ').find((c) => c.startsWith(`${BAG_COOKIE}=`))
  return parseBag(pair?.slice(BAG_COOKIE.length + 1))
}

export function writeBag(lines: BagLine[]): void {
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  const life = lines.length ? THIRTY_DAYS : 0 // an empty bag removes the cookie
  document.cookie = `${BAG_COOKIE}=${serialiseBag(lines)}; Path=/; Max-Age=${life}; SameSite=Lax${secure}`
  window.dispatchEvent(new Event(BAG_EVENT))
}
