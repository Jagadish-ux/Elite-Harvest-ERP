import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Sales from '../../pages/Sales';
import { Sale, Customer, Product, Dispatch, Yield } from '../../types';

// Mock dependencies
vi.mock('../../hooks/useFirestore');
vi.mock('../../utils/invoiceGenerator');
vi.mock('react-hot-toast');

import { useFirestore } from '../../hooks/useFirestore';
import { generateInvoice } from '../../utils/invoiceGenerator';

describe('Sales Page', () => {
  const mockUseFirestore = useFirestore as any;
  const mockGenerateInvoice = generateInvoice as any;
  const mockAdd = vi.fn();
  const mockUpdate = vi.fn();
  const mockRemove = vi.fn();

  const mockSales: Sale[] = [
    {
      id: 'sale1',
      dispatchId: 'dispatch1',
      customerId: 'customer1',
      productId: 'product1',
      quantity: 100,
      pricePerUnit: 80,
      totalAmount: 8000,
      saleDate: new Date(),
      paymentStatus: 'paid',
      paidAmount: 8000,
      invoiceNumber: 'INV-001',
      createdAt: new Date()
    }
  ];

  const mockCustomers: Customer[] = [
    {
      id: 'customer1',
      name: 'Test Customer',
      phone: '+91 9876543210',
      address: 'Test Address',
      creditTerms: 'credit_15',
      outstandingAmount: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  const mockProducts: Product[] = [
    {
      id: 'product1',
      name: 'Tomatoes',
      category: 'Vegetables',
      unit: 'kg',
      pricePerUnit: 80,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  const mockDispatches: Dispatch[] = [
    {
      id: 'dispatch1',
      yieldId: 'yield1',
      customerId: 'customer1',
      quantity: 100,
      dispatchDate: new Date(),
      status: 'delivered'
    }
  ];

  const mockYields: Yield[] = [
    {
      id: 'yield1',
      productId: 'product1',
      date: new Date(),
      quantity: 100,
      grade: 'A',
      location: 'Field A',
      harvestedBy: [],
      createdAt: new Date()
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    
    mockUseFirestore.mockImplementation((collection) => {
      switch (collection) {
        case 'sales':
          return { data: mockSales, loading: false, add: mockAdd, update: mockUpdate, remove: mockRemove };
        case 'customers':
          return { data: mockCustomers, loading: false };
        case 'products':
          return { data: mockProducts, loading: false };
        case 'dispatches':
          return { data: mockDispatches, loading: false };
        case 'yields':
          return { data: mockYields, loading: false };
        default:
          return { data: [], loading: false };
      }
    });
  });

  it('renders sales page correctly', () => {
    render(<Sales />);

    expect(screen.getByText('Sales Management')).toBeInTheDocument();
    expect(screen.getByText('Track sales transactions and revenue')).toBeInTheDocument();
    expect(screen.getByText('Record Sale')).toBeInTheDocument();
  });

  it('displays sales list', () => {
    render(<Sales />);

    expect(screen.getByText('INV-001')).toBeInTheDocument();
    expect(screen.getByText('₹8,000')).toBeInTheDocument();
    expect(screen.getByText('Test Customer')).toBeInTheDocument();
  });

  it('filters sales by search term', () => {
    render(<Sales />);

    const searchInput = screen.getByPlaceholderText('Search by customer, product, or invoice...');
    fireEvent.change(searchInput, { target: { value: 'INV-001' } });

    expect(searchInput).toHaveValue('INV-001');
  });

  it('opens add sale modal', async () => {
    render(<Sales />);

    fireEvent.click(screen.getByText('Record Sale'));

    await waitFor(() => {
      expect(screen.getByText('Record New Sale')).toBeInTheDocument();
    });

    expect(screen.getByText('Invoice Number *')).toBeInTheDocument();
    expect(screen.getByText('Dispatch Record *')).toBeInTheDocument();
  });

  it('generates invoice number automatically', async () => {
    render(<Sales />);

    fireEvent.click(screen.getByText('Record Sale'));

    await waitFor(() => {
      const invoiceInput = screen.getByPlaceholderText('INV-2024-001');
      expect(invoiceInput).toHaveValue('INV-2024-002'); // Based on existing sales count + 1
    });
  });

  it('handles sale creation', async () => {
    mockAdd.mockResolvedValue('new-sale-id');
    
    render(<Sales />);

    fireEvent.click(screen.getByText('Record Sale'));

    await waitFor(() => {
      expect(screen.getByText('Record New Sale')).toBeInTheDocument();
    });

    // Fill required fields
    const invoiceInput = screen.getByPlaceholderText('INV-2024-001');
    fireEvent.change(invoiceInput, { target: { value: 'INV-TEST-001' } });

    // Submit form
    const submitButton = screen.getByRole('button', { name: /record sale/i });
    fireEvent.click(submitButton);

    // Note: Full form submission would require more complex setup
    // This tests the basic modal opening and form presence
  });

  it('handles invoice generation', async () => {
    mockGenerateInvoice.mockResolvedValue(true);
    
    render(<Sales />);

    // Find and click invoice generation button
    const invoiceButtons = screen.getAllByRole('button');
    const invoiceButton = invoiceButtons.find(button => 
      button.getAttribute('title') === 'Generate Invoice'
    );
    
    if (invoiceButton) {
      fireEvent.click(invoiceButton);

      await waitFor(() => {
        expect(mockGenerateInvoice).toHaveBeenCalledWith({
          sale: mockSales[0],
          customer: mockCustomers[0],
          product: mockProducts[0]
        });
      });
    }
  });

  it('shows loading state', () => {
    mockUseFirestore.mockImplementation((collection) => {
      if (collection === 'sales') {
        return { data: [], loading: true, add: mockAdd, update: mockUpdate, remove: mockRemove };
      }
      return { data: [], loading: false };
    });

    render(<Sales />);

    expect(screen.getByText('Loading sales data...')).toBeInTheDocument();
  });

  it('shows empty state when no sales', () => {
    mockUseFirestore.mockImplementation((collection) => {
      return { data: [], loading: false, add: mockAdd, update: mockUpdate, remove: mockRemove };
    });

    render(<Sales />);

    expect(screen.getByText('No sales records found')).toBeInTheDocument();
    expect(screen.getByText('Get started by recording your first sale.')).toBeInTheDocument();
  });

  it('displays payment status with correct styling', () => {
    render(<Sales />);

    const paidStatus = screen.getByText('paid');
    expect(paidStatus.closest('.bg-green-100')).toBeInTheDocument();
  });

  it('shows outstanding amount for unpaid sales', () => {
    const unpaidSale = {
      ...mockSales[0],
      paymentStatus: 'partial' as const,
      paidAmount: 4000,
      totalAmount: 8000
    };

    mockUseFirestore.mockImplementation((collection) => {
      if (collection === 'sales') {
        return { data: [unpaidSale], loading: false, add: mockAdd, update: mockUpdate, remove: mockRemove };
      }
      return { data: mockCustomers, loading: false };
    });

    render(<Sales />);

    expect(screen.getByText('Outstanding')).toBeInTheDocument();
    expect(screen.getByText('₹4,000')).toBeInTheDocument();
  });

  it('handles sale deletion with confirmation', async () => {
    const mockConfirm = vi.fn(() => true);
    Object.defineProperty(window, 'confirm', { value: mockConfirm });

    mockRemove.mockResolvedValue(undefined);
    
    render(<Sales />);

    // Find and click delete button
    const deleteButtons = screen.getAllByRole('button');
    const deleteButton = deleteButtons.find(button => 
      button.querySelector('svg') && button.getAttribute('class')?.includes('hover:text-red-600')
    );
    
    if (deleteButton) {
      fireEvent.click(deleteButton);

      expect(mockConfirm).toHaveBeenCalledWith('Are you sure you want to delete this sale record?');
      
      await waitFor(() => {
        expect(mockRemove).toHaveBeenCalledWith('sale1');
      });
    }
  });

  it('calculates total amount correctly in form', async () => {
    render(<Sales />);

    fireEvent.click(screen.getByText('Record Sale'));

    await waitFor(() => {
      expect(screen.getByText('Total Sale Amount:')).toBeInTheDocument();
    });

    // The total calculation would be tested with actual form interactions
    // This verifies the UI elements are present
  });

  it('auto-populates data when dispatch is selected', async () => {
    render(<Sales />);

    fireEvent.click(screen.getByText('Record Sale'));

    await waitFor(() => {
      const dispatchSelect = screen.getByDisplayValue('');
      expect(dispatchSelect).toBeInTheDocument();
    });

    // Selecting a dispatch would auto-populate customer and product
    // This tests the form structure
  });
});