import React from 'react';
import { Heart, Code, Leaf } from 'lucide-react';

interface AttributionProps {
  variant?: 'footer' | 'compact' | 'detailed';
  className?: string;
}

const Attribution: React.FC<AttributionProps> = ({ variant = 'footer', className = '' }) => {
  const currentYear = new Date().getFullYear();

  if (variant === 'compact') {
    return (
      <div className={`text-center text-sm text-gray-500 ${className}`}>
        <p>© {currentYear} Elite Harvest. All rights reserved.</p>
        <p className="text-xs text-gray-400 mt-0.5">Nurtured by SMR Agro Ventures</p>
      </div>
    );
  }

  if (variant === 'detailed') {
    return (
      <div className={`text-center space-y-4 ${className}`}>
        <div className="flex items-center justify-center space-x-2 text-gray-600">
          <img src="/logo.png" alt="Elite Harvest" className="w-6 h-6" />
          <span className="font-semibold text-lg">Elite Harvest</span>
          <span>•</span>
          <span>Smart Farm Management System</span>
        </div>
        
        <div className="text-emerald-600 font-medium text-xs">
          ROOTED RIGHT. PICKED WITH PRIDE
        </div>
        
        <div className="flex items-center justify-center space-x-1 text-sm text-gray-500">
          <span>Made with</span>
          <Heart className="h-4 w-4 text-red-500 fill-current" />
          <span>for modern farming</span>
        </div>

        <div className="flex items-center justify-center space-x-4 text-xs text-gray-400">
          <div className="flex items-center space-x-1">
            <Code className="h-3 w-3" />
            <span>Built with React & TypeScript</span>
          </div>
          <span>•</span>
          <span>© {currentYear} Elite Harvest</span>
        </div>

        <div className="text-xs text-gray-500 font-medium">
          <p>Nurtured by SMR Agro Ventures</p>
          <p className="mt-1 text-gray-400">Version 1.0.0 • Licensed under MIT</p>
        </div>
      </div>
    );
  }

  // Default footer variant
  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 text-sm ${className}`}>
      <div className="flex items-center space-x-2">
        <img 
          src="/logo.png" 
          alt="Elite Harvest" 
          className="w-5 h-5 object-contain"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.style.display = 'none';
          }}
        />
        <span className="text-gray-600">© {currentYear} Elite Harvest. All rights reserved.</span>
      </div>
      <div className="flex items-center space-x-1 text-gray-500">
        <span>Nurtured by</span>
        <span className="font-semibold text-emerald-600">SMR Agro Ventures</span>
      </div>
    </div>
  );
};

export default Attribution;