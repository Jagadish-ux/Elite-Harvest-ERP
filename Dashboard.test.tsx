import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Dashboard from '../../pages/Dashboard';

// Mock all dependencies
vi.mock('../../hooks/useFirestore');
vi.mock('../../contexts/AuthContext');
vi.mock('../../services/dataQualityService');
vi.mock('../../services/notificationService');
vi.mock('../../utils/invoiceGenerator');
vi.mock('react-hot-toast');

import { useFirestore } from '../../hooks/useFirestore';
import { useAuth } from '../../contexts/AuthContext';

describe('Dashboard Page', () => {
  const mockUseFirestore = useFirestore as any;
  const mockUseAuth = useAuth as any;

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock auth context
    mockUseAuth.mockReturnValue({
      currentUser: {
        id: 'test-user',
        email: 'admin@test.com',
        name: 'Test Admin',
        role: 'admin'
      }
    });

    // Mock default empty data for all collections
    mockUseFirestore.mockReturnValue({
      data: [],
      loading: false,
      error: null
    });
  });

  it('renders dashboard title and subtitle', async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText(/Real-time insights/)).toBeInTheDocument();
    });
  });

  it('displays KPI cards when data is loaded', async () => {
    // Mock data for KPI calculations
    mockUseFirestore.mockImplementation((collection) => {
      switch (collection) {
        case 'sales':
          return {
            data: [
              {
                id: 'sale1',
                totalAmount: 1000,
                paidAmount: 800,
                paymentStatus: 'partial',
                saleDate: new Date()
              }
            ],
            loading: false
          };
        case 'expenses':
          return {
            data: [
              {
                id: 'expense1',
                amount: 500,
                date: new Date()
              }
            ],
            loading: false
          };
        case 'employees':
          return {
            data: [
              { id: 'emp1', isActive: true },
              { id: 'emp2', isActive: true }
            ],
            loading: false
          };
        default:
          return { data: [], loading: false };
      }
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Total Revenue')).toBeInTheDocument();
      expect(screen.getByText('Net Profit')).toBeInTheDocument();
      expect(screen.getByText('Active Employees')).toBeInTheDocument();
    });
  });

  it('shows loading state initially', () => {
    mockUseFirestore.mockReturnValue({
      data: [],
      loading: true,
      error: null
    });

    render(<Dashboard />);

    expect(screen.getByText('Loading your farm insights...')).toBeInTheDocument();
  });

  it('displays overdue payments section when present', async () => {
    mockUseFirestore.mockImplementation((collection) => {
      if (collection === 'sales') {
        return {
          data: [
            {
              id: 'sale1',
              customerId: 'customer1',
              totalAmount: 1000,
              paidAmount: 0,
              paymentStatus: 'pending',
              saleDate: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000), // 40 days ago
              invoiceNumber: 'INV-001'
            }
          ],
          loading: false
        };
      }
      if (collection === 'customers') {
        return {
          data: [
            {
              id: 'customer1',
              name: 'Test Customer',
              creditTerms: 'credit_30'
            }
          ],
          loading: false
        };
      }
      return { data: [], loading: false };
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Overdue Payments')).toBeInTheDocument();
      expect(screen.getByText('Test Customer')).toBeInTheDocument();
    });
  });

  it('displays charts when data is available', async () => {
    mockUseFirestore.mockImplementation((collection) => {
      if (collection === 'sales') {
        return {
          data: [
            {
              id: 'sale1',
              totalAmount: 1000,
              saleDate: new Date()
            }
          ],
          loading: false
        };
      }
      if (collection === 'expenses') {
        return {
          data: [
            {
              id: 'expense1',
              amount: 500,
              date: new Date()
            }
          ],
          loading: false
        };
      }
      return { data: [], loading: false };
    });

    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('Financial Performance')).toBeInTheDocument();
    });
  });

  it('shows empty state messages when no data', async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText(/No financial data available yet/)).toBeInTheDocument();
    });
  });

  it('calculates KPIs correctly', async () => {
    mockUseFirestore.mockImplementation((collection) => {
      switch (collection) {
        case 'sales':
          return {
            data: [
              { totalAmount: 1000, paidAmount: 800, saleDate: new Date() },
              { totalAmount: 500, paidAmount: 500, saleDate: new Date() }
            ],
            loading: false
          };
        case 'expenses':
          return {
            data: [
              { amount: 300, date: new Date() },
              { amount: 200, date: new Date() }
            ],
            loading: false
          };
        case 'yields':
          return {
            data: [
              { quantity: 100, date: new Date() },
              { quantity: 150, date: new Date() }
            ],
            loading: false
          };
        default:
          return { data: [], loading: false };
      }
    });

    render(<Dashboard />);

    await waitFor(() => {
      // Total Revenue: 1000 + 500 = 1500
      // Total Expenses: 300 + 200 = 500  
      // Net Profit: 1500 - 500 = 1000
      // Total Yield: 100 + 150 = 250
      
      expect(screen.getByText('₹1,500')).toBeInTheDocument(); // Revenue
      expect(screen.getByText('₹1,000')).toBeInTheDocument(); // Profit
      expect(screen.getByText('250 kg')).toBeInTheDocument(); // Yield
    });
  });
});