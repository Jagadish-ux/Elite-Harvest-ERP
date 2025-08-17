import React from 'react';
import { NavLink } from 'react-router-dom';
import Logo from '../Logo';
import {
  LayoutDashboard,
  Users,
  Package,
  UserCheck,
  TrendingUp,
  Truck,
  IndianRupee,
  Receipt,
  Package2,
  CheckSquare,
  FileText,
  Sprout,
  X,
  Brain
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, gradient: 'from-emerald-500 to-green-600' },
  { name: 'Products', href: '/products', icon: Package, gradient: 'from-green-500 to-emerald-600' },
  { name: 'Customers', href: '/customers', icon: Users, gradient: 'from-sky-500 to-blue-600' },
  { name: 'Employees', href: '/employees', icon: UserCheck, gradient: 'from-teal-500 to-cyan-600' },
  { name: 'Attendance', href: '/attendance', icon: UserCheck, gradient: 'from-blue-500 to-indigo-600' },
  { name: 'Yield', href: '/yield', icon: Sprout, gradient: 'from-emerald-600 to-green-700' },
  { name: 'Dispatch', href: '/dispatch', icon: Truck, gradient: 'from-cyan-500 to-blue-600' },
  { name: 'Sales', href: '/sales', icon: IndianRupee, gradient: 'from-green-600 to-emerald-700' },
  { name: 'Expenses', href: '/expenses', icon: Receipt, gradient: 'from-red-500 to-rose-600' },
  { name: 'Inventory', href: '/inventory', icon: Package2, gradient: 'from-teal-600 to-cyan-700' },
  { name: 'Tasks', href: '/tasks', icon: CheckSquare, gradient: 'from-sky-600 to-blue-700' },
  { name: 'Reports', href: '/reports', icon: FileText, gradient: 'from-indigo-500 to-purple-600' },
  { name: 'AI Assistant', href: '#', icon: Brain, gradient: 'from-purple-500 to-pink-600', isAI: true },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAI?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, onOpenAI }) => {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-gray-200 transform transition-all duration-300 ease-out lg:translate-x-0 lg:static lg:inset-0 flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } shadow-xl lg:shadow-none`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <Logo size="md" showText={true} showTagline={true} />
          
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        
        {/* Navigation - Scrollable */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 pb-8">
          <div className="space-y-2">
            {navigation.map((item, index) => (
              item.isAI ? (
                <button
                  key={item.name}
                  onClick={() => {
                    onOpenAI?.();
                    onClose();
                  }}
                  className="group flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-300 text-gray-700 hover:text-gray-900 hover:bg-gray-50 w-full"
                >
                  <div className={`mr-3 p-1.5 rounded-lg bg-gradient-to-r ${item.gradient} shadow-sm`}>
                    <item.icon className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-gray-900 font-semibold">{item.name}</span>
                  <div className="ml-auto flex items-center space-x-1 px-2 py-1 rounded-full bg-purple-100">
                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                    <span className="text-purple-700 text-xs font-medium">AI</span>
                  </div>
                </button>
              ) : (
                <NavLink
                  key={item.name}
                  to={item.href}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `group flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all duration-300 ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                    }`
                  }
                >
                  <div className={`mr-3 p-1.5 rounded-lg bg-gradient-to-r ${item.gradient} shadow-sm`}>
                    <item.icon className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-gray-900 font-semibold">{item.name}</span>
                </NavLink>
              )
            ))}
          </div>
        </nav>
      </div>
    </>
  );
};

export default Sidebar;