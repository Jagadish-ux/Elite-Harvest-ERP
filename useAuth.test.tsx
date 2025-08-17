import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthProvider, useAuth } from '../../contexts/AuthContext';
import { ReactNode } from 'react';

// Mock Firebase Auth
const mockSignInWithEmailAndPassword = vi.fn();
const mockCreateUserWithEmailAndPassword = vi.fn();
const mockSignOut = vi.fn();
const mockSendPasswordResetEmail = vi.fn();
const mockOnAuthStateChanged = vi.fn();

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(),
  signInWithEmailAndPassword: mockSignInWithEmailAndPassword,
  createUserWithEmailAndPassword: mockCreateUserWithEmailAndPassword,
  signOut: mockSignOut,
  sendPasswordResetEmail: mockSendPasswordResetEmail,
  onAuthStateChanged: mockOnAuthStateChanged,
  connectAuthEmulator: vi.fn()
}));

// Mock Firestore
const mockGetDoc = vi.fn();
const mockSetDoc = vi.fn();

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  getDoc: mockGetDoc,
  setDoc: mockSetDoc,
  enableNetwork: vi.fn(),
  disableNetwork: vi.fn()
}));

// Mock Firebase config
vi.mock('../../config/firebase', () => ({
  auth: {},
  db: {},
  DEMO_MODE: true
}));

// Mock services
vi.mock('../../services/auditService', () => ({
  AuditService: {
    getInstance: () => ({
      logAction: vi.fn()
    })
  }
}));

// Mock toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn()
  }
}));

describe('useAuth Hook', () => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AuthProvider>{children}</AuthProvider>
  );

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Default mock for onAuthStateChanged
    mockOnAuthStateChanged.mockImplementation((auth, callback) => {
      // Simulate no user initially
      setTimeout(() => callback(null), 0);
      return vi.fn(); // Unsubscribe function
    });
  });

  it('should initialize with loading state', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.loading).toBe(true);
    expect(result.current.currentUser).toBeNull();
    expect(result.current.firebaseUser).toBeNull();
  });

  it('should handle successful login', async () => {
    const mockUser = {
      uid: 'test-uid',
      email: 'test@example.com'
    };

    const mockUserDoc = {
      exists: () => true,
      data: () => ({
        name: 'Test User',
        role: 'admin',
        createdAt: { toDate: () => new Date() },
        updatedAt: { toDate: () => new Date() }
      })
    };

    mockSignInWithEmailAndPassword.mockResolvedValue({ user: mockUser });
    mockGetDoc.mockResolvedValue(mockUserDoc);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.login('test@example.com', 'password123');
    });

    expect(mockSignInWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'test@example.com',
      'password123'
    );
  });

  it('should handle login errors', async () => {
    mockSignInWithEmailAndPassword.mockRejectedValue(new Error('Invalid credentials'));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await expect(
      act(async () => {
        await result.current.login('test@example.com', 'wrongpassword');
      })
    ).rejects.toThrow('Invalid credentials');
  });

  it('should handle successful registration', async () => {
    const mockUser = {
      uid: 'new-user-uid',
      email: 'newuser@example.com'
    };

    mockCreateUserWithEmailAndPassword.mockResolvedValue({ user: mockUser });
    mockSetDoc.mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.register('newuser@example.com', 'password123', 'New User', 'admin');
    });

    expect(mockCreateUserWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'newuser@example.com',
      'password123'
    );

    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        name: 'New User',
        role: 'admin',
        email: 'newuser@example.com'
      })
    );
  });

  it('should handle registration errors', async () => {
    mockCreateUserWithEmailAndPassword.mockRejectedValue(new Error('Email already in use'));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await expect(
      act(async () => {
        await result.current.register('existing@example.com', 'password123', 'User', 'admin');
      })
    ).rejects.toThrow('Email already in use');
  });

  it('should handle successful logout', async () => {
    mockSignOut.mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.logout();
    });

    expect(mockSignOut).toHaveBeenCalled();
  });

  it('should handle password reset', async () => {
    mockSendPasswordResetEmail.mockResolvedValue(undefined);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.resetPassword('test@example.com');
    });

    expect(mockSendPasswordResetEmail).toHaveBeenCalledWith(
      expect.anything(),
      'test@example.com'
    );
  });

  it('should handle auth state changes', async () => {
    const mockUser = {
      uid: 'test-uid',
      email: 'test@example.com'
    };

    const mockUserDoc = {
      exists: () => true,
      data: () => ({
        name: 'Test User',
        role: 'admin',
        createdAt: { toDate: () => new Date() },
        updatedAt: { toDate: () => new Date() }
      })
    };

    mockOnAuthStateChanged.mockImplementation((auth, callback) => {
      setTimeout(() => callback(mockUser), 0);
      return vi.fn();
    });

    mockGetDoc.mockResolvedValue(mockUserDoc);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.currentUser).toMatchObject({
      id: 'test-uid',
      email: 'test@example.com',
      name: 'Test User',
      role: 'admin'
    });
  });

  it('should handle demo mode correctly', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isDemoMode).toBe(true);
  });

  it('should handle offline mode in demo', async () => {
    const mockUser = {
      uid: 'test-uid',
      email: 'test@example.com'
    };

    mockOnAuthStateChanged.mockImplementation((auth, callback) => {
      setTimeout(() => callback(mockUser), 0);
      return vi.fn();
    });

    // Simulate Firestore error (offline)
    mockGetDoc.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.currentUser).toMatchObject({
      id: 'test-uid',
      email: 'test@example.com',
      name: 'Demo Admin',
      role: 'admin'
    });
  });

  describe('singleton behavior', () => {
    it('should maintain consistent auth state across multiple hook instances', async () => {
      const { result: result1 } = renderHook(() => useAuth(), { wrapper });
      const { result: result2 } = renderHook(() => useAuth(), { wrapper });

      await waitFor(() => {
        expect(result1.current.loading).toBe(false);
        expect(result2.current.loading).toBe(false);
      });

      expect(result1.current.currentUser).toEqual(result2.current.currentUser);
      expect(result1.current.isDemoMode).toEqual(result2.current.isDemoMode);
    });
  });
});