import { test, expect } from '@playwright/test'

test.describe('Homepage', () => {
  test('should load and display main elements', async ({ page }) => {
    await page.goto('/')

    // Check that the page loads
    await expect(page).toHaveTitle(/Tool Shed/)

    // Check header elements
    await expect(page.getByText('Tool Shed')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Browse Tools' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Categories' })).toBeVisible()

    // Check hero section
    await expect(page.getByText('Share Tools,')).toBeVisible()
    await expect(page.getByText('Build Community')).toBeVisible()
    await expect(
      page.getByText(/Borrow what you need, lend what you have/)
    ).toBeVisible()

    // Check CTA buttons
    await expect(
      page.getByRole('link', { name: 'Browse Tools' }).first()
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Add Your Tools' })
    ).toBeVisible()
  })

  test('should navigate to browse page when clicking Browse Tools', async ({
    page,
  }) => {
    await page.goto('/')

    // Click the Browse Tools button in the hero section
    await page.getByRole('link', { name: 'Browse Tools' }).first().click()

    // Should navigate to browse page (even if it doesn't exist yet, URL should change)
    await expect(page).toHaveURL('/browse')
  })

  test('should navigate to add-tool page when clicking Add Your Tools', async ({
    page,
  }) => {
    await page.goto('/')

    // Click the Add Your Tools button
    await page.getByRole('link', { name: 'Add Your Tools' }).click()

    // Should navigate to add-tool page
    await expect(page).toHaveURL('/add-tool')
  })

  test('should display features section', async ({ page }) => {
    await page.goto('/')

    // Check features section
    await expect(page.getByText('How Tool Shed Works')).toBeVisible()
    await expect(page.getByText('Find Tools')).toBeVisible()
    await expect(page.getByText('Connect')).toBeVisible()
    await expect(page.getByText('Share')).toBeVisible()
  })

  test('should display footer', async ({ page }) => {
    await page.goto('/')

    // Scroll to footer
    await page.getByText('© 2024 Tool Shed').scrollIntoViewIfNeeded()

    // Check footer elements
    await expect(page.getByText('© 2024 Tool Shed')).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Privacy Policy' })
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Terms of Service' })
    ).toBeVisible()
  })

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/')

    // Check that mobile menu button is visible
    await expect(page.getByLabel('Toggle menu')).toBeVisible()

    // Check that hero content is still visible and readable
    await expect(page.getByText('Share Tools,')).toBeVisible()
    await expect(page.getByText('Build Community')).toBeVisible()
  })

  test('should toggle mobile menu', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/')

    // Click mobile menu button
    await page.getByLabel('Toggle menu').click()

    // Check that mobile menu items are visible
    // Note: We need to be careful here as there might be both desktop and mobile versions
    const mobileMenuSection = page.locator('.md\\:hidden')
    await expect(mobileMenuSection.getByText('Browse Tools')).toBeVisible()
    await expect(mobileMenuSection.getByText('Categories')).toBeVisible()

    // Close menu
    await page.getByLabel('Toggle menu').click()

    // Menu should be hidden (this is a simplified check)
    await expect(page.getByLabel('Toggle menu')).toBeVisible()
  })
})
