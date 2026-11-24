import config from '@payload-config'
import { getPayload } from 'payload'

import { adminCopy } from '@/content/copy/admin'
import { handleContact } from '@/lib/contact/handler'
import { resendMailer } from '@/lib/email'
import { siteUrlFor } from '@/lib/orders/notify'
import { clientIp, dbCounterStore, limit } from '@/lib/rate-limit'
import { turnstileFromEnv, verifyTurnstile } from '@/lib/turnstile'

export const dynamic = 'force-dynamic'

// POST /api/contact: the contact form (src/lib/contact/handler.ts). Not /api/enquiries, which is
// Payload's own API for the Enquiries collection.
export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    body = undefined // answered 400
  }

  const payload = await getPayload({ config })
  const ip = clientIp(request.headers)
  const keys = turnstileFromEnv()
  const w = adminCopy.email

  return handleContact(body, ip, {
    rateLimit: () => limit(dbCounterStore(payload), { name: 'contact', subject: ip, max: 5, windowSeconds: 3600, secret: process.env.PAYLOAD_SECRET ?? '' }),
    turnstile: keys ? (token, remoteIp) => verifyTurnstile(keys.secret, token, remoteIp) : null,
    save: (enquiry) => payload.create({ collection: 'enquiries', data: { ...enquiry, status: 'new' }, depth: 0, overrideAccess: true }),
    // The founder reads the message in admin; the email carries only the subject and a link.
    notify: async (id, kind) => {
      const settings = await payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true })
      if (!settings.orderAlertEmail) return
      await resendMailer()({
        to: settings.orderAlertEmail,
        subject: w.enquirySubject.replace('{kind}', w.enquiryKinds[kind]),
        text: [w.enquiryIntro, `${siteUrlFor(request)}/admin/collections/enquiries/${id}`].join('\n'),
      })
    },
  })
}
