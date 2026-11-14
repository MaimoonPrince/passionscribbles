import { NextResponse, type NextRequest } from 'next/server'

import { isLocale, LOCALE_COOKIE, pickLocale } from '@/lib/i18n'

// "/" goes to the visitor's language (saved choice → browser language → English), and visiting
// any /en, /ta or /hi page saves that language as their choice. Runs only on those paths.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === '/') {
    const locale = pickLocale(request.cookies.get(LOCALE_COOKIE)?.value, request.headers.get('accept-language'))
    const url = request.nextUrl.clone()
    url.pathname = `/${locale}`
    const res = NextResponse.redirect(url, 307)
    res.headers.set('cache-control', 'private, no-store') // depends on the visitor, never cache
    return res
  }

  const res = NextResponse.next()
  const first = pathname.split('/')[1]
  if (isLocale(first) && request.cookies.get(LOCALE_COOKIE)?.value !== first) {
    res.cookies.set(LOCALE_COOKIE, first, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
    })
  }
  return res
}

export const config = {
  matcher: ['/', '/en/:path*', '/ta/:path*', '/hi/:path*'],
}
