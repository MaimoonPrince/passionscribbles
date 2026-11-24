// Cloudflare Turnstile (docs/05 section 10: free spam check for forms; plan R7). Its own script shows
// the widget; the server checks the token with Cloudflare's siteverify API through fetch. No package.
// Until both keys are set, forms that need it stay switched off.

type Env = { TURNSTILE_SITE_KEY?: string; TURNSTILE_SECRET_KEY?: string; [name: string]: string | undefined }
type FetchFn = (url: string, init?: RequestInit) => Promise<Response>

export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js'

export function turnstileFromEnv(env: Env = process.env): { siteKey: string; secret: string } | null {
  const siteKey = env.TURNSTILE_SITE_KEY?.trim()
  const secret = env.TURNSTILE_SECRET_KEY?.trim()
  return siteKey && secret ? { siteKey, secret } : null
}

// True only when Cloudflare answers success: true. Any error counts as a failed check.
export async function verifyTurnstile(secret: string, token: string, ip: string, fetchFn: FetchFn = fetch): Promise<boolean> {
  try {
    const res = await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }).toString(),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return false
    const data = (await res.json()) as { success?: unknown }
    return data.success === true
  } catch {
    return false
  }
}
