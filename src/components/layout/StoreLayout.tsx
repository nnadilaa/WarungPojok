import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { TopAnnouncement } from './TopAnnouncement';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

export const StoreLayout: React.FC = () => {
  const { pathname } = useLocation();

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#fcfbf7] dark:bg-[#0c1211] text-stone-900 dark:text-stone-100 wp-theme-surface overflow-x-hidden w-full max-w-full">
      <TopAnnouncement />
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4 sm:pt-6 overflow-x-hidden">
        <div key={pathname} className="animate-fade-slide-up">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
};
