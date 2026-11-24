// Sent with every response (see next.config.ts). Plan: docs/01, "Website hardening".
// The Content-Security-Policy is report-only for now: the browser logs what it would block,
// and we tighten and enforce it in phase 10 once Razorpay, PayPal, Turnstile and analytics are in.
// Razorpay Checkout (R5): its script, its popup frames, its API and logging calls, and its images.
// Cloudflare Turnstile on the contact form (R7): its script and its challenge frame.
const csp = [
  "default-src 'self'",
  // 'unsafe-eval' only in local development, where Next.js hot reload needs it. Never in production.
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://challenges.cloudflare.com${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://cdn.razorpay.com",
  "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com",
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://challenges.cloudflare.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

export const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Content-Security-Policy-Report-Only', value: csp },
]

// Until launch the site is only on *.vercel.app and still shows placeholders, so those addresses tell
// search engines not to index anything. The real domain never matches, so launch needs no switch.
// Next.js anchors `has` values (^…$).
export const vercelAppHost = '.*\.vercel\.app'
export const noindexHeaders = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]

// The private order page (/[lang]/order/<token>): its address is the key to the order, so it is never
// sent on as a referrer, and it is never indexed. Listed after securityHeaders, so it wins.
export const orderPageHeaders = [
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
]

// The staff print page (/[lang]/staff/orders/<id>/print) carries customers' names and addresses:
// the same rules as the private order page.
export const staffPageHeaders = orderPageHeaders
