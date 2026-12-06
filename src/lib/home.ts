// Rules for the Home entry in admin. Buttons on the home page may only point at pages on this site.
export const validateSiteLink = (v: string | null | undefined): true | string =>
  !v || /^\/(?!\/)[a-z0-9\-/]*$/i.test(v) ? true : 'A page on this site, starting with /, e.g. /workbooks'

// Links to reviews (D-056): only Google's own review pages, over https.
export const validateReviewLink = (v: string | null | undefined): true | string => {
  if (!v) return true
  try {
    const u = new URL(v)
    const reviewHost = ['g.page', 'maps.app.goo.gl', 'maps.google.com'].includes(u.hostname)
    const googleMaps = ['google.com', 'www.google.com'].includes(u.hostname) && u.pathname.startsWith('/maps')
    if (u.protocol === 'https:' && (reviewHost || googleMaps)) return true
  } catch {
    // not a URL at all
  }
  return 'A Google reviews link starting with https://, e.g. https://g.page/r/…'
}

// A review's stars: a whole number from 1 to 5, or none.
export const validateStars = (v: number | null | undefined): true | string =>
  v == null || (Number.isInteger(v) && v >= 1 && v <= 5) ? true : 'A whole number from 1 to 5'

// The star badge over the reviews (D-056): shown only when the owner has typed in both a real average
// (1 to 5) and a real count of reviews. Nothing is ever worked out or made up here.
type Summary = { average?: number | null; count?: number | null; link?: string | null } | null | undefined
export function reviewBadge(s: Summary): { average: number; count: number; link: string | null } | null {
  if (!s || s.average == null || s.count == null) return null
  if (s.average < 1 || s.average > 5 || !Number.isInteger(s.count) || s.count < 1) return null
  return { average: s.average, count: s.count, link: s.link && validateReviewLink(s.link) === true ? s.link : null }
}

// Structured data for the home FAQ (search engines), only from the real questions in admin. Every "<"
// is escaped so an answer can never end the <script> it is placed in.
export function faqJsonLd(items: { question: string; answer: string }[]): string | null {
  if (!items.length) return null
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
  }
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
