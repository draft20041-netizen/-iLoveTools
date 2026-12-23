import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Globe,
  HeartHandshake,
  Layers,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UploadCloud,
  Download,
} from 'lucide-react';
import { AdUnit } from '../components/AdUnit';
import { MoreAppsCarousel } from '../components/MoreAppsCarousel';
import { SeoHead } from '../components/SeoHead';
import { SmartHomeDropzone } from '../components/SmartHomeDropzone';
import { ToolCard } from '../components/ToolCard';
import { useApp } from '../context/AppContext';
import { getToolIcon } from '../utils/iconMap';

const HOME_FAQS = [
  {
    q: 'Is iLoveTools completely free?',
    a: 'Yes. Every tool on iLoveTools is free to use with no subscriptions, paid plans, or locked features. The platform is supported by clearly labeled, non-intrusive advertisements.',
  },
  {
    q: 'Do I need to create an account?',
    a: 'No. You can open any PDF, image, QR, URL, text, or developer tool and start working right away without signing up or sharing an email address.',
  },
  {
    q: 'Are my uploaded files secure?',
    a: 'All PDF, image, QR, text, and developer tools run directly inside your browser using modern Web APIs, so your files stay on your device. Only the URL Shortener and Redirect Checker send URLs to the server for validation and routing.',
  },
  {
    q: 'Can I use iLoveTools on mobile?',
    a: 'Yes. The entire site is responsive and tested across phones, tablets, and desktop screens with touch-friendly upload areas and controls.',
  },
  {
    q: 'What file formats are supported?',
    a: 'PDF tools support standard PDF documents plus JPG, PNG, and WebP images. Image tools support JPG, JPEG, PNG, WebP, and AVIF encoding where supported by your browser.',
  },
  {
    q: 'How long are uploaded files stored?',
    a: 'Browser-processed files are never uploaded to our server at all. When you close or refresh the page, temporary in-memory blobs are cleared automatically.',
  },
  {
    q: 'Can I process multiple files at once?',
    a: 'Yes. Tools such as Merge PDF, JPG/PNG/WebP to PDF, Image Compressor, Image Converter, and Metadata Remover support multi-file uploads and ZIP downloads.',
  },
  {
    q: 'Does iLoveTools require installation?',
    a: 'No. Everything runs right in your modern web browser without plugins or desktop installers.',
  },
];

