import { describe, expect, it } from 'vitest'

import { noindexHeaders, orderPageHeaders, securityHeaders, vercelAppHost } from '@/lib/security-headers'

const get = (key: string) => securityHeaders.find((h) => h.key === key)?.value

describe('security headers', () => {
  it('forces HTTPS for two years, including subdomains', () => {
    expect(get('Strict-Transport-Security')).toBe('max-age=63072000; includeSubDomains')
  })

  it('stops other sites framing ours (clickjacking)', () => {
    expect(get('X-Frame-Options')).toBe('DENY')
    expect(get('Content-Security-Policy-Report-Only')).toContain("frame-ancestors 'none'")
  })

  it('blocks content-type guessing and limits referrer details', () => {
    expect(get('X-Content-Type-Options')).toBe('nosniff')
    expect(get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
  })

  it('turns off camera, microphone and location for every page', () => {
    expect(get('Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=(), browsing-topics=()')
  })

  it('starts the content security policy in report-only mode (enforced in phase 10)', () => {
    const csp = get('Content-Security-Policy-Report-Only') ?? ''
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'self'")
    expect(get('Content-Security-Policy')).toBeUndefined()
  })

  it('allows Razorpay Checkout: its script, its frames, its API and logging, and its images', () => {
    const csp = get('Content-Security-Policy-Report-Only') ?? ''
    const directive = (name: string) => csp.split('; ').find((d) => d.startsWith(`${name} `)) ?? ''
    expect(directive('script-src')).toContain('https://checkout.razorpay.com')
    expect(directive('frame-src')).toContain('https://api.razorpay.com')
    expect(directive('frame-src')).toContain('https://checkout.razorpay.com')
    expect(directive('connect-src')).toContain('https://api.razorpay.com')
    expect(directive('connect-src')).toContain('https://lumberjack.razorpay.com')
    expect(directive('img-src')).toContain('https://cdn.razorpay.com')
    expect(csp).not.toContain('*.razorpay.com')
  })

  it('allows Cloudflare Turnstile on the contact form: its script and its challenge frame, nothing wider', () => {
    const csp = get('Content-Security-Policy-Report-Only') ?? ''
    const directive = (name: string) => csp.split('; ').find((d) => d.startsWith(`${name} `)) ?? ''
    expect(directive('script-src')).toContain('https://challenges.cloudflare.com')
    expect(directive('frame-src')).toContain('https://challenges.cloudflare.com')
    expect(csp).not.toContain('*.cloudflare.com')
  })

  it('never allows eval outside local development', () => {
    expect(get('Content-Security-Policy-Report-Only')).not.toContain('unsafe-eval')
  })
})

describe('noindex before launch', () => {
  const matches = (host: string) => new RegExp(`^${vercelAppHost}$`).test(host)

  it('applies to the Vercel addresses', () => {
    expect(matches('passionscribbles-32f9.vercel.app')).toBe(true)
    expect(matches('passionscribbles-git-main-maimoonprince.vercel.app')).toBe(true)
  })

  it('never applies to the real domain', () => {
    expect(matches('passionscribbles.com')).toBe(false)
    expect(matches('www.passionscribbles.com')).toBe(false)
    expect(matches('vercel.app.passionscribbles.com')).toBe(false)
  })

  it('tells search engines not to index or follow', () => {
    expect(noindexHeaders).toEqual([{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }])
  })

  it('is not part of the headers every site gets', () => {
    expect(securityHeaders.some((h) => h.key === 'X-Robots-Tag')).toBe(false)
  })
})

describe('the private order page', () => {
  it('sends no referrer (its address holds the private token) and asks search engines to keep away', () => {
    expect(orderPageHeaders).toEqual([
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
    ])
  })
})
