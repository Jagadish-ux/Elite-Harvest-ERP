import React from 'react';
import { Sprout } from 'lucide-react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showTagline?: boolean;
  variant?: 'default' | 'white' | 'dark';
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ 
  size = 'md', 
  showText = true, 
  showTagline = false,
  variant = 'default',
  className = '' 
}) => {
  const sizeClasses = {
    sm: { 
      container: 'w-12 h-12 rounded-xl', 
      logo: 'w-8 h-8', 
      text: 'text-base', 
      tagline: 'text-xs leading-tight',
      spacing: 'space-x-2'
    },
    md: { 
      container: 'w-14 h-14 rounded-xl', 
      logo: 'w-10 h-10', 
      text: 'text-xl', 
      tagline: 'text-xs leading-tight',
      spacing: 'space-x-3'
    },
    lg: { 
      container: 'w-18 h-18 rounded-2xl', 
      logo: 'w-14 h-14', 
      text: 'text-2xl', 
      tagline: 'text-xs leading-tight',
      spacing: 'space-x-3'
    },
    xl: { 
      container: 'w-24 h-24 rounded-3xl', 
      logo: 'w-18 h-18', 
      text: 'text-3xl', 
      tagline: 'text-sm leading-tight',
      spacing: 'space-x-4'
    }
  };

  const variantClasses = {
    default: {
      container: 'bg-white shadow-lg border border-gray-200',
      text: 'text-gray-900',
      tagline: 'text-emerald-600'
    },
    white: {
      container: 'bg-white/10 backdrop-blur-sm border border-white/20 shadow-2xl',
      text: 'text-white',
      tagline: 'text-white/80'
    },
    dark: {
      container: 'bg-gray-900 shadow-lg border border-gray-700',
      text: 'text-white',
      tagline: 'text-gray-300'
    }
  };

  const sizes = sizeClasses[size];
  const variants = variantClasses[variant];

  return (
    <div className={`flex items-center ${sizes.spacing} ${className}`}>
      {/* Logo Container with custom logo */}
      <div className={`${sizes.container} ${variants.container} flex items-center justify-center overflow-hidden`}>
        <img 
          src="/logo.png" 
          alt="Elite Harvest Logo" 
          className={`${sizes.logo} object-contain`}
          onError={(e) => {
            // Fallback to Sprout icon if logo.png fails to load
            const target = e.target as HTMLImageElement;
            target.style.display = 'none';
            const parent = target.parentElement;
            if (parent && !parent.querySelector('.fallback-icon')) {
              const fallbackIcon = document.createElement('div');
              fallbackIcon.className = `fallback-icon ${sizes.logo} flex items-center justify-center`;
              fallbackIcon.innerHTML = `<svg class="w-full h-full text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>`;
              parent.appendChild(fallbackIcon);
            }
          }}
        />
      </div>
      
      {showText && (
        <div className="flex flex-col">
          <h1 className={`${size === 'xl' ? 'text-4xl' : size === 'lg' ? 'text-3xl' : size === 'md' ? 'text-2xl' : 'text-xl'} font-bold ${variants.text} leading-tight`}>
            Elite Harvest
          </h1>
          {showTagline && (
            <p className={`text-xs ${variants.tagline} leading-tight font-medium tracking-wide mt-0.5`}>
              ROOTED RIGHT. PICKED WITH PRIDE
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;