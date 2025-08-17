import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useFirestore } from '../../hooks/useFirestore';
import toast from 'react-hot-toast';

// Mock dependencies
vi.mock('react-hot-toast');
vi.mock('../../contexts/AuthContext');
vi.mock('../../services/auditService');
vi.mock('../../services/dataQualityService');

// Mock Firestore
const mockOnSnapshot = vi.fn();
const mockAddDoc = vi.fn();
const mockUpdateDoc = vi.fn();
const mockDeleteDoc = vi.fn();
const mockGetDoc = vi.fn();
const mockGetDocs = vi.fn();

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  addDoc: mockAddDoc,
  updateDoc: mockUpdateDoc,
  deleteDoc: mockDeleteDoc,
  getDocs: mockGetDocs,
  getDoc: mockGetDoc,
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  onSnapshot: mockOnSnapshot,
  Timestamp: {
    now: vi.fn(() => ({ toDate: () => new Date() }))
  }
}));

describe('useFirestore Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default mock implementations
    mockOnSnapshot.mockImplementation((query, callback) => {
      // Simulate successful data fetch
      setTimeout(() => {
        callback({
          docs: [
            {
              id: 'test-id-1',
              data: () => ({
                name: 'Test Product 1',
                category: 'Vegetables',
                createdAt: { toDate: () => new Date() }
              })
            },
            {
              id: 'test-id-2', 
              data: () => ({
                name: 'Test Product 2',
                category: 'Fruits',
                createdAt: { toDate: () => new Date() }
              })
            }
          ]
        });
      }, 0);
      
      // Return unsubscribe function
      return vi.fn();
    });
  });

  it('should initialize with loading state', () => {
    const { result } = renderHook(() => useFirestore('products'));

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('should load data successfully', async () => {
    const { result } = renderHook(() => useFirestore('products'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toHaveLength(2);
    expect(result.current.data[0]).toMatchObject({
      id: 'test-id-1',
      name: 'Test Product 1',
      category: 'Vegetables'
    });
  });

  it('should handle add operation successfully', async () => {
    mockAddDoc.mockResolvedValue({ id: 'new-product-id' });
    
    const { result } = renderHook(() => useFirestore('products'));

    await act(async () => {
      const id = await result.current.add({
        name: 'New Product',
        category: 'Vegetables',
        unit: 'kg',
        pricePerUnit: 50
      });

      expect(id).toBe('new-product-id');
    });

    expect(mockAddDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        name: 'New Product',
        category: 'Vegetables',
        unit: 'kg',
        pricePerUnit: 50
      })
    );
    expect(toast.success).toHaveBeenCalledWith('product added successfully!');
  });

  it('should handle update operation successfully', async () => {
    mockUpdateDoc.mockResolvedValue(undefined);
    
    const { result } = renderHook(() => useFirestore('products'));

    await act(async () => {
      await result.current.update('product-id', {
        name: 'Updated Product',
        pricePerUnit: 75
      });
    });

    expect(mockUpdateDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        name: 'Updated Product',
        pricePerUnit: 75
      })
    );
    expect(toast.success).toHaveBeenCalledWith('product updated successfully!');
  });

  it('should handle delete operation successfully', async () => {
    mockDeleteDoc.mockResolvedValue(undefined);
    
    const { result } = renderHook(() => useFirestore('products'));

    await act(async () => {
      await result.current.remove('product-id');
    });

    expect(mockDeleteDoc).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith('product deleted successfully!');
  });

  it('should handle errors gracefully', async () => {
    mockAddDoc.mockRejectedValue(new Error('Network error'));
    
    const { result } = renderHook(() => useFirestore('products'));

    await act(async () => {
      await expect(
        result.current.add({ name: 'Test Product' })
      ).rejects.toThrow('Network error');
    });

    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining('Error adding product')
    );
  });

  it('should handle Firestore connection errors', async () => {
    mockOnSnapshot.mockImplementation((query, callback, errorCallback) => {
      setTimeout(() => {
        errorCallback(new Error('Firestore connection failed'));
      }, 0);
      return vi.fn();
    });

    const { result } = renderHook(() => useFirestore('products'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Firestore connection failed');
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining('Error loading products')
    );
  });

  it('should convert Firestore timestamps to Date objects', async () => {
    mockOnSnapshot.mockImplementation((query, callback) => {
      setTimeout(() => {
        callback({
          docs: [{
            id: 'test-id',
            data: () => ({
              name: 'Test Product',
              createdAt: { toDate: () => new Date('2024-01-01') },
              saleDate: { toDate: () => new Date('2024-01-15') }
            })
          }]
        });
      }, 0);
      return vi.fn();
    });

    const { result } = renderHook(() => useFirestore('sales'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data[0].createdAt).toBeInstanceOf(Date);
    expect(result.current.data[0].saleDate).toBeInstanceOf(Date);
  });

  it('should parse numeric fields correctly', async () => {
    mockOnSnapshot.mockImplementation((query, callback) => {
      setTimeout(() => {
        callback({
          docs: [{
            id: 'test-id',
            data: () => ({
              name: 'Test Product',
              pricePerUnit: '50.75', // String number
              quantity: 100,
              gradeA: '25.5' // String number
            })
          }]
        });
      }, 0);
      return vi.fn();
    });

    const { result } = renderHook(() => useFirestore('products'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data[0].pricePerUnit).toBe(50.75);
    expect(result.current.data[0].quantity).toBe(100);
    expect(result.current.data[0].gradeA).toBe(25.5);
  });
});