import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('login page loads with 4 sign-in options', async ({ page }) => {
    await page.goto('/ko/login')
    await expect(page.locator('[data-testid="signin-google"]')).toBeVisible()
    await expect(page.locator('[data-testid="signin-apple"]')).toBeVisible()
    await expect(page.locator('[data-testid="signin-email"]')).toBeVisible()
    await expect(page.locator('[data-testid="signin-anonymous"]')).toBeVisible()
    await page.screenshot({ path: '.omo/evidence/task-30-login-page.png' })
  })

  test('signup form requires displayName', async ({ page }) => {
    await page.goto('/ko/signup')
    // Fill email and password but not displayName
    await page.fill('[data-testid="email"]', 'test@example.com')
    await page.fill('[data-testid="password"]', 'Pass1234!')
    await page.click('[data-testid="submit"]')
    // Should show error
    await expect(page.locator('[data-testid="error-displayName"]')).toBeVisible()
    await page.screenshot({ path: '.omo/evidence/task-30-signup-validation.png' })
  })

  test('4 locales return 200', async ({ page }) => {
    for (const locale of ['ko', 'en', 'ja', 'zh-CN']) {
      const response = await page.goto(`/${locale}/login`)
      expect(response?.status()).toBe(200)
    }
  })
})
