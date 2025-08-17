import React, { useState } from 'react';
import { Plus, Package, Users, UserCheck, Sprout, X, Brain } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const FloatingActionButton: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const [isAnimating, setIsAnimating] = useState(false);
  const [showAI, setShowAI] = useState(false);

  const actions = [
    { icon: Package, label: 'Add Product', path: '/products', gradient: 'from-green-500 to-emerald-600' },
    { icon: Users, label: 'Add Customer', path: '/customers', gradient: 'from-purple-500 to-pink-600' },
    { icon: UserCheck, label: 'Add Employee', path: '/employees', gradient: 'from-orange-500 to-red-600' },
    { icon: Sprout, label: 'Record Yield', path: '/yield', gradient: 'from-emerald-500 to-green-600' },
    { icon: Brain, label: 'AI Assistant', action: 'ai', gradient: 'from-purple-500 to-pink-500' },
  ];

  const handleActionClick = (path: string) => {
    if (path === 'ai') {
      setShowAI(true);
    } else {
      navigate(path);
    }
    setIsAnimating(true);
    setIsOpen(false);
    setTimeout(() => setIsAnimating(false), 300);
  };

  const toggleOpen = () => {
    setIsAnimating(true);
    setIsOpen(!isOpen);
    setTimeout(() => setIsAnimating(false), 300);
  };

  return (
    <>
      <div className="fixed bottom-6 right-6 z-50 no-print">
      {/* Action Buttons */}
      {isOpen && (
        <div className="absolute bottom-20 right-0 space-y-3 animate-in slide-in-from-bottom-5 duration-300">
          {actions.map((action, index) => (
            <div
              key={action.label}
              className="flex items-center space-x-3"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="bg-white/95 backdrop-blur-sm border border-gray-200 px-3 py-2 text-gray-900 font-medium text-sm whitespace-nowrap rounded-lg shadow-lg">
                {action.label}
              </div>
              <button
                onClick={() => handleActionClick((action as any).action === 'ai' ? 'ai' : action.path)}
                disabled={isAnimating}
                className={`w-12 h-12 rounded-xl bg-gradient-to-r ${action.gradient} shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 hover:-translate-y-1 disabled:opacity-50`}
              >
                <action.icon className="h-5 w-5 text-white" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main FAB */}
      <button
        onClick={toggleOpen}
        disabled={isAnimating}
        aria-label={isOpen ? 'Close quick actions' : 'Open quick actions'}
        className={`w-14 h-14 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 disabled:opacity-50 ${
          isOpen ? 'rotate-45' : 'hover:-translate-y-1'
        }`}
      >
        {isOpen ? (
          <X className="h-6 w-6 text-white" />
        ) : (
          <Plus className="h-6 w-6 text-white" />
        )}
      </button>
    </div>

      {/* AI Assistant Modal */}
      {showAI && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                  <Brain className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">AI Farm Assistant</h2>
                  <p className="text-gray-600">Intelligent insights for your farm operations</p>
                </div>
              </div>
              <button
                onClick={() => setShowAI(false)}
                className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all duration-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 text-center">
              <p className="text-gray-600">AI Assistant functionality will be available soon!</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingActionButton;