import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { axe, toHaveNoViolations } from 'jest-axe';
import Dashboard from '../../pages/Dashboard';
import Products from '../../pages/Products';
import Sales from '../../pages/Sales';
import Customers from '../../pages/Customers';
import Employees from '../../pages/Employees';

// Extend Jest matchers
expect.extend(toHaveNoViolations);

// Mock dependencies for accessibility tests
vi.mock('../../hooks/useFirestore', () => ({
  useFirestore: () => ({
    data: [],
    loading: false,
    error: null,
    add: vi.fn(),
    update: vi.fn(),
    remove: vi.fn()
  })
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    currentUser: {
      id: 'test-user',
      email: 'test@example.com',
      name: 'Test User',
      role: 'admin'
    },
    loading: false,
    isDemoMode: true
  })
}));

vi.mock('../../contexts/DemoDataContext', () => ({
  useDemoData: () => ({
    isSeeded: true,
    isSeeding: false,
    seedDemoData: vi.fn()
  })
}));

describe('Accessibility Tests', () => {
  const pages = [
    { name: 'Dashboard', component: Dashboard },
    { name: 'Products', component: Products },
    { name: 'Sales', component: Sales },
    { name: 'Customers', component: Customers },
    { name: 'Employees', component: Employees },
  ];

  pages.forEach(({ name, component: Component }) => {
    it(`${name} should have no accessibility violations`, async () => {
      const { container } = render(<Component />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  it('should have proper heading hierarchy', () => {
    const { container } = render(<Dashboard />);
    
    const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
    expect(headings.length).toBeGreaterThan(0);
    
    // Should start with h1
    const firstHeading = headings[0];
    expect(firstHeading.tagName).toBe('H1');
  });

  it('should have proper form labels', () => {
    const { container } = render(<Products />);
    
    // Check that all inputs have associated labels
    const inputs = container.querySelectorAll('input');
    inputs.forEach(input => {
      const id = input.getAttribute('id');
      if (id) {
        const label = container.querySelector(`label[for="${id}"]`);
        expect(label).toBeTruthy();
      }
    });
  });

  it('should have proper button accessibility', () => {
    const { container } = render(<Products />);
    
    const buttons = container.querySelectorAll('button');
    buttons.forEach(button => {
      // Buttons should have accessible text or aria-label
      const hasText = button.textContent && button.textContent.trim().length > 0;
      const hasAriaLabel = button.getAttribute('aria-label');
      const hasTitle = button.getAttribute('title');
      
      expect(hasText || hasAriaLabel || hasTitle).toBeTruthy();
    });
  });

  it('should have proper color contrast', async () => {
    const { container } = render(<Dashboard />);
    
    // Test with axe color-contrast rule specifically
    const results = await axe(container, {
      rules: {
        'color-contrast': { enabled: true }
      }
    });
    
    expect(results).toHaveNoViolations();
  });

  it('should have proper focus indicators', () => {
    const { container } = render(<Products />);
    
    // Check that focusable elements have focus styles
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    expect(focusableElements.length).toBeGreaterThan(0);
    
    // In a real test, we would check computed styles for focus indicators
    // This is a basic structural check
  });

  it('should have proper ARIA attributes', () => {
    const { container } = render(<Sales />);
    
    // Check for proper ARIA usage
    const elementsWithRole = container.querySelectorAll('[role]');
    const elementsWithAriaLabel = container.querySelectorAll('[aria-label]');
    const elementsWithAriaDescribedBy = container.querySelectorAll('[aria-describedby]');
    
    // Should have some ARIA attributes for complex components
    expect(elementsWithRole.length + elementsWithAriaLabel.length + elementsWithAriaDescribedBy.length)
      .toBeGreaterThan(0);
  });

  it('should have proper table accessibility', () => {
    const { container } = render(<Sales />);
    
    const tables = container.querySelectorAll('table');
    tables.forEach(table => {
      // Tables should have proper structure
      const thead = table.querySelector('thead');
      const tbody = table.querySelector('tbody');
      
      if (thead || tbody) {
        expect(thead || tbody).toBeTruthy();
      }
      
      // Check for table headers
      const headers = table.querySelectorAll('th');
      headers.forEach(header => {
        expect(header.getAttribute('scope')).toBeTruthy();
      });
    });
  });

  it('should have proper landmark roles', () => {
    const { container } = render(<Dashboard />);
    
    // Check for main landmark
    const main = container.querySelector('main, [role="main"]');
    expect(main).toBeTruthy();
  });

  it('should handle keyboard navigation', () => {
    const { container } = render(<Products />);
    
    // Check that interactive elements are keyboard accessible
    const interactiveElements = container.querySelectorAll(
      'button, [href], input, select, textarea'
    );
    
    interactiveElements.forEach(element => {
      // Should not have tabindex="-1" unless specifically intended
      const tabIndex = element.getAttribute('tabindex');
      if (tabIndex === '-1') {
        // Should have a good reason (like being in a modal or dropdown)
        const isInModal = element.closest('[role="dialog"]');
        const isInDropdown = element.closest('[role="menu"]');
        expect(isInModal || isInDropdown).toBeTruthy();
      }
    });
  });
});