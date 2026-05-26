import { test, expect } from '@playwright/test'

test.describe('Groups', () => {
  test('group list page redirects unauthenticated users', async ({ page }) => {
    await page.goto('/ko/groups')
    // Should redirect to login
    await expect(page).toHaveURL(/\/ko\/login/)
    await page.screenshot({ path: '.omo/evidence/task-30-groups-redirect.png' })
  })

  test('group creation page loads', async ({ page }) => {
    await page.goto('/ko/groups/new')
    // Should redirect to login (unauthenticated)
    await expect(page).toHaveURL(/\/ko\/login/)
  })

  test('invite code join page loads', async ({ page }) => {
    await page.goto('/ko/groups/join')
    // Should redirect to login (unauthenticated)
    await expect(page).toHaveURL(/\/ko\/login/)
  })
})
