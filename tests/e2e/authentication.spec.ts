import { test, expect } from '@playwright/test'

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Start from the homepage
    await page.goto('/')
  })

  test('should navigate to registration page', async ({ page }) => {
    // Click on Sign Up button in header
    await page.getByRole('link', { name: 'Sign Up' }).click()

    // Should be on registration page
    await expect(page).toHaveURL('/auth/register')
    await expect(page.getByText('Join Tool Shed')).toBeVisible()
  })

  test('should navigate to sign in page', async ({ page }) => {
    // Click on Sign In button in header
    await page.getByRole('link', { name: 'Sign In' }).click()

    // Should be on sign in page
    await expect(page).toHaveURL('/auth/signin')
    await expect(page.getByText('Welcome Back')).toBeVisible()
  })

  test('should show validation errors on empty registration form', async ({
    page,
  }) => {
    await page.goto('/auth/register')

    // Click submit without filling form
    await page.getByRole('button', { name: 'Create Account' }).click()

    // Should show validation errors
    await expect(page.getByText('Name is required')).toBeVisible()
    await expect(page.getByText('Email is required')).toBeVisible()
    await expect(page.getByText('Password is required')).toBeVisible()
  })

  test('should show validation errors on empty sign in form', async ({
    page,
  }) => {
    await page.goto('/auth/signin')

    // Click submit without filling form
    await page.getByRole('button', { name: 'Sign In' }).click()

    // Should show validation errors
    await expect(page.getByText('Email is required')).toBeVisible()
    await expect(page.getByText('Password is required')).toBeVisible()
  })

  test('should validate email format', async ({ page }) => {
    await page.goto('/auth/register')

    // Fill in invalid email
    await page.getByLabel(/email address/i).fill('invalid-email')
    await page.getByRole('button', { name: 'Create Account' }).click()

    // Should show email validation error
    await expect(page.getByText('Invalid email address')).toBeVisible()
  })

  test('should validate password length', async ({ page }) => {
    await page.goto('/auth/register')

    // Fill in short password
    await page.getByLabel(/^password/i).fill('123')
    await page.getByRole('button', { name: 'Create Account' }).click()

    // Should show password validation error
    await expect(
      page.getByText('Password must be at least 8 characters')
    ).toBeVisible()
  })

  test('should validate password confirmation', async ({ page }) => {
    await page.goto('/auth/register')

    // Fill in mismatched passwords
    await page.getByLabel(/^password/i).fill('password123')
    await page.getByLabel(/confirm password/i).fill('different123')
    await page.getByRole('button', { name: 'Create Account' }).click()

    // Should show password mismatch error
    await expect(page.getByText('Passwords do not match')).toBeVisible()
  })

  test('should navigate between auth pages', async ({ page }) => {
    await page.goto('/auth/signin')

    // Click "Sign up" link
    await page.getByRole('link', { name: 'Sign up' }).click()
    await expect(page).toHaveURL('/auth/register')

    // Click "Sign in" link
    await page.getByRole('link', { name: 'Sign in' }).click()
    await expect(page).toHaveURL('/auth/signin')
  })

  test('should navigate to forgot password page', async ({ page }) => {
    await page.goto('/auth/signin')

    // Click "Forgot password?" link
    await page.getByRole('link', { name: 'Forgot password?' }).click()

    // Should be on forgot password page
    await expect(page).toHaveURL('/auth/forgot-password')
    await expect(page.getByText('Forgot Password?')).toBeVisible()
  })

  test('should show loading states', async ({ page }) => {
    await page.goto('/auth/register')

    // Fill in valid form data
    await page.getByLabel(/full name/i).fill('John Doe')
    await page.getByLabel(/email address/i).fill('john@example.com')
    await page.getByLabel(/^password/i).fill('password123')
    await page.getByLabel(/confirm password/i).fill('password123')

    // Click submit and check for loading state
    await page.getByRole('button', { name: 'Create Account' }).click()

    // Should show loading text (briefly)
    await expect(page.getByText('Creating Account...')).toBeVisible()
  })

  test('should clear errors when user starts typing', async ({ page }) => {
    await page.goto('/auth/signin')

    // Trigger validation error
    await page.getByRole('button', { name: 'Sign In' }).click()
    await expect(page.getByText('Email is required')).toBeVisible()

    // Start typing in email field
    await page.getByLabel(/email address/i).fill('j')

    // Error should be cleared
    await expect(page.getByText('Email is required')).not.toBeVisible()
  })

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/auth/signin')

    // Form should be visible and usable
    await expect(page.getByText('Welcome Back')).toBeVisible()
    await expect(page.getByLabel(/email address/i)).toBeVisible()
    await expect(page.getByLabel(/password/i)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible()

    // Social sign in buttons should be visible
    await expect(page.getByRole('button', { name: /google/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /github/i })).toBeVisible()
  })

  test('should handle forgot password flow', async ({ page }) => {
    await page.goto('/auth/forgot-password')

    // Fill in email
    await page.getByLabel(/email address/i).fill('john@example.com')
    await page.getByRole('button', { name: 'Send Reset Link' }).click()

    // Should show success message
    await expect(page.getByText('Check Your Email')).toBeVisible()
    await expect(
      page.getByText(/If an account with that email exists/)
    ).toBeVisible()

    // Should have "Try Again" button
    await expect(page.getByRole('button', { name: 'Try Again' })).toBeVisible()
  })

  test('should show social sign in options', async ({ page }) => {
    await page.goto('/auth/signin')

    // Should show social sign in section
    await expect(page.getByText('Or continue with')).toBeVisible()
    await expect(page.getByRole('button', { name: /google/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /github/i })).toBeVisible()
  })
})
