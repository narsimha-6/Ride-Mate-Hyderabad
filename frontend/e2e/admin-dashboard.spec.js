import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

const require = createRequire(import.meta.url)
const { startTestContext } = require('../../backend/tests/helpers.js')
const User = require('../../backend/src/models/User')
const testPassword = 'RideMate-test-password-2026'

let testContext
let admin
let managedUser

test.beforeAll(async () => {
  testContext = await startTestContext()
  admin = await testContext.createUser('BrowserAdmin')
  managedUser = await testContext.createUser('BrowserManaged')
  await User.findByIdAndUpdate(admin.id, { $set: { role: 'admin' } })
})

test.afterAll(async () => {
  if (testContext) await testContext.close()
})

test('administrator can search and reversibly deactivate user accounts', async ({ browser }) => {
  const browserContext = await browser.newContext()
  await browserContext.route('http://localhost:5000/api/**', (route) =>
    route.continue({
      url: route.request().url().replace('http://localhost:5000', testContext.browserBaseUrl),
    }),
  )
  const page = await browserContext.newPage()
  await page.setViewportSize({ width: 390, height: 844 })

  await page.goto('/login')
  await page.getByLabel('Mobile Number or Email').fill(admin.email)
  await page.getByLabel('Password', { exact: true }).fill(testPassword)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)

  await page.getByRole('link', { name: 'Admin dashboard' }).click()
  await expect(page.getByRole('heading', { name: 'Admin dashboard' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.getByLabel('Search users').fill(managedUser.name)
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page.getByText(managedUser.email)).toBeVisible()

  await page.getByRole('button', { name: 'Deactivate', exact: true }).click()
  await expect(page.getByText('user · Inactive')).toBeVisible()
  await page.getByRole('button', { name: 'Activate', exact: true }).click()
  await expect(page.getByText('user · Active')).toBeVisible()

  await browserContext.close()
})
