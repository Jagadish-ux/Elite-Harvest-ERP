import { test, expect } from '@playwright/test';

test.describe('Complete Sales Workflow', () => {
  test.beforeEach(async ({ page }) => {
    // Login with demo credentials
    await page.goto('/');
    
    // Check if demo mode is active and fill credentials
    const demoButton = page.getByText('Click to fill demo credentials');
    if (await demoButton.isVisible()) {
      await demoButton.click();
    } else {
      await page.getByPlaceholder('Enter your email').fill('admin@eliteharvest.com');
      await page.getByPlaceholder('Enter your password').fill('demo123');
    }
    
    await page.getByRole('button', { name: /sign in/i }).click();
    
    // Wait for dashboard to load
    await expect(page).toHaveURL(/\/dashboard/);
    await page.waitForLoadState('networkidle');
  });

  test('should complete full sales workflow: yield → dispatch → sale', async ({ page }) => {
    // Step 1: Record Yield
    await page.getByRole('link', { name: /yield/i }).click();
    await expect(page).toHaveURL(/\/yield/);
    
    await page.getByRole('button', { name: /record yield/i }).click();
    
    // Fill yield form
    await page.getByRole('combobox').first().selectOption({ index: 1 }); // Select first product
    await page.getByPlaceholder('0').first().fill('100'); // Grade A
    await page.getByPlaceholder('0').nth(1).fill('50'); // Grade B
    await page.getByPlaceholder('0').nth(2).fill('10'); // Rejected
    
    await page.getByRole('button', { name: /record yield/i }).click();
    
    // Verify yield was created
    await expect(page.getByText('160 kg')).toBeVisible(); // Total quantity
    
    // Step 2: Create Dispatch
    await page.getByRole('link', { name: /dispatch/i }).click();
    await expect(page).toHaveURL(/\/dispatch/);
    
    await page.getByRole('button', { name: /create dispatch/i }).click();
    
    // Fill dispatch form
    await page.getByRole('combobox').first().selectOption({ index: 1 }); // Select yield
    await page.getByRole('combobox').nth(1).selectOption({ index: 1 }); // Select customer
    
    await page.getByRole('button', { name: /create dispatch/i }).click();
    
    // Verify dispatch was created
    await expect(page.getByText(/dispatched|pending/i)).toBeVisible();
    
    // Step 3: Record Sale
    await page.getByRole('link', { name: /sales/i }).click();
    await expect(page).toHaveURL(/\/sales/);
    
    await page.getByRole('button', { name: /record sale/i }).click();
    
    // Fill sale form
    await page.getByRole('combobox').first().selectOption({ index: 1 }); // Select dispatch
    await page.getByPlaceholder('Enter Grade A price').fill('80');
    await page.getByPlaceholder('Enter Grade B price').fill('60');
    await page.getByPlaceholder('Enter paid amount').fill('1000');
    
    await page.getByRole('button', { name: /record sale/i }).click();
    
    // Verify sale was created
    await expect(page.getByText(/INV-/)).toBeVisible(); // Invoice number
    await expect(page.getByText(/₹/)).toBeVisible(); // Amount
  });

  test('should handle employee attendance workflow', async ({ page }) => {
    // Navigate to attendance
    await page.getByRole('link', { name: /attendance/i }).click();
    await expect(page).toHaveURL(/\/attendance/);
    
    await page.getByRole('button', { name: /mark attendance/i }).click();
    
    // Fill attendance form
    await page.getByRole('combobox').first().selectOption({ index: 1 }); // Select employee
    await page.getByDisplayValue('08:00').fill('09:00'); // Check-in time
    await page.getByDisplayValue('17:00').fill('18:00'); // Check-out time
    
    await page.getByRole('button', { name: /mark attendance/i }).click();
    
    // Verify attendance was recorded
    await expect(page.getByText(/present/i)).toBeVisible();
    await expect(page.getByText(/₹/)).toBeVisible(); // Wage earned
  });

  test('should handle task management workflow', async ({ page }) => {
    // Navigate to tasks
    await page.getByRole('link', { name: /tasks/i }).click();
    await expect(page).toHaveURL(/\/tasks/);
    
    await page.getByRole('button', { name: /create task/i }).click();
    
    // Fill task form
    await page.getByPlaceholder('Enter task title').fill('Test Harvest Task');
    await page.getByPlaceholder('Enter detailed task description').fill('Harvest tomatoes from field A');
    await page.getByPlaceholder('Enter location').fill('Field A');
    
    // Assign employees (check first checkbox)
    await page.getByRole('checkbox').first().check();
    
    await page.getByRole('button', { name: /create task/i }).click();
    
    // Verify task was created
    await expect(page.getByText('Test Harvest Task')).toBeVisible();
    await expect(page.getByText('Field A')).toBeVisible();
  });

  test('should handle inventory management workflow', async ({ page }) => {
    // Navigate to inventory
    await page.getByRole('link', { name: /inventory/i }).click();
    await expect(page).toHaveURL(/\/inventory/);
    
    await page.getByRole('button', { name: /add item/i }).click();
    
    // Fill inventory form
    await page.getByPlaceholder('Enter item name').fill('Test Fertilizer');
    await page.getByRole('combobox').first().selectOption('Fertilizers');
    await page.getByPlaceholder('Enter current stock').fill('50');
    await page.getByRole('combobox').nth(1).selectOption('kg');
    await page.getByPlaceholder('Enter minimum stock level').fill('10');
    await page.getByPlaceholder('Enter price per unit').fill('500');
    
    await page.getByRole('button', { name: /add item/i }).click();
    
    // Verify inventory item was created
    await expect(page.getByText('Test Fertilizer')).toBeVisible();
    await expect(page.getByText('50 kg')).toBeVisible();
  });

  test('should generate and download reports', async ({ page }) => {
    // Navigate to reports
    await page.getByRole('link', { name: /reports/i }).click();
    await expect(page).toHaveURL(/\/reports/);
    
    // Select sales report
    await page.getByText('Sales Report').click();
    
    // Verify report configuration appears
    await expect(page.getByText('Report Configuration')).toBeVisible();
    
    // Set date range
    await page.getByRole('combobox').selectOption('month');
    
    // Test PDF export (we can't actually download in tests, but can verify button works)
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /export as pdf/i }).click();
    
    // Verify download was triggered
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/sales_report.*\.pdf/);
  });

  test('should handle search and filtering across modules', async ({ page }) => {
    // Test product search
    await page.getByRole('link', { name: /products/i }).click();
    await page.getByPlaceholder('Search products').fill('tomato');
    
    // Should filter results (if any exist)
    await page.waitForTimeout(500); // Wait for search debounce
    
    // Test customer search
    await page.getByRole('link', { name: /customers/i }).click();
    await page.getByPlaceholder('Search customers').fill('test');
    
    await page.waitForTimeout(500);
    
    // Test sales search
    await page.getByRole('link', { name: /sales/i }).click();
    await page.getByPlaceholder('Search by customer').fill('customer');
    
    await page.waitForTimeout(500);
  });

  test('should handle responsive design on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Test mobile navigation
    await page.getByRole('button', { name: /menu/i }).click();
    await expect(page.getByRole('navigation')).toBeVisible();
    
    // Test mobile forms
    await page.getByRole('link', { name: /products/i }).click();
    await page.getByRole('button', { name: /add product/i }).click();
    
    // Form should be responsive
    await expect(page.getByPlaceholder('Enter product name')).toBeVisible();
    
    // Close modal
    await page.getByRole('button', { name: /cancel/i }).click();
  });

  test('should handle error states gracefully', async ({ page }) => {
    // Test network error handling by intercepting requests
    await page.route('**/*firestore*', route => {
      route.abort('failed');
    });
    
    // Navigate to products page
    await page.getByRole('link', { name: /products/i }).click();
    
    // Should show error state or loading state
    await expect(page.getByText(/loading|error|no.*found/i)).toBeVisible();
  });
});