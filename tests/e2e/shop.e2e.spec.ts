import { expect, test } from '@playwright/test'

import { e2eProduct } from './fixtures'

test('a visitor opens a workbook from the listing and sees its price from the database', async ({ page }) => {
  await page.goto('/en/workbooks')
  await expect(page).toHaveTitle(/Passion Scribbles/)

  await page.getByRole('link', { name: new RegExp(e2eProduct.title) }).click()

  // CI runs `pnpm dev`, so the first visit compiles the product page; give it longer than 5s.
  await expect(page).toHaveURL(`/en/workbooks/${e2eProduct.slug}`, { timeout: 20_000 })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(e2eProduct.title)
  // The price is in the buy box and in the phone bottom bar (hidden at desktop width): check the visible one.
  await expect(page.locator('aside').getByText('₹1,234').filter({ visible: true })).toBeVisible()
})

test('the listing tabs work with the keyboard (docs/05 section 7.1)', async ({ page }) => {
  await page.goto('/en/workbooks')
  const workbooks = page.getByRole('tab', { name: /Workbooks/ })
  const courses = page.getByRole('tab', { name: /Courses/ })
  await expect(workbooks).toHaveAttribute('aria-selected', 'true')

  await workbooks.focus()
  await page.keyboard.press('ArrowRight')
  await expect(courses).toHaveAttribute('aria-selected', 'true')
  await expect(courses).toBeFocused()
  await expect(page).toHaveURL('/en/courses')

  await page.keyboard.press('Home')
  await expect(workbooks).toHaveAttribute('aria-selected', 'true')
})

test('old /shop addresses redirect permanently to /workbooks', async ({ request }) => {
  const res = await request.get(`/en/shop/${e2eProduct.slug}`, { maxRedirects: 0 })
  expect(res.status()).toBe(308)
  expect(res.headers().location).toBe(`/en/workbooks/${e2eProduct.slug}`)
})

test('an unknown workbook address shows not found', async ({ page }) => {
  const res = await page.goto('/en/workbooks/no-such-workbook')
  expect(res?.status()).toBe(404)
})
