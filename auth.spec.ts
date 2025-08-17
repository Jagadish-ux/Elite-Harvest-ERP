import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display login form', async ({ page }) => {
    await expect(page.getByText('Elite Harvest')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your password')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('should show validation errors for empty fields', async ({ page }) => {
    await page.getByRole('button', { name: /sign in/i }).click();
    
    await expect(page.getByText('Email is required')).toBeVisible();
    await expect(page.getByText('Password is required')).toBeVisible();
  });

  test('should show validation error for invalid email', async ({ page }) => {
    await page.getByPlaceholder('Enter your email').fill('invalid-email');
    await page.getByRole('button', { name: /sign in/i }).click();
    
    await expect(page.getByText('Invalid email')).toBeVisible();
  });

  test('should toggle password visibility', async ({ page }) => {
    const passwordInput = page.getByPlaceholder('Enter your password');
    const toggleButton = page.locator('button[type="button"]').filter({ hasText: /eye/i }).first();
    
    // Initially password should be hidden
    await expect(passwordInput).toHaveAttribute('type', 'password');
    
    // Click toggle to show password
    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
    
    // Click toggle to hide password again
    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('should fill demo credentials when button is clicked', async ({ page }) => {
    // Check if demo mode is active
    const demoButton = page.getByText('Click to fill demo credentials');
    if (await demoButton.isVisible()) {
      await demoButton.click();
      
      await expect(page.getByPlaceholder('Enter your email')).toHaveValue('admin@eliteharvest.com');
      await expect(page.getByPlaceholder('Enter your password')).toHaveValue('demo123');
    }
  });

  test('should navigate to registration form', async ({ page }) => {
    await page.getByText(/sign up/i).click();
    
    await expect(page.getByText('Create Account')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your full name')).toBeVisible();
  });

  test('should navigate to forgot password form', async ({ page }) => {
    await page.getByText('Forgot your password?').click();
    
    await expect(page.getByText('Reset Password')).toBeVisible();
    await expect(page.getByText('Enter your email to receive reset instructions')).toBeVisible();
  });

  test('should handle successful login flow', async ({ page }) => {
    // Fill in demo credentials
    await page.getByPlaceholder('Enter your email').fill('admin@eliteharvest.com');
    await page.getByPlaceholder('Enter your password').fill('demo123');
    
    // Submit form
    await page.getByRole('button', { name: /sign in/i }).click();
    
    // Should redirect to dashboard or show loading
    await expect(page).toHaveURL(/\/dashboard/);
  });
});

test.describe('Registration Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByText(/sign up/i).click();
  });

  test('should display registration form', async ({ page }) => {
    await expect(page.getByText('Create Account')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your full name')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
    await expect(page.getByRole('combobox')).toBeVisible(); // Role selector
  });

  test('should validate required fields', async ({ page }) => {
    await page.getByRole('button', { name: /create account/i }).click();
    
    await expect(page.getByText('Name is required')).toBeVisible();
    await expect(page.getByText('Email is required')).toBeVisible();
    await expect(page.getByText('Password is required')).toBeVisible();
  });

  test('should validate password confirmation', async ({ page }) => {
    await page.getByPlaceholder('Enter your full name').fill('Test User');
    await page.getByPlaceholder('Enter your email').fill('test@example.com');
    await page.getByRole('combobox').selectOption('admin');
    await page.getByPlaceholder('Enter your password').fill('password123');
    await page.getByPlaceholder('Confirm your password').fill('different123');
    
    await page.getByRole('button', { name: /create account/i }).click();
    
    await expect(page.getByText('Passwords must match')).toBeVisible();
  });

  test('should navigate back to login', async ({ page }) => {
    await page.getByText(/sign in/i).click();
    
    await expect(page.getByText('Elite Harvest')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
  });
});

test.describe('Forgot Password Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByText('Forgot your password?').click();
  });

  test('should display forgot password form', async ({ page }) => {
    await expect(page.getByText('Reset Password')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
  });

  test('should validate email field', async ({ page }) => {
    await page.getByRole('button', { name: /send reset email/i }).click();
    
    await expect(page.getByText('Email is required')).toBeVisible();
  });

  test('should navigate back to login', async ({ page }) => {
    await page.getByText('Back to sign in').click();
    
    await expect(page.getByText('Elite Harvest')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your password')).toBeVisible();
  });
});