import { expect, test } from '@playwright/test'

/**
 * Smoke tests for a seeded site. Run with `npm run test:e2e` while the dev
 * server is running, or point E2E_BASE_URL at a deployment.
 */

test('homepage shows a lead story and the stack map', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.story--lead h3 a')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Explore the stack' })).toBeVisible()
})

test('primary navigation reaches every section', async ({ page }) => {
  await page.goto('/')
  for (const label of ['News', 'Martech', 'Demand Generation', 'Marketing Automation', 'ABM and Intent', 'AI and Analytics', 'Research and Guides', 'Software Comparisons']) {
    const link = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: label, exact: true })
    await expect(link).toHaveAttribute('href', /^\//)
  }
})

test('an article shows byline, dates, disclosures and sources structure', async ({ page }) => {
  await page.goto('/martech/martech-stack-sprawl')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('martech stacks sprawl')
  await expect(page.locator('.byline')).toContainText('MartechMatics Editorial')
  await expect(page.locator('time').first()).toHaveAttribute('datetime', /\d{4}-\d{2}-\d{2}T/)
  await expect(page.getByText('How this was produced')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible()
})

test('search finds glossary terms and articles', async ({ page }) => {
  await page.goto('/search?q=intent')
  await expect(page.locator('.result').first()).toBeVisible()
})

test('empty topic hubs return 404', async ({ page }) => {
  const response = await page.goto('/topics/b2b-advertising')
  expect(response?.status()).toBe(404)
})

test('newsletter form validates email', async ({ page }) => {
  await page.goto('/newsletter')
  const form = page.locator('main form.newsletter-form').first()
  await form.locator('input[type=email]').fill('not-an-email')
  await form.getByRole('button', { name: 'Subscribe' }).click()
  await expect(form.locator('.form-status')).toContainText('valid email')
})
