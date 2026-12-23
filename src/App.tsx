/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense } from 'react';
import { ConsentBanner } from './components/ConsentBanner';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SeoHead } from './components/SeoHead';
import { AppProvider, useApp } from './context/AppContext';
import { HomePage } from './pages/HomePage';

const SearchModal = lazy(() =>
  import('./components/SearchModal').then((m) => ({ default: m.SearchModal }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const CategoryPage = lazy(() =>
  import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage }))
);
const AboutPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.ContactPage }))
);
const LegalPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.LegalPage }))
);
const DirectoryPage = lazy(() =>
  import('./pages/LandingGuidesPages').then((m) => ({ default: m.DirectoryPage }))
);
const GuideDetailPage = lazy(() =>
  import('./pages/LandingGuidesPages').then((m) => ({ default: m.GuideDetailPage }))
);
const GuidesListPage = lazy(() =>
  import('./pages/LandingGuidesPages').then((m) => ({ default: m.GuidesListPage }))
);
const LandingCategoryPage = lazy(() =>
  import('./pages/LandingGuidesPages').then((m) => ({ default: m.LandingCategoryPage }))
);
const HtmlSitemapPage = lazy(() =>
  import('./pages/LandingGuidesPages').then((m) => ({ default: m.HtmlSitemapPage }))
);
const ToolPage = lazy(() =>
  import('./pages/ToolPage').then((m) => ({ default: m.ToolPage }))
);
const ExpiredFilePage = lazy(() =>
  import('./pages/ExpiredFilePage').then((m) => ({ default: m.ExpiredFilePage }))
);

function RouteFallback() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-16 min-h-[60vh] flex items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" aria-label="Loading page" />
    </div>
  );
}

function AppRouter() {
  const { pathname, tools, siteConfig, navigate, searchOpen } = useApp();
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
  } else if (cleanPath === '/image-to-pdf') {
    page = <LandingCategoryPage path="/image-to-pdf" />;
  } else if (cleanPath === '/pdf-to-image') {
    page = <LandingCategoryPage path="/pdf-to-image" />;
  } else if (cleanPath === '/directory') {
    page = <DirectoryPage />;
  } else if (cleanPath === '/sitemap') {
    page = <HtmlSitemapPage />;
  } else if (cleanPath === '/guides') {
    page = <GuidesListPage />;
  } else if (cleanPath.startsWith('/guides/')) {
    page = <GuideDetailPage slug={cleanPath.slice('/guides/'.length)} />;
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
  } else if (cleanPath === '/expired') {
    page = <ExpiredFilePage />;
  } else if (cleanPath.startsWith('/files/')) {
    page = <ExpiredFilePage fileId={cleanPath.slice('/files/'.length)} />;
  } else if (cleanPath === '/admin') {
    return (
      <div className="min-h-screen bg-[#F9FAFB] text-[#111827] dark:bg-[#0B1120] dark:text-[#F1F5F9]">
        <Suspense fallback={<RouteFallback />}>
          <AdminPage />
        </Suspense>
      </div>
    );
  } else {
    const tool = tools.find((t) => t.path === cleanPath && t.enabled);
    if (tool) {
      page = <ToolPage tool={tool} />;
    } else {
      page = (
        <div className="mx-auto max-w-lg px-4 py-12 text-center">
          <SeoHead
            title="Page Not Found"
            description="The requested page or tool could not be found on iLoveTools."
            canonicalPath={cleanPath}
            noIndex
          />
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
      <main className="flex-1">
        <Suspense fallback={<RouteFallback />}>{page}</Suspense>
      </main>
      <Footer />
      {searchOpen && (
        <Suspense fallback={null}>
          <SearchModal />
        </Suspense>
      )}
      <ConsentBanner />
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
