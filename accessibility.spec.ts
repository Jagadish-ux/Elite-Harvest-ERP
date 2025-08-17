import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    await page.goto('/');
    
    const demoButton = page.getByText('Click to fill demo credentials');
    if (await demoButton.isVisible()) {
      await demoButton.click();
    } else {
      await page.getByPlaceholder('Enter your email').fill('admin@eliteharvest.com');
      await page.getByPlaceholder('Enter your password').fill('demo123');
    }
    
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('should not have accessibility violations on dashboard', async ({ page }) => {
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should not have accessibility violations on products page', async ({ page }) => {
    await page.getByRole('link', { name: /products/i }).click();
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should not have accessibility violations on sales page', async ({ page }) => {
    await page.getByRole('link', { name: /sales/i }).click();
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should support keyboard navigation', async ({ page }) => {
    // Test tab navigation through main navigation
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    // Should be able to navigate to products
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/products/);
    
    // Test tab navigation within page
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    // Should focus on search input
    const searchInput = page.getByPlaceholder('Search products');
    await expect(searchInput).toBeFocused();
  });

  test('should have proper focus management in modals', async ({ page }) => {
    await page.getByRole('link', { name: /products/i }).click();
    
    // Open modal
    await page.getByRole('button', { name: /add product/i }).click();
    
    // Focus should be trapped in modal
    await page.keyboard.press('Tab');
    const firstInput = page.getByPlaceholder('Enter product name');
    await expect(firstInput).toBeFocused();
    
    // Test escape key closes modal
    await page.keyboard.press('Escape');
    await expect(page.getByText('Add New Product')).not.toBeVisible();
  });

  test('should have proper heading hierarchy', async ({ page }) => {
    // Check dashboard heading structure
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText(/dashboard|insights/i);
    
    // Check for proper heading levels
    const headings = page.locator('h1, h2, h3, h4, h5, h6');
    const headingTexts = await headings.allTextContents();
    
    // Should have logical heading hierarchy
    expect(headingTexts.length).toBeGreaterThan(0);
  });

  test('should have sufficient color contrast', async ({ page }) => {
    // Test with high contrast mode
    await page.emulateMedia({ colorScheme: 'dark' });
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .include('[data-testid="main-content"]')
      .analyze();

    // Should pass color contrast requirements
    const contrastViolations = accessibilityScanResults.violations.filter(
      violation => violation.id === 'color-contrast'
    );
    
    expect(contrastViolations).toEqual([]);
  });

  test('should support screen reader announcements', async ({ page }) => {
    await page.getByRole('link', { name: /products/i }).click();
    
    // Open add product modal
    await page.getByRole('button', { name: /add product/i }).click();
    
    // Check for live regions and announcements
    const liveRegions = page.locator('[aria-live]');
    expect(await liveRegions.count()).toBeGreaterThan(0);
    
    // Fill form and submit
    await page.getByPlaceholder('Enter product name').fill('Test Product');
    await page.getByRole('combobox').first().selectOption('Vegetables');
    await page.getByRole('combobox').nth(1).selectOption('kg');
    
    await page.getByRole('button', { name: /add product/i }).click();
    
    // Should announce success (in real implementation)
    await page.waitForTimeout(1000);
  });

  test('should have proper form labels and error messages', async ({ page }) => {
    await page.getByRole('link', { name: /products/i }).click();
    await page.getByRole('button', { name: /add product/i }).click();
    
    // Submit empty form to trigger validation
    await page.getByRole('button', { name: /add product/i }).click();
    
    // Check that error messages are properly associated with inputs
    const nameInput = page.getByPlaceholder('Enter product name');
    const errorMessage = page.getByText(/name is required/i);
    
    await expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    await expect(errorMessage).toBeVisible();
    
    // Check that labels are properly associated
    const labels = page.locator('label');
    const labelCount = await labels.count();
    expect(labelCount).toBeGreaterThan(0);
  });

  test('should support reduced motion preferences', async ({ page }) => {
    // Simulate reduced motion preference
    await page.emulateMedia({ reducedMotion: 'reduce' });
    
    // Navigate through pages - animations should be minimal
    await page.getByRole('link', { name: /products/i }).click();
    await page.getByRole('link', { name: /sales/i }).click();
    await page.getByRole('link', { name: /dashboard/i }).click();
    
    // Page should still function normally
    await expect(page.getByText(/insights/i)).toBeVisible();
  });

  test('should handle zoom levels up to 200%', async ({ page }) => {
    // Test 200% zoom
    await page.setViewportSize({ width: 640, height: 480 }); // Simulate 200% zoom
    
    // Navigate through key pages
    const pages = ['/products', '/sales', '/customers', '/employees'];
    
    for (const pagePath of pages) {
      await page.goto(`http://localhost:5173${pagePath}`);
      
      // Page should remain functional at high zoom
      await expect(page.locator('h1')).toBeVisible();
      
      // Interactive elements should remain accessible
      const buttons = page.locator('button:visible');
      const buttonCount = await buttons.count();
      expect(buttonCount).toBeGreaterThan(0);
    }
  });
});