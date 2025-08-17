import React from 'react';
import { Database, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useDemoData } from '../contexts/DemoDataContext';

const DemoDataBanner: React.FC = () => {
  const { isOffline, isDemoMode } = useAuth();

  if (!isDemoMode) return null;

  const { isSeeded, isSeeding, seedDemoData } = useDemoData();

  if (!isDemoMode || isSeeded) return null;

  return (
    <div className={`border-l-4 p-4 mb-6 ${
      isOffline 
        ? 'bg-orange-50 border-orange-400' 
        : 'bg-amber-50 border-amber-400'
    }`}>
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-3 flex-1">
          <div className="flex items-center space-x-2">
            <Database className="h-6 w-6" />
        {isOffline ? (
          <AlertTriangle className="h-5 w-5 text-orange-400 mr-3" />
        ) : (
          <Database className="h-5 w-5 text-amber-400 mr-3" />
        )}
          </div>
          <div>
          <h3 className={`text-sm font-medium ${
            isOffline ? 'text-orange-800' : 'text-amber-800'
          }`}>
            {isOffline ? 'Offline Demo Mode' : 'Demo Mode Active'}
          </h3>
          <p className={`text-sm mt-1 ${
            isOffline ? 'text-orange-700' : 'text-amber-700'
          }`}>
            {isOffline ? (
              <>
                Firebase emulators not detected. Running in offline mode with limited functionality.
                <br />
                To enable full demo features, start emulators: <code className="bg-orange-100 px-1 rounded">firebase emulators:start</code>
              </>
            ) : (
              <>
                You are currently viewing demo data. Changes will not be permanently saved.
                <br />
                <Database className="inline h-4 w-4 mr-1" />
                This data is automatically generated for demonstration purposes.
              </>
            )}
          </p>
          </div>
        </div>
        
        <button
          onClick={seedDemoData}
          disabled={isSeeding}
          className="inline-flex items-center px-4 py-2 bg-white text-blue-600 rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm whitespace-nowrap ml-4"
        >
          {isSeeding ? (
            <>
              <Loader2 className="h-4 w-4 sm:mr-2 animate-spin" />
              <span className="hidden sm:inline">Loading...</span>
            </>
          ) : (
            <>
              <Database className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Load Demo Data</span>
              <span className="sm:hidden">Load</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default DemoDataBanner;