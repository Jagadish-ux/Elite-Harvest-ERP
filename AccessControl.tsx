import React from 'react';
import { useAuth } from '../contexts/AuthContext';

interface AccessControlProps {
  roles: ('admin' | 'employee')[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

const AccessControl: React.FC<AccessControlProps> = ({ roles, children, fallback = null }) => {
  const { currentUser } = useAuth();

  if (!currentUser || !roles.includes(currentUser.role)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

export default AccessControl;