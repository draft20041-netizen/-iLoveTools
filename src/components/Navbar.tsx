import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPPORTED_LANGUAGES, getLanguageMeta } from '../i18n/translations';
import { getToolIcon } from '../utils/iconMap';
import { Logo } from './Logo';

export function Navbar() {
  const {
    pathname,
    navigate,
    theme,
    toggleTheme,
    language,
    setLanguage,
    t,
    tx,
    setSearchOpen,
    siteConfig,
    enabledTools,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'pdf' | 'image' | 'more' | 'lang' | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const currentLang = getLanguageMeta(language);
  const pdfMenuTools = enabledTools.filter((tool) => tool.category === 'pdf' && !tool.comingSoon).slice(0, 8);
  const imageMenuTools = enabledTools.filter((tool) => tool.category === 'image' && !tool.comingSoon).slice(0, 8);
  const moreMenuTools = enabledTools.filter((tool) => ['qr', 'url', 'text', 'dev'].includes(tool.category)).slice(0, 8);

  const linkClass = (active: boolean) =>
    `inline-flex items-center gap-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1.5 ${
      active
        ? 'text-[var(--brand-accent,#2563EB)]'
        : 'text-[#475569] hover:text-[#111827] dark:text-slate-300 dark:hover:text-white'
    }`;

  return (
    <header
      ref={navRef}
      className={`sticky top-0 z-40 w-full border-b transition-colors duration-200 ${
        scrolled
          ? 'bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-[#E2E8F0] dark:border-slate-800'
          : 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-slate-800'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg whitespace-nowrap shrink-0"
          aria-label={`${siteConfig.brandName} Home`}
        >
          <Logo brandName={siteConfig.brandName} />
        </a>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="hidden lg:flex items-center gap-6" aria-label={tx('Main navigation')}>
          <a
            href="/all-tools"
            onClick={(e) => {
              e.preventDefault();
              setOpenMenu(null);
              navigate('/all-tools');
            }}
            className={linkClass(pathname === '/all-tools')}
          >
            {t('nav.allTools')}
          </a>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'pdf' ? null : 'pdf'))}
              className={linkClass(pathname.startsWith('/pdf'))}
              aria-expanded={openMenu === 'pdf'}
            >
              {t('nav.pdfTools')}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'pdf' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'pdf' && (
              <div className="absolute left-0 top-full mt-3 w-[440px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-lg">
                <div className="grid grid-cols-2 gap-1.5">
                  {pdfMenuTools.map((tool) => {
                    const Icon = getToolIcon(tool.icon);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          navigate(tool.path);
                        }}
                        className="flex items-center gap-2.5 rounded-lg p-2 text-left text-sm text-[#111827] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                      >
                        <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${tool.iconTint}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="font-medium truncate">{tool.name}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      navigate('/pdf-tools');
                    }}
                    className="text-xs font-semibold text-[var(--brand-accent,#2563EB)] hover:underline"
                  >
                    {t('nav.viewAllPdf')} →
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'image' ? null : 'image'))}
              className={linkClass(pathname.startsWith('/image'))}
              aria-expanded={openMenu === 'image'}
            >
              {t('nav.imageTools')}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'image' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'image' && (
              <div className="absolute left-0 top-full mt-3 w-[440px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-lg">
                <div className="grid grid-cols-2 gap-1.5">
                  {imageMenuTools.map((tool) => {
                    const Icon = getToolIcon(tool.icon);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          navigate(tool.path);
                        }}
                        className="flex items-center gap-2.5 rounded-lg p-2 text-left text-sm text-[#111827] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                      >
                        <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${tool.iconTint}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="font-medium truncate">{tool.name}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      navigate('/image-tools');
                    }}
                    className="text-xs font-semibold text-[var(--brand-accent,#2563EB)] hover:underline"
                  >
                    {t('nav.viewAllImage')} →
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'more' ? null : 'more'))}
              className={linkClass(
                pathname.startsWith('/qr') ||
                  pathname.startsWith('/url') ||
                  pathname.startsWith('/text') ||
                  pathname.startsWith('/dev') ||
                  pathname === '/word-counter'
              )}
              aria-expanded={openMenu === 'more'}
            >
              {t('nav.otherTools')}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openMenu === 'more' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'more' && (
              <div className="absolute left-0 top-full mt-3 w-[440px] rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-lg">
                <div className="grid grid-cols-2 gap-1.5">
                  {moreMenuTools.map((tool) => {
                    const Icon = getToolIcon(tool.icon);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          navigate(tool.path);
                        }}
                        className="flex items-center gap-2.5 rounded-lg p-2 text-left text-sm text-[#111827] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                      >
                        <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${tool.iconTint}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="font-medium truncate">{tool.name}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center gap-4 text-xs font-semibold">
                  <button type="button" onClick={() => { setOpenMenu(null); navigate('/qr-tools'); }} className="text-[var(--brand-accent,#2563EB)] hover:underline">{t('nav.qrTools')}</button>
                  <button type="button" onClick={() => { setOpenMenu(null); navigate('/url-tools'); }} className="text-[var(--brand-accent,#2563EB)] hover:underline">{t('nav.urlTools')}</button>
                  <button type="button" onClick={() => { setOpenMenu(null); navigate('/text-tools'); }} className="text-[var(--brand-accent,#2563EB)] hover:underline">{t('nav.textTools')}</button>
                  <button type="button" onClick={() => { setOpenMenu(null); navigate('/developer-tools'); }} className="text-[var(--brand-accent,#2563EB)] hover:underline">{t('nav.developer')}</button>
                </div>
              </div>
            )}
          </div>

          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              setOpenMenu(null);
              navigate('/about');
            }}
            className={linkClass(pathname === '/about')}
          >
            {t('nav.about')}
          </a>
        </nav>

        {/* Zone 3: Search + Language Switcher + Theme toggle + mobile menu */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 px-2.5 sm:px-3 text-xs font-medium text-[#64748B] dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0"
            aria-label={`${t('nav.search')} (Ctrl+K)`}
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('nav.search')}</span>
            <kbd className="hidden md:inline rounded bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 border border-[#E2E8F0] dark:border-slate-700">
              Ctrl K
            </kbd>
          </button>

          {/* Compact Language Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'lang' ? null : 'lang'))}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              aria-label={t('nav.language')}
              aria-expanded={openMenu === 'lang'}
            >
              <Globe className="w-3.5 h-3.5 text-[var(--brand-accent,#2563EB)]" />
              <span>{currentLang.shortCode}</span>
              <ChevronDown className={`w-3 h-3 text-[#64748B] transition-transform ${openMenu === 'lang' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'lang' && (
              <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-lg z-50">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const active = language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setLanguage(lang.code);
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                        active
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                          : 'text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{lang.nativeLabel}</span>
                      <span className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] text-[#64748B] dark:text-slate-400">
                        {lang.shortCode}
                        {active && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label={theme === 'dark' ? tx('Switch to light mode') : tx('Switch to dark mode')}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label={mobileOpen ? tx('Close navigation menu') : tx('Open navigation menu')}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] px-4 py-4">
          <div className="flex flex-col gap-1">
            {[
              { label: t('nav.allTools'), path: '/all-tools' },
              { label: t('nav.pdfTools'), path: '/pdf-tools' },
              { label: t('nav.imageTools'), path: '/image-tools' },
              { label: t('nav.qrTools'), path: '/qr-tools' },
              { label: t('nav.urlTools'), path: '/url-tools' },
              { label: t('nav.textTools'), path: '/text-tools' },
              { label: t('nav.developer'), path: '/developer-tools' },
              { label: t('nav.about'), path: '/about' },
              { label: t('nav.contact'), path: '/contact' },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(item.path);
                }}
                className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  pathname === item.path
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
