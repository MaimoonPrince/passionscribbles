import { expect, test } from '@playwright/test'

import { e2eProduct } from './fixtures'

test('a visitor can open the shop and see a workbook price from the database', async ({ page }) => {
  await page.goto('/en')
  await expect(page).toHaveTitle(/Passion Scribbles/)

  await page.getByRole('link', { name: e2eProduct.title }).click()

  await expect(page).toHaveURL(`/en/shop/${e2eProduct.slug}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(e2eProduct.title)
  await expect(page.getByText('₹1,234')).toBeVisible()
})

test('an unknown workbook address shows not found', async ({ page }) => {
  const res = await page.goto('/en/shop/no-such-workbook')
  expect(res?.status()).toBe(404)
})
