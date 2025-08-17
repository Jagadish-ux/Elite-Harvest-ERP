import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DemoDataProvider } from './contexts/DemoDataContext';
import Layout from './components/Layout/Layout';
import DemoDataBanner from './components/DemoDataBanner';
import LoginForm from './components/Auth/LoginForm';
import RegisterForm from './components/Auth/RegisterForm';
import ForgotPasswordForm from './components/Auth/ForgotPasswordForm';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Customers from './pages/Customers';
import Employees from './pages/Employees';
import Attendance from './pages/Attendance';
import Yield from './pages/Yield';
import Dispatch from './pages/Dispatch';
import Sales from './pages/Sales';
import Expenses from './pages/Expenses';
import Inventory from './pages/Inventory';
import Tasks from './pages/Tasks';
import Reports from './pages/Reports';

// Loading component
const LoadingSpinner: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
    <div className="text-center">
      <div className="relative">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-200 border-t-emerald-600 mx-auto mb-6"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 bg-emerald-600 rounded-full animate-pulse"></div>
        </div>
      </div>
      <h2 className="text-xl font-bold text-gray-900 mb-2">Elite Harvest ERP</h2>
      <p className="text-gray-600 mb-1">Loading your farm management system...</p>
      <p className="text-emerald-600 text-sm font-medium">ROOTED RIGHT. PICKED WITH PRIDE</p>
    </div>
  </div>
);

// Auth wrapper component
const AuthWrapper: React.FC = () => {
  const { currentUser, loading } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Debug logging
  console.log('🔍 AuthWrapper state:', { 
    currentUser: currentUser ? { id: currentUser.id, email: currentUser.email, name: currentUser.name } : null, 
    loading, 
    authMode 
  });

  const handleModeChange = (mode: 'login' | 'register' | 'forgot') => {
    setIsTransitioning(true);
    setTimeout(() => {
      setAuthMode(mode);
      setIsTransitioning(false);
    }, 150);
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!currentUser) {
    console.log('🚪 No current user, showing auth forms');
    if (isTransitioning) {
      return <LoadingSpinner />;
    }

    switch (authMode) {
      case 'register':
        return <RegisterForm onToggleMode={() => handleModeChange('login')} />;
      case 'forgot':
        return <ForgotPasswordForm onBack={() => handleModeChange('login')} />;
      default:
        return (
          <LoginForm
            onToggleMode={() => handleModeChange('register')}
            onForgotPassword={() => handleModeChange('forgot')}
          />
        );
    }
  }

  // Show loading while user data is being set up
  if (currentUser && (!currentUser.name || currentUser.name.trim() === '')) {
    console.log('⏳ User exists but name is missing, showing loading');
    return <LoadingSpinner />;
  }

  console.log('✅ User authenticated, showing main app');
  return (
    <Router>
      <DemoDataProvider>
        <DemoDataBanner />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="products" element={<Products />} />
            <Route path="customers" element={<Customers />} />
            <Route path="employees" element={<Employees />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="yield" element={<Yield />} />
          <Route path="dispatch" element={<Dispatch />} />
          <Route path="sales" element={<Sales />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="tasks" element={<Tasks />} />
            <Route path="reports" element={<Reports />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      </DemoDataProvider>
    </Router>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <div className="app-container">
        <AuthProvider>
          <AuthWrapper />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#ffffff',
                color: '#1f2937',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                fontSize: '14px',
                fontWeight: '500',
              },
              success: {
                duration: 3000,
                style: {
                  background: '#f0fdf4',
                  color: '#166534',
                  border: '1px solid #bbf7d0',
                },
                iconTheme: {
                  primary: '#10B981',
                  secondary: '#ffffff',
                },
              },
              error: {
                duration: 5000,
                style: {
                  background: '#fef2f2',
                  color: '#991b1b',
                  border: '1px solid #fecaca',
                },
                iconTheme: {
                  primary: '#EF4444',
                  secondary: '#ffffff',
                },
              },
              loading: {
                style: {
                  background: '#f0f9ff',
                  color: '#1e40af',
                  border: '1px solid #bfdbfe',
                },
              },
            }}
          />
        </AuthProvider>
      </div>
    </ErrorBoundary>
  );
}

export default App;