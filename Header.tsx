import React from 'react';
import { Menu, Bell, User, LogOut, Search, Shield } from 'lucide-react';
import Logo from '../Logo';
import { useAuth } from '../../contexts/AuthContext';
import { useState, useEffect } from 'react';
import { NotificationService } from '../../services/notificationService';
import NotificationCenter from '../NotificationCenter';

interface HeaderProps {
  onMenuClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { currentUser, logout, isDemoMode } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  
  const notificationService = NotificationService.getInstance();

  useEffect(() => {
    if (currentUser) {
      fetchUnreadCount();
      // Set up periodic refresh
      const interval = setInterval(fetchUnreadCount, 30000); // Every 30 seconds
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  const fetchUnreadCount = async () => {
    if (!currentUser) return;
    
    try {
      const notifications = await notificationService.getUserNotifications(currentUser.id, 50);
      const unread = notifications.filter(n => !n.read).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Error fetching notification count:', error);
    }
  };

  return (
    <>
      <header className="bg-white/95 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-40 shadow-sm">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={onMenuClick}
            className="p-2 rounded-xl text-gray-800 hover:text-gray-900 hover:bg-gray-100 lg:hidden transition-all duration-300"
          >
            <Menu className="h-6 w-6" />
          </button>
          
          {/* Logo for mobile */}
          <div className="lg:hidden">
            <Logo size="sm" showText={true} showTagline={false} />
          </div>
          
          {/* Global Search Bar */}
          <div className="hidden lg:flex items-center">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search anything..."
                className="pl-12 pr-6 py-3 w-80 xl:w-96 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-600 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {isDemoMode && (
            <div className="hidden sm:flex items-center px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200">
              <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></div>
              <span className="text-blue-700 text-xs font-medium">Demo Mode</span>
            </div>
          )}
          
          <button 
            onClick={() => setShowNotifications(true)}
            className="relative p-3 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-all duration-300"
          >
            <Bell className="h-6 w-6" />
            {unreadCount > 0 && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              </div>
            )}
          </button>
          
          <div className="flex items-center space-x-4 pl-4 border-l border-gray-200">
            <div className="flex items-center space-x-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-r ${
                currentUser?.role === 'admin' 
                  ? 'from-purple-500 to-pink-600' 
                  : 'from-emerald-500 to-green-600'
              } flex items-center justify-center shadow-lg`}>
                {currentUser?.role === 'admin' ? (
                  <Shield className="h-5 w-5 text-white" />
                ) : (
                  <User className="h-5 w-5 text-white" />
                )}
              </div>
              <div className="hidden md:block">
                <p className="text-gray-900 font-bold text-sm">{currentUser?.name}</p>
                <div className="flex items-center space-x-2">
                  <p className="text-gray-600 text-xs capitalize font-medium">{currentUser?.role}</p>
                  {currentUser?.role === 'admin' && (
                    <span className="px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                      Admin
                    </span>
                  )}
                </div>
              </div>
            </div>
            
            <button
              onClick={logout}
              className="p-2 rounded-xl text-gray-600 hover:text-red-600 hover:bg-red-50 transition-all duration-300"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
      
      <NotificationCenter 
        isOpen={showNotifications} 
        onClose={() => setShowNotifications(false)} 
      />
    </>
  );
};

export default Header;