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
