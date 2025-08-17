import React, { useEffect, useRef, ReactNode } from 'react';
import { X } from 'lucide-react';

// Skip to main content link
export const SkipLink: React.FC = () => (
  <a
    href="#main-content"
    className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-emerald-600 text-white px-4 py-2 rounded-lg z-50 font-medium"
  >
    Skip to main content
  </a>
);

// Live region for announcements
interface LiveRegionProps {
  message: string;
  priority?: 'polite' | 'assertive';
  id?: string;
}

export const LiveRegion: React.FC<LiveRegionProps> = ({ 
  message, 
  priority = 'polite',
  id = 'live-region'
}) => (
  <div
    id={id}
    aria-live={priority}
    aria-atomic="true"
    className="sr-only"
  >
    {message}
  </div>
);

// Accessible input component
interface AccessibleInputProps {
  label: string;
  id: string;
  error?: string;
  helpText?: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
}

export const AccessibleInput: React.FC<AccessibleInputProps> = ({
  label,
  id,
  error,
  helpText,
  required = false,
  type = 'text',
  placeholder,
  value,
  onChange,
  className = '',
  ...props
}) => {
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;

  return (
    <div className="space-y-2">
      <label 
        htmlFor={id}
        className="block text-gray-900 font-semibold"
      >
        {label}
        {required && (
          <span className="text-red-500 ml-1" aria-label="required">*</span>
        )}
      </label>
      
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        aria-describedby={`${helpText ? helpId : ''} ${error ? errorId : ''}`.trim()}
        aria-invalid={error ? 'true' : 'false'}
        aria-required={required}
        className={`w-full px-4 py-3 border rounded-xl transition-all duration-300 ${
          error 
            ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500' 
            : 'border-gray-200 focus:ring-emerald-500 focus:border-emerald-500'
        } ${className}`}
        {...props}
      />
      
      {helpText && (
        <p id={helpId} className="text-sm text-gray-600">
          {helpText}
        </p>
      )}
      
      {error && (
        <p id={errorId} className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

// Accessible select component
interface AccessibleSelectProps {
  label: string;
  id: string;
  error?: string;
  helpText?: string;
  required?: boolean;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: ReactNode;
  className?: string;
}

export const AccessibleSelect: React.FC<AccessibleSelectProps> = ({
  label,
  id,
  error,
  helpText,
  required = false,
  value,
  onChange,
  children,
  className = '',
  ...props
}) => {
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;

  return (
    <div className="space-y-2">
      <label 
        htmlFor={id}
        className="block text-gray-900 font-semibold"
      >
        {label}
        {required && (
          <span className="text-red-500 ml-1" aria-label="required">*</span>
        )}
      </label>
      
      <select
        id={id}
        value={value}
        onChange={onChange}
        aria-describedby={`${helpText ? helpId : ''} ${error ? errorId : ''}`.trim()}
        aria-invalid={error ? 'true' : 'false'}
        aria-required={required}
        className={`w-full px-4 py-3 border rounded-xl transition-all duration-300 ${
          error 
            ? 'border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500' 
            : 'border-gray-200 focus:ring-emerald-500 focus:border-emerald-500'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      
      {helpText && (
        <p id={helpId} className="text-sm text-gray-600">
          {helpText}
        </p>
      )}
      
      {error && (
        <p id={errorId} className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

// Accessible modal with focus management
interface AccessibleModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}

export const AccessibleModal: React.FC<AccessibleModalProps> = ({ 
  isOpen, 
  onClose, 
  title, 
  children,
  className = ''
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Store previous focus
      previousFocusRef.current = document.activeElement as HTMLElement;
      
      // Focus modal
      modalRef.current?.focus();
      
      // Trap focus within modal
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
        
        if (e.key === 'Tab') {
          trapFocus(e, modalRef.current);
        }
      };
      
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    } else {
      // Restore previous focus
      previousFocusRef.current?.focus();
    }
  }, [isOpen, onClose]);

  const trapFocus = (e: KeyboardEvent, container: HTMLElement | null) => {
    if (!container) return;

    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className={`bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${className}`}
        tabIndex={-1}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 id="modal-title" className="text-2xl font-bold text-gray-900">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-300"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};

// Accessible status badge
interface AccessibleStatusBadgeProps {
  status: string;
  label: string;
  variant?: 'success' | 'warning' | 'error' | 'info';
  icon?: ReactNode;
}

export const AccessibleStatusBadge: React.FC<AccessibleStatusBadgeProps> = ({ 
  status, 
  label, 
  variant = 'info',
  icon 
}) => {
  const getVariantClasses = (variant: string) => {
    switch (variant) {
      case 'success': return 'bg-green-100 text-green-800 border-green-200';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'error': return 'bg-red-100 text-red-800 border-red-200';
      case 'info': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <span 
      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getVariantClasses(variant)}`}
      role="status"
      aria-label={`${label}: ${status}`}
    >
      {icon && <span className="mr-1" aria-hidden="true">{icon}</span>}
      <span>{status}</span>
    </span>
  );
};

// Accessible data table
interface AccessibleTableProps {
  data: any[];
  columns: { key: string; label: string; sortable?: boolean }[];
  caption: string;
  onSort?: (column: string) => void;
  className?: string;
}

export const AccessibleTable: React.FC<AccessibleTableProps> = ({
  data,
  columns,
  caption,
  onSort,
  className = ''
}) => {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full border-collapse" role="table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className="px-4 py-3 text-left font-semibold text-gray-900"
              >
                {column.sortable && onSort ? (
                  <button
                    onClick={() => onSort(column.key)}
                    className="flex items-center space-x-1 hover:text-gray-700 transition-colors"
                    aria-label={`Sort by ${column.label}`}
                  >
                    <span>{column.label}</span>
                    <span aria-hidden="true">↕</span>
                  </button>
                ) : (
                  column.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr 
              key={rowIndex} 
              className={`border-b border-gray-200 ${
                rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'
              } hover:bg-gray-100 transition-colors`}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className="px-4 py-3 text-gray-700"
                  role="gridcell"
                >
                  {row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      
      {data.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>No data available</p>
        </div>
      )}
    </div>
  );
};

// Focus trap utility hook
export const useFocusTrap = (isActive: boolean) => {
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isActive || !containerRef.current) return;

    const container = containerRef.current;
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    firstElement?.focus();

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActive]);

  return containerRef;
};

// Keyboard shortcuts hook
export const useKeyboardShortcuts = () => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only trigger if no input is focused
      if (document.activeElement?.tagName === 'INPUT' || 
          document.activeElement?.tagName === 'TEXTAREA' ||
          document.activeElement?.tagName === 'SELECT') {
        return;
      }

      // Alt + D for Dashboard
      if (e.altKey && e.key === 'd') {
        e.preventDefault();
        window.location.href = '/dashboard';
      }
      
      // Alt + P for Products
      if (e.altKey && e.key === 'p') {
        e.preventDefault();
        window.location.href = '/products';
      }
      
      // Alt + S for Sales
      if (e.altKey && e.key === 's') {
        e.preventDefault();
        window.location.href = '/sales';
      }
      
      // Alt + C for Customers
      if (e.altKey && e.key === 'c') {
        e.preventDefault();
        window.location.href = '/customers';
      }
      
      // Alt + E for Employees
      if (e.altKey && e.key === 'e') {
        e.preventDefault();
        window.location.href = '/employees';
      }
      
      // Alt + R for Reports
      if (e.altKey && e.key === 'r') {
        e.preventDefault();
        window.location.href = '/reports';
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
};

// Accessible button component
interface AccessibleButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  ariaLabel?: string;
  className?: string;
}

export const AccessibleButton: React.FC<AccessibleButtonProps> = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  ariaLabel,
  className = '',
  ...props
}) => {
  const getVariantClasses = () => {
    switch (variant) {
      case 'primary':
        return 'bg-gradient-to-r from-emerald-500 to-green-600 text-white hover:shadow-lg';
      case 'secondary':
        return 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50';
      case 'danger':
        return 'bg-gradient-to-r from-red-500 to-rose-600 text-white hover:shadow-lg';
      case 'ghost':
        return 'text-gray-600 hover:text-gray-900 hover:bg-gray-100';
      default:
        return 'bg-gray-100 text-gray-700 hover:bg-gray-200';
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm': return 'px-3 py-2 text-sm';
      case 'md': return 'px-4 py-3 text-base';
      case 'lg': return 'px-6 py-4 text-lg';
      default: return 'px-4 py-3 text-base';
    }
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      aria-busy={loading}
      className={`
        inline-flex items-center justify-center font-semibold rounded-xl
        transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed
        ${getVariantClasses()}
        ${getSizeClasses()}
        ${className}
      `}
      {...props}
    >
      {loading && (
        <div className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent mr-2" />
      )}
      {children}
    </button>
  );
};