export function HomePage() {
  const {
    enabledTools,
    navigate,
    setSearchOpen,
    siteConfig,
    seoConfig,
    language,
    t,
    tx,
    favoriteToolIds,
    recentToolIds,
    clearRecentTools,
  } = useApp();
  const [heroQuery, setHeroQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [popularFilter, setPopularFilter] = useState<'all' | 'pdf' | 'image' | 'qr' | 'text'>('all');

  const workspaceTools = useMemo(() => {
    const map = new Map(enabledTools.map((t) => [t.id, t]));
    const favs = favoriteToolIds.map((id) => map.get(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
    const recents = recentToolIds
      .filter((id) => !favoriteToolIds.includes(id))
      .map((id) => map.get(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
    return { favs: favs.slice(0, 6), recents: recents.slice(0, 6) };
  }, [enabledTools, favoriteToolIds, recentToolIds]);

  const popularTools = useMemo(() => {
    if (popularFilter === 'all') {
      return enabledTools.filter((t) => t.popular).slice(0, 8);
    }
    return enabledTools.filter((t) => t.category === popularFilter && !t.comingSoon).slice(0, 8);
  }, [enabledTools, popularFilter]);

  const pdfTools = useMemo(() => enabledTools.filter((t) => t.category === 'pdf').slice(0, 8), [enabledTools]);
  const imageTools = useMemo(() => enabledTools.filter((t) => t.category === 'image').slice(0, 8), [enabledTools]);
  const otherTools = useMemo(
    () => enabledTools.filter((t) => ['qr', 'url', 'text', 'dev', 'utility'].includes(t.category)).slice(0, 8),
    [enabledTools]
  );

  const heroMatches = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (!q) return [];
    return enabledTools
      .filter((t) => `${t.name} ${t.shortDescription} ${t.keywords.join(' ')}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [heroQuery, enabledTools]);

  return (
    <div>
      <SeoHead
        title={seoConfig.defaultTitle}
        description={seoConfig.defaultDescription}
        canonicalPath="/"
        structuredData={{
          '@type': 'WebSite',
          name: siteConfig.brandName,
          url: siteConfig.siteUrl,
          description: seoConfig.defaultDescription,
        }}
      />

      {/* Optional Announcement Banner configured from Admin */}
      {siteConfig.announcementEnabled && siteConfig.announcementText && (
        <div className="bg-[#172033] text-white text-xs sm:text-sm py-2.5 px-4 text-center">
          {siteConfig.announcementUrl ? (
            <button
              type="button"
              onClick={() => navigate(siteConfig.announcementUrl)}
              className="hover:underline font-medium"
            >
              {siteConfig.announcementText} →
            </button>
          ) : (
            <span>{siteConfig.announcementText}</span>
          )}
        </div>
      )}

      {/* Section 1: Hero */}
      <section className="relative overflow-hidden border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.18),transparent_60%)]"
        />
        <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-9 pb-10 sm:pt-11 sm:pb-11 text-center">
          <p className="text-xs font-semibold tracking-wider text-[var(--brand-accent,#2563EB)] uppercase">
            {language === 'en' ? siteConfig.heroBadge : t('hero.badge')}
          </p>
          <h1 className="mx-auto mt-2.5 max-w-3xl font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[#111827] dark:text-white leading-[1.08] text-balance">
            {language === 'en' ? siteConfig.heroTitle : t('hero.title')}
          </h1>
          <p className="mx-auto mt-3.5 max-w-2xl text-base sm:text-lg text-[#64748B] dark:text-slate-400 leading-relaxed">
            {language === 'en' ? siteConfig.heroSubtitle : t('hero.subtitle')}
          </p>

          {/* Hero Search */}
          <div className="relative mx-auto mt-5 max-w-xl">
            <div className="flex items-center gap-3 rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 shadow-sm focus-within:border-[var(--brand-accent,#2563EB)] focus-within:ring-2 focus-within:ring-blue-500/20">
              <Search className="w-5 h-5 text-[#64748B] dark:text-slate-400 shrink-0" />
              <input
                type="text"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && heroMatches[0]) {
                    navigate(heroMatches[0].path);
                  }
                }}
                placeholder={t('hero.searchPlaceholder')}
                className="w-full bg-transparent text-sm sm:text-base text-[#111827] dark:text-white placeholder:text-[#94A3B8] focus:outline-none"
                aria-label={t('hero.searchPlaceholder')}
              />
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="hidden sm:inline text-[11px] font-mono text-[#94A3B8] hover:text-[#475569] dark:hover:text-slate-200 whitespace-nowrap"
              >
                Ctrl+K
              </button>
            </div>

            {heroMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-20 mt-2 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-left shadow-lg">
                {heroMatches.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => navigate(tool.path)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                  >
                    <span className="font-medium text-[#111827] dark:text-white">{tool.name}</span>
                    <span className="text-xs text-[#64748B] dark:text-slate-400 truncate">{tool.shortDescription}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Smart Homepage Dropzone */}
          <SmartHomeDropzone />

          {/* Popular quick suggestions */}
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[#64748B] dark:text-slate-400">
            <span>{t('hero.popularLabel')}</span>
            {[
              ['merge-pdf', 'Merge PDF', '/pdf/merge-pdf'],
              ['compress-pdf', 'Compress PDF', '/pdf/compress-pdf'],
              ['pdf-to-jpg', 'PDF to JPG', '/pdf/pdf-to-jpg'],
              ['heic-to-jpg', 'HEIC to JPG', '/image/heic-to-jpg'],
              ['image-compressor', 'Image Compressor', '/image/image-compressor'],
            ].map(([id, fallback, path]) => {
              const found = enabledTools.find((item) => item.id === id);
              return (
                <button
                  key={path}
                  type="button"
                  onClick={() => navigate(path)}
                  className="font-medium text-[#334155] dark:text-slate-300 hover:text-[var(--brand-accent,#2563EB)] underline-offset-4 hover:underline"
                >
                  {found ? found.name : fallback}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Ad Banner below Hero */}
        <AdUnit slotId="home_banner" className="mt-4" />

        {/* Returning User Retention Bar: Pinned Favorites & Recent Tools */}
        {(workspaceTools.favs.length > 0 || workspaceTools.recents.length > 0) && (
          <section className="pt-6">
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-300">
                  {workspaceTools.favs.length > 0 ? (
                    <>
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                      <span>{t('home.pinnedRecent')}</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-3.5 h-3.5 text-[var(--brand-accent,#2563EB)]" />
                      <span>{t('home.jumpBackIn')}</span>
                    </>
                  )}
                </div>
                {workspaceTools.recents.length > 0 && (
                  <button
                    type="button"
                    onClick={clearRecentTools}
                    className="text-xs text-[#64748B] hover:text-rose-600 dark:text-slate-400"
                  >
                    {t('home.clearRecent')}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {[...workspaceTools.favs, ...workspaceTools.recents].slice(0, 6).map((tool) => {
                  const Icon = getToolIcon(tool.icon);
                  const isFav = favoriteToolIds.includes(tool.id);
                  return (
                    <a
                      key={tool.id}
                      href={tool.path}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(tool.path);
                      }}
                      className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-3 py-2.5 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                    >
                      <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tool.iconTint}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-xs font-semibold text-[#111827] dark:text-white">
                            {tool.name}
                          </span>
                          {isFav && <Star className="w-3 h-3 shrink-0 text-amber-500 fill-current" />}
                        </div>
                        <span className="block truncate text-[11px] text-[#64748B] dark:text-slate-400">
                          {isFav ? tx('Pinned') : tx('Recent')}
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Section 2: Popular Tools with interactive filter bar */}
        <section className="pt-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {t('home.popularTitle')}
              </h2>
              <p className="mt-1 text-sm sm:text-base text-[#64748B] dark:text-slate-400">
                {t('home.popularSubtitle')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F5F9] dark:bg-slate-800/80 p-1 w-fit">
              {[
                ['all', t('home.filterAll')],
                ['pdf', t('home.filterPdf')],
                ['image', t('home.filterImage')],
                ['qr', t('home.filterQr')],
                ['text', t('home.filterText')],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPopularFilter(id as typeof popularFilter)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    popularFilter === id
                      ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {popularTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>

        {/* Section 3: PDF Tools */}
        <section className="pt-10">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {t('home.pdfTitle')}
              </h2>
              <p className="mt-1 text-sm sm:text-base text-[#64748B] dark:text-slate-400">
                {t('home.pdfSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/pdf-tools')}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand-accent,#2563EB)] hover:underline whitespace-nowrap shrink-0"
            >
              {t('home.viewAllPdf')} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {pdfTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>

        {/* Mobile inline ad between major sections */}
        <AdUnit slotId="mobile_inline" className="mt-8 md:hidden" />

        {/* Section 4: Image Tools */}
        <section className="pt-10">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {t('home.imageTitle')}
              </h2>
              <p className="mt-1 text-sm sm:text-base text-[#64748B] dark:text-slate-400">
                {t('home.imageSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/image-tools')}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand-accent,#2563EB)] hover:underline whitespace-nowrap shrink-0"
            >
              {t('home.viewAllImage')} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {imageTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>

        {/* Section 5: Other Useful Tools */}
        <section className="pt-10">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {t('home.moreTitle')}
              </h2>
              <p className="mt-1 text-sm sm:text-base text-[#64748B] dark:text-slate-400">
                {t('home.moreSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/all-tools')}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand-accent,#2563EB)] hover:underline whitespace-nowrap shrink-0"
            >
              {t('home.exploreAll')} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {otherTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>

        {/* Section 5B: Our More Apps & Tools (Auto-Scrolling Showcase) */}
        <MoreAppsCarousel />

        {/* Section 6: Why Choose */}
        <section className="pt-12">
          <div className="text-center max-w-2xl mx-auto mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
              {t('home.whyTitle')} {siteConfig.brandName}?
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#64748B] dark:text-slate-400">
              {tx('Built by {brand} to keep everyday digital tasks fast, open, and private.', { brand: siteConfig.parentBrand })}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: HeartHandshake, title: 'Always Free', desc: 'Use our online tools without subscriptions, paywalls, or payment details.' },
              { icon: Sparkles, title: 'Easy to Use', desc: 'Clean, distraction-free interfaces designed for everyone on desktop and mobile.' },
              { icon: ShieldCheck, title: 'Privacy Focused', desc: 'PDF, image, QR, and text tools run locally in your browser so files stay on your device.' },
              { icon: Globe, title: 'No Installation', desc: 'Open any utility directly in your browser without downloads or creating an account.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[var(--brand-accent,#2563EB)] dark:bg-blue-950/60 dark:text-blue-400">
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="mt-3 font-display text-base font-semibold text-[#111827] dark:text-white">{tx(item.title)}</h3>
                  <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">{tx(item.desc)}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 7: How It Works */}
        <section className="pt-12">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white text-center">
              {t('home.howTitle')}
            </h2>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { num: '01.', icon: Layers, title: 'Choose a tool', desc: 'Browse categories or press Ctrl+K to jump straight to any PDF, image, QR, or developer utility.' },
                { num: '02.', icon: UploadCloud, title: 'Upload or enter content', desc: 'Drag and drop your files or paste text, URLs, or code with zero signup required.' },
                { num: '03.', icon: Download, title: 'Process and download', desc: 'Run the operation right away and download real, watermark-free results.' },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} className="text-center md:text-left">
                    <div className="inline-flex items-center gap-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F1F5F9] dark:bg-slate-800 text-[var(--brand-accent,#2563EB)]">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#64748B] dark:text-slate-400">{step.num}</span>
                    </div>
                    <h3 className="mt-3 font-display text-lg font-semibold text-[#111827] dark:text-white">{tx(step.title)}</h3>
                    <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">{tx(step.desc)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 8: FAQ */}
        <section className="pt-12 max-w-3xl mx-auto">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white text-center">
            {t('home.faqTitle')}
          </h2>
          <div className="mt-5 divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {HOME_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-sm sm:text-base font-semibold text-[#111827] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 transition-colors"
                    aria-expanded={isOpen}
                  >
                    <span>{tx(item.q)}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 text-[#64748B] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                      {tx(item.a)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 9: Brief About & Contact Summary on Landing Page */}
        <section className="pt-10 pb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-[#111827] dark:text-white">
                {t('home.aboutTitle')} {siteConfig.brandName}
              </h2>
              <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                {tx(
                  '{brand} is a free online utility platform built by {parent} to keep essential PDF, image, QR, URL, text, and developer tools fast, open, and local-first—without mandatory signups or subscriptions.',
                  { brand: siteConfig.brandName, parent: siteConfig.parentBrand }
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-accent,#2563EB)] hover:underline w-fit"
            >
              {t('home.readMore')} <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-[#111827] dark:text-white">
                {t('home.contactTitle')}
              </h2>
              <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                {tx(
                  'Have feedback, spotted an issue, or want to request a new free tool? Reach out to our team directly and we will be glad to help.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                <Mail className="w-3.5 h-3.5" /> {t('home.contactCta')}
              </button>
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="text-xs font-medium text-[#475569] dark:text-slate-300 hover:text-[var(--brand-accent,#2563EB)] hover:underline"
              >
                {siteConfig.contactEmail}
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
