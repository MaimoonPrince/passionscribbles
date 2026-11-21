// Email through Resend's REST API (docs/05 section 10: free tier, order emails only). No SDK.
// Until RESEND_API_KEY and EMAIL_FROM are set, emails are skipped and logged by subject only:
// logs never hold an email address.

export type Email = { to: string; subject: string; text: string }
export type Mailer = (email: Email) => Promise<void>
type Env = { RESEND_API_KEY?: string; EMAIL_FROM?: string; [name: string]: string | undefined }
type FetchFn = (url: string, init?: RequestInit) => Promise<Response>

export function resendMailer(env: Env = process.env, fetchFn: FetchFn = fetch, log: (m: string) => void = console.info): Mailer {
  const key = env.RESEND_API_KEY
  const from = env.EMAIL_FROM
  if (!key || !from) return async (email) => log(`[email] not configured, skipped: ${email.subject}`)

  return async (email) => {
    const res = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [email.to], subject: email.subject, text: email.text }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`email send failed (${res.status})`)
  }
}
