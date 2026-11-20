// Rules for the Home entry in admin. Buttons on the home page may only point at pages on this site.
export const validateSiteLink = (v: string | null | undefined): true | string =>
  !v || /^\/(?!\/)[a-z0-9\-/]*$/i.test(v) ? true : 'A page on this site, starting with /, e.g. /workbooks'
