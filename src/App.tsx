/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SearchModal } from './components/SearchModal';
import { AppProvider, useApp } from './context/AppContext';
import { AdminPage } from './pages/AdminPage';
import { CategoryPage } from './pages/CategoryPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, LegalPage } from './pages/InfoPages';
import { ToolPage } from './pages/ToolPage';

function AppRouter() {
  const { pathname, tools, siteConfig, navigate } = useApp();
  const cleanPath = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';

  let page: React.ReactNode;
  if (cleanPath === '/') {
    page = <HomePage />;
  } else if (cleanPath === '/all-tools') {
    page = <CategoryPage category="all" />;
  } else if (cleanPath === '/pdf-tools') {
    page = <CategoryPage category="pdf" />;
  } else if (cleanPath === '/image-tools') {
    page = <CategoryPage category="image" />;
  } else if (cleanPath === '/qr-tools') {
    page = <CategoryPage category="qr" />;
  } else if (cleanPath === '/url-tools') {
    page = <CategoryPage category="url" />;
  } else if (cleanPath === '/text-tools') {
    page = <CategoryPage category="text" />;
  } else if (cleanPath === '/developer-tools') {
    page = <CategoryPage category="dev" />;
  } else if (cleanPath === '/about') {
    page = <AboutPage />;
  } else if (cleanPath === '/contact') {
    page = <ContactPage />;
  } else if (cleanPath === '/privacy-policy') {
    page = <LegalPage type="privacy" />;
  } else if (cleanPath === '/terms-of-service') {
    page = <LegalPage type="terms" />;
  } else if (cleanPath === '/cookie-policy') {
    page = <LegalPage type="cookies" />;
  } else if (cleanPath === '/admin') {
    return (
      <div className="min-h-screen bg-[#F9FAFB] text-[#111827] dark:bg-[#0B1120] dark:text-[#F1F5F9]">
        <AdminPage />
      </div>
    );
  } else {
    const tool = tools.find((t) => t.path === cleanPath && t.enabled);
    if (tool) {
      page = <ToolPage tool={tool} />;
    } else {
      page = (
        <div className="mx-auto max-w-lg px-4 py-20 text-center">
          <p className="font-mono text-xs font-semibold text-[var(--brand-accent,#2563EB)]">404</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#111827] dark:text-white">Page not found</h1>
          <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">
            The tool or page you requested could not be found or has been disabled by the administrator.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Go back home
          </button>
        </div>
      );
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#111827] dark:bg-[#0B1120] dark:text-[#F1F5F9]">
      <Navbar />
      {siteConfig.maintenanceMode && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-900 px-4 py-2.5 text-center text-xs sm:text-sm font-medium text-amber-900 dark:text-amber-200">
          {siteConfig.maintenanceMessage}
        </div>
      )}
      <main className="flex-1">{page}</main>
      <Footer />
      <SearchModal />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
