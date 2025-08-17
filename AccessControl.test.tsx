import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AccessControl from '../../components/AccessControl';

// Mock the useAuth hook
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: vi.fn()
}));

import { useAuth } from '../../contexts/AuthContext';

describe('AccessControl Component', () => {
  const mockUseAuth = useAuth as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders children when user has required role', () => {
    mockUseAuth.mockReturnValue({
      currentUser: {
        id: 'test-user',
        email: 'admin@test.com',
        name: 'Test Admin',
        role: 'admin'
      }
    });

    render(
      <AccessControl roles={['admin']}>
        <button>Admin Only Button</button>
      </AccessControl>
    );

    expect(screen.getByText('Admin Only Button')).toBeInTheDocument();
  });

  it('does not render children when user lacks required role', () => {
    mockUseAuth.mockReturnValue({
      currentUser: {
        id: 'test-user',
        email: 'employee@test.com',
        name: 'Test Employee',
        role: 'employee'
      }
    });

    render(
      <AccessControl roles={['admin']}>
        <button>Admin Only Button</button>
      </AccessControl>
    );

    expect(screen.queryByText('Admin Only Button')).not.toBeInTheDocument();
  });

  it('renders fallback when user lacks required role', () => {
    mockUseAuth.mockReturnValue({
      currentUser: {
        id: 'test-user',
        email: 'employee@test.com',
        name: 'Test Employee',
        role: 'employee'
      }
    });

    render(
      <AccessControl roles={['admin']} fallback={<div>Access Denied</div>}>
        <button>Admin Only Button</button>
      </AccessControl>
    );

    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.queryByText('Admin Only Button')).not.toBeInTheDocument();
  });

  it('does not render children when user is not authenticated', () => {
    mockUseAuth.mockReturnValue({
      currentUser: null
    });

    render(
      <AccessControl roles={['admin', 'employee']}>
        <button>Protected Button</button>
      </AccessControl>
    );

    expect(screen.queryByText('Protected Button')).not.toBeInTheDocument();
  });

  it('works with multiple roles', () => {
    mockUseAuth.mockReturnValue({
      currentUser: {
        id: 'test-user',
        email: 'employee@test.com',
        name: 'Test Employee',
        role: 'employee'
      }
    });

    render(
      <AccessControl roles={['admin', 'employee']}>
        <button>Multi-Role Button</button>
      </AccessControl>
    );

    expect(screen.getByText('Multi-Role Button')).toBeInTheDocument();
  });
});