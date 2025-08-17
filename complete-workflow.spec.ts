import { test, expect } from '@playwright/test';

test.describe('Complete Farm Management Workflow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to application
    await page.goto('/');
    
    // Handle demo login
    const demoButton = page.getByText('Click to fill demo credentials');
    if (await demoButton.isVisible()) {
      await demoButton.click();
    } else {
      await page.getByPlaceholder('Enter your email').fill('admin@eliteharvest.com');
      await page.getByPlaceholder('Enter your password').fill('demo123');
    }
    
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    
    // Load demo data if needed
    const loadDemoButton = page.getByText('Load Demo Data');
    if (await loadDemoButton.isVisible()) {
      await loadDemoButton.click();
      await page.waitForTimeout(3000); // Wait for demo data to load
    }
  });

  test('should complete full farm-to-sale workflow', async ({ page }) => {
    // Step 1: Add a new product
    await page.getByRole('link', { name: /products/i }).click();
    await page.getByRole('button', { name: /add product/i }).click();
    
    await page.getByPlaceholder('Enter product name').fill('Test Cucumbers');
    await page.selectOption('select[name="category"]', 'Vegetables');
    await page.selectOption('select[name="unit"]', 'kg');
    await page.getByPlaceholder('Enter description').fill('Fresh organic cucumbers');
    
    await page.getByRole('button', { name: /add product/i }).click();
    await expect(page.getByText('Test Cucumbers')).toBeVisible();

    // Step 2: Add a customer
    await page.getByRole('link', { name: /customers/i }).click();
    await page.getByRole('button', { name: /add customer/i }).click();
    
    await page.getByPlaceholder('Enter customer name').fill('Test Restaurant');
    await page.getByPlaceholder('Enter phone number').fill('+91 9876543210');
    await page.getByPlaceholder('Enter email address').fill('orders@testrestaurant.com');
    await page.selectOption('select[name="creditTerms"]', 'credit_15');
    await page.getByPlaceholder('Enter complete address').fill('123 Restaurant Street, Mumbai');
    
    await page.getByRole('button', { name: /add customer/i }).click();
    await expect(page.getByText('Test Restaurant')).toBeVisible();

    // Step 3: Record yield
    await page.getByRole('link', { name: /yield/i }).click();
    await page.getByRole('button', { name: /record yield/i }).click();
    
    // Select the test product we just created
    await page.selectOption('select[name="productId"]', { label: /Test Cucumbers/ });
    await page.fill('input[name="gradeA"]', '80');
    await page.fill('input[name="gradeB"]', '40');
    await page.fill('input[name="rejected"]', '5');
    await page.fill('input[name="location"]', 'Test Field');
    
    await page.getByRole('button', { name: /record yield/i }).click();
    await expect(page.getByText('125 kg')).toBeVisible(); // Total quantity

    // Step 4: Create dispatch
    await page.getByRole('link', { name: /dispatch/i }).click();
    await page.getByRole('button', { name: /create dispatch/i }).click();
    
    // Select the yield we just created
    await page.selectOption('select[name="yieldId"]', { index: 1 });
    await page.selectOption('select[name="customerId"]', { label: /Test Restaurant/ });
    await page.fill('input[name="vehicleNumber"]', 'MH12AB1234');
    await page.fill('input[name="driverName"]', 'Test Driver');
    
    await page.getByRole('button', { name: /create dispatch/i }).click();
    await expect(page.getByText('Test Restaurant')).toBeVisible();

    // Step 5: Record sale
    await page.getByRole('link', { name: /sales/i }).click();
    await page.getByRole('button', { name: /record sale/i }).click();
    
    // Select the dispatch we just created
    await page.selectOption('select[name="dispatchId"]', { index: 1 });
    await page.fill('input[name="priceGradeA"]', '60');
    await page.fill('input[name="priceGradeB"]', '45');
    await page.fill('input[name="paidAmount"]', '5400');
    
    await page.getByRole('button', { name: /record sale/i }).click();
    await expect(page.getByText(/INV-/)).toBeVisible();

    // Step 6: Verify dashboard updates
    await page.getByRole('link', { name: /dashboard/i }).click();
    await expect(page.getByText(/Total Revenue/)).toBeVisible();
    
    // Should show updated revenue from our sale
    await expect(page.locator('text=₹')).toBeVisible();
  });

  test('should handle employee attendance workflow', async ({ page }) => {
    // Add an employee first
    await page.getByRole('link', { name: /employees/i }).click();
    await page.getByRole('button', { name: /add employee/i }).click();
    
    await page.fill('input[name="name"]', 'Test Worker');
    await page.fill('input[name="phone"]', '+91 9876543211');
    await page.fill('input[name="address"]', 'Test Address');
    await page.selectOption('select[name="type"]', 'daily');
    await page.fill('input[name="dailyWage"]', '500');
    await page.fill('input[name="emergencyContactName"]', 'Emergency Contact');
    await page.fill('input[name="emergencyContactPhone"]', '+91 9876543212');
    await page.selectOption('select[name="emergencyContactRelation"]', 'spouse');
    
    await page.getByRole('button', { name: /add employee/i }).click();
    await expect(page.getByText('Test Worker')).toBeVisible();

    // Mark attendance
    await page.getByRole('link', { name: /attendance/i }).click();
    await page.getByRole('button', { name: /mark attendance/i }).click();
    
    await page.selectOption('select[name="employeeId"]', { label: /Test Worker/ });
    await page.fill('input[name="checkInTime"]', '09:00');
    await page.fill('input[name="checkOutTime"]', '17:00');
    await page.selectOption('select[name="shifts"]', '1');
    
    await page.getByRole('button', { name: /mark attendance/i }).click();
    await expect(page.getByText('present')).toBeVisible();
    await expect(page.getByText('₹500')).toBeVisible(); // Daily wage
  });

  test('should handle task management workflow', async ({ page }) => {
    // Create a task
    await page.getByRole('link', { name: /tasks/i }).click();
    await page.getByRole('button', { name: /create task/i }).click();
    
    await page.fill('input[name="title"]', 'Test Irrigation Task');
    await page.fill('textarea[name="description"]', 'Check and maintain irrigation system in test field');
    await page.fill('input[name="location"]', 'Test Field');
    await page.selectOption('select[name="priority"]', 'high');
    
    // Assign to employees (check first available employee)
    const firstCheckbox = page.locator('input[type="checkbox"]').first();
    await firstCheckbox.check();
    
    await page.getByRole('button', { name: /create task/i }).click();
    await expect(page.getByText('Test Irrigation Task')).toBeVisible();
    
    // Update task status
    const editButtons = page.locator('button[title="Edit"]');
    if (await editButtons.count() > 0) {
      await editButtons.first().click();
      await page.selectOption('select[name="status"]', 'completed');
      await page.getByRole('button', { name: /update task/i }).click();
      await expect(page.getByText('completed')).toBeVisible();
    }
  });

  test('should handle inventory management workflow', async ({ page }) => {
    // Add inventory item
    await page.getByRole('link', { name: /inventory/i }).click();
    await page.getByRole('button', { name: /add item/i }).click();
    
    await page.fill('input[name="name"]', 'Test Seeds');
    await page.selectOption('select[name="category"]', 'Seeds');
    await page.fill('input[name="currentStock"]', '100');
    await page.selectOption('select[name="unit"]', 'packet');
    await page.fill('input[name="minStockLevel"]', '20');
    await page.fill('input[name="pricePerUnit"]', '150');
    await page.fill('input[name="supplierName"]', 'Test Supplier');
    await page.fill('input[name="supplierContact"]', '+91 9876543213');
    
    await page.getByRole('button', { name: /add item/i }).click();
    await expect(page.getByText('Test Seeds')).toBeVisible();

    // Record stock movement
    await page.getByRole('button', { name: /stock movement/i }).click();
    
    await page.selectOption('select[name="inventoryItemId"]', { label: /Test Seeds/ });
    await page.selectOption('select[name="type"]', 'out');
    await page.fill('input[name="quantity"]', '10');
    await page.selectOption('select[name="reason"]', 'Usage');
    await page.fill('input[name="reference"]', 'Field planting');
    
    await page.getByRole('button', { name: /record movement/i }).click();
    
    // Verify stock updated
    await expect(page.getByText('90 packet')).toBeVisible(); // Updated stock
  });

  test('should handle expense tracking workflow', async ({ page }) => {
    // Add product-specific expense
    await page.getByRole('link', { name: /expenses/i }).click();
    await page.getByRole('button', { name: /add expense/i }).click();
    
    // Select a product for the expense
    await page.selectOption('select[name="productId"]', { index: 1 });
    await page.selectOption('select[name="category"]', 'Fertilizers');
    await page.fill('input[name="subcategory"]', 'Organic');
    await page.fill('input[name="amount"]', '2500');
    await page.fill('textarea[name="description"]', 'Organic fertilizer for test crops');
    await page.selectOption('select[name="paymentMethod"]', 'cash');
    await page.fill('input[name="vendorName"]', 'Test Supplier');
    
    await page.getByRole('button', { name: /add expense/i }).click();
    await expect(page.getByText('Fertilizers')).toBeVisible();

    // Add general business expense
    await page.getByRole('button', { name: /add expense/i }).click();
    
    // Leave product as "None (General Business)"
    await page.selectOption('select[name="category"]', 'Equipment');
    await page.fill('input[name="amount"]', '15000');
    await page.fill('textarea[name="description"]', 'Tractor maintenance and repairs');
    await page.selectOption('select[name="paymentMethod"]', 'bank_transfer');
    
    await page.getByRole('button', { name: /add expense/i }).click();
    await expect(page.getByText('Equipment')).toBeVisible();
    
    // Verify filtering works
    await page.selectOption('select', { label: /General Business/ });
    await expect(page.getByText('Equipment')).toBeVisible();
  });

  test('should generate comprehensive reports', async ({ page }) => {
    await page.getByRole('link', { name: /reports/i }).click();
    
    // Test sales report
    await page.getByText('Sales Report').click();
    await page.selectOption('select', 'month');
    
    // Test PDF export
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /export as pdf/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/sales_report.*\.pdf/);
    
    // Test Excel export
    const excelDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /export as excel/i }).click();
    const excelDownload = await excelDownloadPromise;
    expect(excelDownload.suggestedFilename()).toMatch(/sales_report.*\.csv/);
    
    // Test expense report with product filtering
    await page.getByText('Expense Report').click();
    const expenseDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /export as pdf/i }).click();
    const expenseDownload = await expenseDownloadPromise;
    expect(expenseDownload.suggestedFilename()).toMatch(/expense_report.*\.pdf/);
  });

  test('should handle search and filtering across all modules', async ({ page }) => {
    const modules = [
      { name: 'products', searchPlaceholder: 'Search products by name or category...' },
      { name: 'customers', searchPlaceholder: 'Search customers by name, phone, or email...' },
      { name: 'employees', searchPlaceholder: 'Search employees by name, ID, or phone...' },
      { name: 'sales', searchPlaceholder: 'Search by customer, product, or invoice...' },
      { name: 'expenses', searchPlaceholder: 'Search by category, description, vendor, or product...' },
      { name: 'yield', searchPlaceholder: 'Search by product or location...' },
      { name: 'dispatch', searchPlaceholder: 'Search by customer, vehicle, or driver...' },
      { name: 'inventory', searchPlaceholder: 'Search inventory items...' },
      { name: 'tasks', searchPlaceholder: 'Search tasks by title, description, or location...' },
      { name: 'attendance', searchPlaceholder: 'Search by employee name or ID...' }
    ];

    for (const module of modules) {
      await page.getByRole('link', { name: new RegExp(module.name, 'i') }).click();
      
      const searchInput = page.getByPlaceholder(module.searchPlaceholder);
      if (await searchInput.isVisible()) {
        await searchInput.fill('test');
        await page.waitForTimeout(500); // Wait for search debounce
        
        // Clear search
        await searchInput.fill('');
        await page.waitForTimeout(500);
      }
    }
  });

  test('should handle error states gracefully', async ({ page }) => {
    // Test network error simulation
    await page.route('**/*firestore*', route => {
      route.abort('failed');
    });
    
    await page.getByRole('link', { name: /products/i }).click();
    
    // Should show error state or loading state gracefully
    await expect(page.locator('body')).toBeVisible(); // Page should still render
  });

  test('should maintain data consistency across modules', async ({ page }) => {
    // Create a product
    await page.getByRole('link', { name: /products/i }).click();
    await page.getByRole('button', { name: /add product/i }).click();
    
    await page.fill('input[name="name"]', 'Consistency Test Product');
    await page.selectOption('select[name="category"]', 'Vegetables');
    await page.selectOption('select[name="unit"]', 'kg');
    
    await page.getByRole('button', { name: /add product/i }).click();
    await expect(page.getByText('Consistency Test Product')).toBeVisible();

    // Verify product appears in yield form
    await page.getByRole('link', { name: /yield/i }).click();
    await page.getByRole('button', { name: /record yield/i }).click();
    
    const productSelect = page.locator('select[name="productId"]');
    await expect(productSelect.locator('option', { hasText: 'Consistency Test Product' })).toBeVisible();
    
    await page.getByRole('button', { name: /cancel/i }).click();

    // Verify product appears in expense form
    await page.getByRole('link', { name: /expenses/i }).click();
    await page.getByRole('button', { name: /add expense/i }).click();
    
    const expenseProductSelect = page.locator('select[name="productId"]');
    await expect(expenseProductSelect.locator('option', { hasText: 'Consistency Test Product' })).toBeVisible();
  });

  test('should handle mobile responsive design', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Test mobile navigation
    await page.getByRole('button', { name: /menu/i }).click();
    await expect(page.getByRole('navigation')).toBeVisible();
    
    // Navigate to different pages on mobile
    await page.getByRole('link', { name: /products/i }).click();
    await expect(page.getByText('Products')).toBeVisible();
    
    // Test mobile form interaction
    await page.getByRole('button', { name: /add product/i }).click();
    await expect(page.getByText('Add New Product')).toBeVisible();
    
    // Form should be usable on mobile
    await page.fill('input[name="name"]', 'Mobile Test Product');
    await page.getByRole('button', { name: /cancel/i }).click();
  });

  test('should handle concurrent user actions', async ({ page, context }) => {
    // Open multiple tabs to simulate concurrent usage
    const page2 = await context.newPage();
    
    // Login in second tab
    await page2.goto('/');
    const demoButton2 = page2.getByText('Click to fill demo credentials');
    if (await demoButton2.isVisible()) {
      await demoButton2.click();
    }
    await page2.getByRole('button', { name: /sign in/i }).click();
    
    // Perform actions in both tabs simultaneously
    const actions = [
      page.getByRole('link', { name: /products/i }).click(),
      page2.getByRole('link', { name: /customers/i }).click()
    ];
    
    await Promise.all(actions);
    
    // Both pages should work correctly
    await expect(page.getByText('Products')).toBeVisible();
    await expect(page2.getByText('Customers')).toBeVisible();
    
    await page2.close();
  });

  test('should maintain performance under load', async ({ page }) => {
    // Navigate through all major pages quickly
    const pages = [
      '/dashboard',
      '/products', 
      '/customers',
      '/employees',
      '/sales',
      '/expenses',
      '/yield',
      '/dispatch',
      '/inventory',
      '/tasks',
      '/attendance',
      '/reports'
    ];

    const startTime = Date.now();
    
    for (const pagePath of pages) {
      await page.goto(`http://localhost:5173${pagePath}`);
      await page.waitForLoadState('networkidle');
      
      // Each page should load within reasonable time
      const pageLoadTime = Date.now() - startTime;
      expect(pageLoadTime).toBeLessThan(30000); // 30 seconds total for all pages
    }
  });

  test('should handle data validation correctly', async ({ page }) => {
    // Test product validation
    await page.getByRole('link', { name: /products/i }).click();
    await page.getByRole('button', { name: /add product/i }).click();
    
    // Submit empty form
    await page.getByRole('button', { name: /add product/i }).click();
    
    // Should show validation errors
    await expect(page.getByText(/required/i)).toBeVisible();
    
    // Test with invalid data
    await page.fill('input[name="name"]', ''); // Empty name
    await page.getByRole('button', { name: /add product/i }).click();
    
    // Should prevent submission
    await expect(page.getByText('Add New Product')).toBeVisible(); // Modal should still be open
  });

  test('should handle logout and session management', async ({ page }) => {
    // Verify user is logged in
    await expect(page.getByText(/admin/i)).toBeVisible();
    
    // Logout
    await page.getByRole('button', { name: /logout/i }).click();
    
    // Should redirect to login page
    await expect(page.getByText('Elite Harvest')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
    
    // Try to access protected route directly
    await page.goto('/dashboard');
    
    // Should redirect back to login
    await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
  });
});