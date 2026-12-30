import { expect, test } from '@playwright/test'

import { getCopy } from '../../src/content/copy'
import { e2ePrivacyTitle } from './fixtures'

// The content pages (docs/05 R7 "Done when"; plan R7 step 11): every page exists in English, Tamil and
// Hindi, English fallback text is marked lang="en", and the contact form stays off without Turnstile.
// CI only: the throwaway database has the English-only Privacy page from fixtures.ts.
test.skip(!process.env.CI, 'needs the CI database set up by fixtures.ts')

const PAGES = ['art-and-gifts', 'student-results', 'about', 'blog', 'contact', 'shipping', 'refunds', 'privacy', 'terms', 'mp-tutoring-academy', 'modern-kannamma']

for (const lang of ['en', 'ta', 'hi']) {
  test(`every content page answers in ${lang}, with <html lang="${lang}">`, async ({ request }) => {
    for (const page of PAGES) {
      const res = await request.get(`/${lang}/${page}`)
      expect(res.status(), `/${lang}/${page}`).toBe(200)
      expect(await res.text(), `/${lang}/${page}`).toContain(`<html lang="${lang}"`)
    }
  })
}

test('a policy written only in English shows on the Tamil page, marked lang="en"', async ({ page }) => {
  await page.goto('/ta/privacy')
  const h1 = page.getByRole('heading', { level: 1 })
  await expect(h1).toHaveText(e2ePrivacyTitle)
  await expect(h1).toHaveAttribute('lang', 'en')
  await expect(page.locator('.rich')).toHaveAttribute('lang', 'en')
  await expect(page.locator('.rich')).toContainText('E2E privacy text.')
})

test('an unpublished policy says the page is being written, never invented text', async ({ page }) => {
  await page.goto('/hi/refunds')
  await expect(page.getByText(getCopy('hi').policy.pending)).toBeVisible()
  await expect(page.getByText('[to confirm]')).toHaveCount(0)
})

test('without Turnstile keys the contact form is off, and the endpoint saves nothing', async ({ page, request }) => {
  await page.goto('/en/contact')
  await expect(page.getByRole('heading', { level: 1, name: 'Contact' })).toBeVisible()
  await expect(page.locator('.cf-turnstile')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Send' })).toHaveCount(0)
  const res = await request.post('/api/contact', {
    data: { kind: 'general', name: 'E2E Visitor', email: 'e2e-visitor@example.com', phone: '', message: 'Hello from the browser test.', language: 'en', turnstileToken: 'x', website: '' },
  })
  expect(res.status()).toBe(503)
})
