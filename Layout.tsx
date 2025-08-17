import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Attribution from '../Attribution';
import Sidebar from './Sidebar';
import Header from './Header';
import FloatingActionButton from '../FloatingActionButton';
import AIAssistant from '../AI/AIAssistant';

const Layout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        onOpenAI={() => setAiAssistantOpen(true)}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        
        <main className="flex-1 overflow-auto p-4 md:p-8 page-transition">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
        
        <footer className="glass-header px-4 md:px-8 py-4 border-t border-gray-200">
          <Attribution variant="footer" />
        </footer>
      </div>

      <FloatingActionButton />
      <AIAssistant 
        isOpen={aiAssistantOpen} 
        onClose={() => setAiAssistantOpen(false)} 
      />
    </div>
  );
};

export default Layout;