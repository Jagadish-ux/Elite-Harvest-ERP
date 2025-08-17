import React from 'react';

interface LoadingSkeletonProps {
  type?: 'card' | 'table' | 'chart' | 'list';
  count?: number;
  className?: string;
}

const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({ type = 'card', count = 3, className = '' }) => {
  const renderCardSkeleton = () => (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6 animate-pulse">
      <div className="flex items-center space-x-4">
        <div className="w-16 h-16 skeleton rounded-2xl"></div>
        <div className="flex-1 space-y-3">
          <div className="skeleton h-6 w-3/4 rounded-xl"></div>
          <div className="skeleton h-4 w-1/2 rounded-xl"></div>
        </div>
      </div>
      <div className="space-y-3">
        <div className="skeleton h-4 w-full rounded-xl"></div>
        <div className="skeleton h-4 w-2/3 rounded-xl"></div>
      </div>
    </div>
  );

  const renderTableSkeleton = () => (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
      <div className="skeleton h-8 w-1/3 rounded-xl mb-6"></div>
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center space-x-4">
            <div className="skeleton w-12 h-12 rounded-xl"></div>
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-full rounded-xl"></div>
              <div className="skeleton h-3 w-2/3 rounded-xl"></div>
            </div>
            <div className="skeleton w-20 h-8 rounded-xl"></div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderChartSkeleton = () => (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
      <div className="skeleton h-6 w-1/4 rounded-xl mb-6"></div>
      <div className="h-80 skeleton rounded-2xl"></div>
    </div>
  );

  const renderListSkeleton = () => (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 flex items-center space-x-4 animate-pulse">
          <div className="skeleton w-12 h-12 rounded-xl"></div>
          <div className="flex-1 space-y-2">
            <div className="skeleton h-5 w-3/4 rounded-xl"></div>
            <div className="skeleton h-4 w-1/2 rounded-xl"></div>
          </div>
          <div className="skeleton w-24 h-8 rounded-xl"></div>
        </div>
      ))}
    </div>
  );

  const renderSkeleton = () => {
    switch (type) {
      case 'table':
        return renderTableSkeleton();
      case 'chart':
        return renderChartSkeleton();
      case 'list':
        return renderListSkeleton();
      default:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: count }).map((_, i) => (
              <div key={i}>{renderCardSkeleton()}</div>
            ))}
          </div>
        );
    }
  };

  return <div className={`fade-in ${className}`} role="status" aria-label="Loading content">{renderSkeleton()}</div>;
};

export default LoadingSkeleton;