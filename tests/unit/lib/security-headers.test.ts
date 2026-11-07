import { describe, expect, it } from 'vitest'

import { securityHeaders } from '@/lib/security-headers'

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

  it('never allows eval outside local development', () => {
    expect(get('Content-Security-Policy-Report-Only')).not.toContain('unsafe-eval')
  })
})
