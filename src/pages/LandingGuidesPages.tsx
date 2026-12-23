import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, FileCode2, Search } from 'lucide-react';
import { AdUnit } from '../components/AdUnit';
import { SeoHead } from '../components/SeoHead';
import { ToolCard } from '../components/ToolCard';
import { useApp } from '../context/AppContext';
import { GUIDES_CATALOG } from '../data/guides';
import { getToolFormats, SEO_LANDING_PAGES } from '../data/seoRegistry';
import { CATEGORY_META } from '../data/tools';
import { localizeCategoryMeta } from '../i18n/translations';
import type { ToolCategory } from '../types';

export function LandingCategoryPage({ path }: { path: '/image-to-pdf' | '/pdf-to-image' }) {
  const { enabledTools, navigate, seoConfig, siteConfig, tx } = useApp();
  const config = SEO_LANDING_PAGES[path];
  const baseUrl = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl).replace(/\/+$/, '');

  const featuredTools = config.toolIds
    .map((id) => enabledTools.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const structuredData = [
    {
      '@type': 'WebPage',
      name: config.h1,
      url: `${baseUrl}${config.path}`,
      description: config.description,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: config.h1, item: `${baseUrl}${config.path}` },
      ],
    },
    ...(config.faqs.length > 0
      ? [
          {
            '@type': 'FAQPage',
            mainEntity: config.faqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      <SeoHead
        title={config.title}
        description={config.description}
        canonicalPath={config.path}
        structuredData={structuredData}
      />

      <nav aria-label={tx('Breadcrumb')} className="mb-4 flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="hover:text-[#111827] dark:hover:text-white">
          {tx('Home')}
        </a>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-medium text-[#111827] dark:text-slate-200">{config.h1}</span>
      </nav>

      <header className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
          {config.h1}
        </h1>
        <p className="mt-2 text-base text-[#475569] dark:text-slate-300 leading-relaxed">{config.intro}</p>
      </header>

      <AdUnit slotId="home_banner" className="my-5" />

      <section className="mt-6">
        <h2 className="font-display text-xl font-bold text-[#111827] dark:text-white">{tx('Recommended tools')}</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {featuredTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      </section>

      <section className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">{tx('Key capabilities')}</h2>
          <ul className="mt-3 space-y-2 text-sm text-[#475569] dark:text-slate-300">
            {config.highlights.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">{tx('Frequently asked questions')}</h2>
          <div className="mt-3 space-y-3.5">
            {config.faqs.map((faq, i) => (
              <div key={i}>
                <h3 className="text-sm font-semibold text-[#111827] dark:text-white">{faq.question}</h3>
                <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-7 flex flex-wrap gap-3">
        {config.relatedLinks.map((lnk) => (
          <a
            key={lnk.path}
            href={lnk.path}
            onClick={(e) => {
              e.preventDefault();
              navigate(lnk.path);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold hover:border-blue-500"
          >
            {lnk.label} <ArrowRight className="w-3.5 h-3.5" />
          </a>
        ))}
      </section>
    </div>
  );
}

export function DirectoryPage() {
  const { enabledTools, navigate, seoConfig, siteConfig, language, tx } = useApp();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<ToolCategory | 'all'>('all');
  const baseUrl = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl).replace(/\/+$/, '');

  const liveTools = useMemo(
    () =>
      enabledTools.filter((t) => {
        if (t.comingSoon) return false;
        if (catFilter !== 'all' && t.category !== catFilter) return false;
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          t.shortDescription.toLowerCase().includes(q) ||
          t.keywords.some((k) => k.toLowerCase().includes(q))
        );
      }),
    [enabledTools, catFilter, query]
  );

  const structuredData = [
    {
      '@type': 'CollectionPage',
      name: 'iLoveTools Public Tools Directory',
      url: `${baseUrl}/directory`,
      description: 'Complete directory of public PDF, image, QR, URL, text, developer, and calculator tools.',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Tools Directory', item: `${baseUrl}/directory` },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      <SeoHead
        title="Public Tools Directory & Format Specifications"
        description="Browse every free online utility on iLoveTools with supported input formats, output formats, processing privacy model, and direct links."
        canonicalPath="/directory"
        structuredData={structuredData}
      />

      <header className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
          {tx('Public Tools Directory')}
        </h1>
        <p className="mt-2.5 text-base text-[#475569] dark:text-slate-300 leading-relaxed">
          {tx(
            'Complete open-access index of {count} live utilities with supported input/output formats and browser privacy execution details.',
            { count: enabledTools.filter((t) => !t.comingSoon).length }
          )}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <a href="/llms.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono hover:border-blue-500">
            <FileCode2 className="w-3.5 h-3.5 text-blue-600" /> /llms.txt
          </a>
          <a href="/llms-full.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono hover:border-blue-500">
            <FileCode2 className="w-3.5 h-3.5 text-blue-600" /> /llms-full.txt
          </a>
          <a href="/ai-index.json" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono hover:border-blue-500">
            <FileCode2 className="w-3.5 h-3.5 text-blue-600" /> /ai-index.json
          </a>
        </div>
      </header>

      <div className="mt-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tx('Filter directory by tool name, format, or keyword...')}
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${catFilter === 'all' ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]' : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'}`}
          >
            {tx('All')}
          </button>
          {(Object.keys(CATEGORY_META) as ToolCategory[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setCatFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${catFilter === key ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]' : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'}`}
            >
              {localizeCategoryMeta(key, language, CATEGORY_META[key]).shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 text-xs text-[#64748B] dark:text-slate-400">
              <th className="py-3 px-4 font-semibold">{tx('Tool')}</th>
              <th className="py-3 px-4 font-semibold">{tx('Category')}</th>
              <th className="py-3 px-4 font-semibold">{tx('Input Formats')}</th>
              <th className="py-3 px-4 font-semibold">{tx('Output Formats')}</th>
              <th className="py-3 px-4 font-semibold">{tx('Processing')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {liveTools.map((tool) => {
              const fm = getToolFormats(tool);
              return (
                <tr key={tool.id} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 align-top">
                    <a
                      href={tool.path}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(tool.path);
                      }}
                      className="font-semibold text-[var(--brand-accent,#2563EB)] hover:underline"
                    >
                      {tool.name}
                    </a>
                    <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400 max-w-md">{tool.shortDescription}</p>
                  </td>
                  <td className="py-3 px-4 align-top text-xs text-[#334155] dark:text-slate-300 whitespace-nowrap">
                    {localizeCategoryMeta(tool.category, language, CATEGORY_META[tool.category]).shortName}
                  </td>
                  <td className="py-3 px-4 align-top text-xs text-[#475569] dark:text-slate-300">
                    {fm.inputFormats.join(', ')}
                  </td>
                  <td className="py-3 px-4 align-top text-xs text-[#475569] dark:text-slate-300">
                    {fm.outputFormats.join(', ')}
                  </td>
                  <td className="py-3 px-4 align-top text-xs text-[#64748B] dark:text-slate-400">
                    {fm.processingMode}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GuidesListPage() {
  const { navigate, seoConfig, siteConfig, tx } = useApp();
  const baseUrl = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl).replace(/\/+$/, '');

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      <SeoHead
        title="Tutorials & Guides – PDF, Image & Privacy Workflows"
        description="Practical guides for compressing PDFs, sizing 300 DPI passport and stamp photos, comparing JPG/PNG/WebP/AVIF formats, and protecting file privacy."
        canonicalPath="/guides"
        structuredData={[
          {
            '@type': 'CollectionPage',
            name: 'iLoveTools Learning Center',
            url: `${baseUrl}/guides`,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
              { '@type': 'ListItem', position: 2, name: 'Guides', item: `${baseUrl}/guides` },
            ],
          },
        ]}
      />

      <header className="max-w-3xl">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-accent,#2563EB)]">
          <BookOpen className="w-4 h-4" /> {tx('Learning Center')}
        </div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
          {tx('Practical Guides & Workflows')}
        </h1>
        <p className="mt-2.5 text-base text-[#475569] dark:text-slate-300 leading-relaxed">
          {tx('Clear, step-by-step reference guides for PDF compression, 300 DPI passport sizing, image optimization, and client-side privacy.')}
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
        {GUIDES_CATALOG.map((guide) => (
          <article
            key={guide.slug}
            className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between hover:border-blue-500/60 transition-colors"
          >
            <div>
              <div className="flex items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
                <span className="font-semibold text-[var(--brand-accent,#2563EB)]">{guide.category}</span>
                <span>·</span>
                <span>{tx('{min} min read', { min: guide.readMinutes })}</span>
                <span>·</span>
                <span>{tx('Updated {date}', { date: guide.updatedAt })}</span>
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-[#111827] dark:text-white">
                <a
                  href={`/guides/${guide.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/guides/${guide.slug}`);
                  }}
                  className="hover:text-[var(--brand-accent,#2563EB)]"
                >
                  {guide.title}
                </a>
              </h2>
              <p className="mt-2 text-sm text-[#475569] dark:text-slate-300 leading-relaxed">{guide.description}</p>
            </div>
            <div className="mt-5">
              <a
                href={`/guides/${guide.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/guides/${guide.slug}`);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-accent,#2563EB)] hover:underline"
              >
                {tx('Read guide')} <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function GuideDetailPage({ slug }: { slug: string }) {
  const { enabledTools, navigate, seoConfig, siteConfig, tx } = useApp();
  const guide = GUIDES_CATALOG.find((g) => g.slug === slug);
  const baseUrl = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl).replace(/\/+$/, '');

  if (!guide) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 text-center">
        <SeoHead title="Guide Not Found" description="Requested guide could not be found." canonicalPath={`/guides/${slug}`} noIndex />
        <h1 className="font-display text-2xl font-bold text-[#111827] dark:text-white">{tx('Guide not found')}</h1>
        <button type="button" onClick={() => navigate('/guides')} className="mt-4 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-sm font-semibold text-white">
          {tx('Browse all guides')}
        </button>
      </div>
    );
  }

  const relatedTools = guide.relatedToolIds
    .map((id) => enabledTools.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const structuredData = [
    {
      '@type': 'Article',
      headline: guide.title,
      description: guide.description,
      datePublished: guide.publishedAt,
      dateModified: guide.updatedAt,
      author: { '@type': 'Organization', name: siteConfig.parentBrand, url: siteConfig.parentUrl },
      publisher: { '@type': 'Organization', name: siteConfig.brandName, url: baseUrl },
      mainEntityOfPage: `${baseUrl}/guides/${guide.slug}`,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: `${baseUrl}/guides` },
        { '@type': 'ListItem', position: 3, name: guide.title, item: `${baseUrl}/guides/${guide.slug}` },
      ],
    },
    ...(guide.faqs.length > 0
      ? [
          {
            '@type': 'FAQPage',
            mainEntity: guide.faqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          },
        ]
      : []),
  ];

  return (
    <article className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      <SeoHead
        title={guide.title}
        description={guide.description}
        canonicalPath={`/guides/${guide.slug}`}
        structuredData={structuredData}
      />

      <nav aria-label={tx('Breadcrumb')} className="mb-4 flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
        <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }} className="hover:text-[#111827] dark:hover:text-white">{tx('Home')}</a>
        <ChevronRight className="w-3.5 h-3.5" />
        <a href="/guides" onClick={(e) => { e.preventDefault(); navigate('/guides'); }} className="hover:text-[#111827] dark:hover:text-white">{tx('Guides')}</a>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="truncate font-medium text-[#111827] dark:text-slate-200">{guide.title}</span>
      </nav>

      <header>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
          <span className="font-semibold text-[var(--brand-accent,#2563EB)]">{guide.category}</span>
          <span>·</span>
          <span>{tx('Published {date}', { date: guide.publishedAt })}</span>
          <span>·</span>
          <span>{tx('Updated {date}', { date: guide.updatedAt })}</span>
          <span>·</span>
          <span>{tx('{min} min read', { min: guide.readMinutes })}</span>
        </div>
        <h1 className="mt-2.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
          {guide.title}
        </h1>
        <p className="mt-2.5 text-base text-[#475569] dark:text-slate-300 leading-relaxed">{guide.description}</p>
      </header>

      <div className="mt-6 space-y-5">
        {guide.sections.map((sec, idx) => (
          <section key={idx} className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="font-display text-xl font-bold text-[#111827] dark:text-white">{sec.heading}</h2>
            <div className="mt-2.5 space-y-2.5 text-sm text-[#334155] dark:text-slate-300 leading-relaxed">
              {sec.paragraphs.map((p, pIdx) => (
                <p key={pIdx}>{p}</p>
              ))}
            </div>
            {sec.bullets && sec.bullets.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-sm text-[#334155] dark:text-slate-300">
                {sec.bullets.map((b, bIdx) => (
                  <li key={bIdx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      {guide.faqs.length > 0 && (
        <section className="mt-7 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-xl font-bold text-[#111827] dark:text-white">{tx('Frequently asked questions')}</h2>
          <div className="mt-3 space-y-3.5">
            {guide.faqs.map((faq, idx) => (
              <div key={idx}>
                <h3 className="text-sm font-semibold text-[#111827] dark:text-white">{faq.question}</h3>
                <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {relatedTools.length > 0 && (
        <section className="mt-7">
          <h2 className="font-display text-xl font-bold text-[#111827] dark:text-white">{tx('Try these tools now')}</h2>
          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {relatedTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

export function HtmlSitemapPage() {
  const { enabledTools, navigate, language, tx } = useApp();
  const liveTools = useMemo(
    () => enabledTools.filter((t) => !t.comingSoon),
    [enabledTools]
  );

  const categories = Object.keys(CATEGORY_META) as ToolCategory[];

  const xmlEndpoints = [
    { label: 'Full Sitemap (XML)', href: '/sitemap.xml' },
    { label: 'Sitemap Index (XML)', href: '/sitemap-index.xml' },
    { label: 'Pages & Hubs (XML)', href: '/sitemap-pages.xml' },
    { label: 'All Tools (XML)', href: '/sitemap-tools.xml' },
    { label: 'Guides (XML)', href: '/sitemap-guides.xml' },
    { label: 'robots.txt', href: '/robots.txt' },
    { label: 'llms.txt', href: '/llms.txt' },
  ];

  const mainLinks = [
    { label: 'Homepage', path: '/' },
    { label: 'All Tools', path: '/all-tools' },
    { label: 'Public Tools Directory', path: '/directory' },
    { label: 'Image to PDF Hub', path: '/image-to-pdf' },
    { label: 'PDF to Image Hub', path: '/pdf-to-image' },
    { label: 'Learning Guides', path: '/guides' },
    { label: 'About Us', path: '/about' },
    { label: 'Contact', path: '/contact' },
    { label: 'Privacy Policy', path: '/privacy-policy' },
    { label: 'Terms of Service', path: '/terms-of-service' },
    { label: 'Cookie Policy', path: '/cookie-policy' },
  ];

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <SeoHead
        title="HTML Sitemap – All Pages, Tools & Guides"
        description="Complete structured sitemap of all free tools, category hubs, practical guides, legal pages, and automated XML sitemaps on iLoveTools."
        canonicalPath="/sitemap"
      />

      <header className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
          {tx('HTML Sitemap')}
        </h1>
        <p className="mt-2 text-base text-[#475569] dark:text-slate-300 leading-relaxed">
          {tx('Browse every public page, tool, and guide indexed automatically by our sitemap generator.')}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {xmlEndpoints.map((ep) => (
            <a
              key={ep.href}
              href={ep.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono text-[#334155] dark:text-slate-200 hover:border-blue-500 hover:text-[var(--brand-accent,#2563EB)]"
            >
              <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
              {ep.href}
            </a>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">
            {tx('Core Pages & Hubs')}
          </h2>
          <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            {mainLinks.map((item) => (
              <li key={item.path}>
                <a
                  href={item.path}
                  onClick={(e) => handleNav(e, item.path)}
                  className="text-[var(--brand-accent,#2563EB)] hover:underline"
                >
                  {tx(item.label)}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">
            {tx('Learning Guides')} ({GUIDES_CATALOG.length})
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {GUIDES_CATALOG.map((guide) => (
              <li key={guide.slug}>
                <a
                  href={`/guides/${guide.slug}`}
                  onClick={(e) => handleNav(e, `/guides/${guide.slug}`)}
                  className="text-[var(--brand-accent,#2563EB)] hover:underline"
                >
                  {guide.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-[#111827] dark:text-white">
          {tx('All Tools by Category')} ({liveTools.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((catKey) => {
            const meta = localizeCategoryMeta(catKey, language, CATEGORY_META[catKey]);
            const catTools = liveTools.filter((t) => t.category === catKey);
            if (catTools.length === 0) return null;
            return (
              <div
                key={catKey}
                className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <a
                  href={CATEGORY_META[catKey].path}
                  onClick={(e) => handleNav(e, CATEGORY_META[catKey].path)}
                  className="font-display text-base font-bold text-[#111827] dark:text-white hover:text-[var(--brand-accent,#2563EB)]"
                >
                  {meta.name} ({catTools.length})
                </a>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {catTools.map((tool) => (
                    <li key={tool.id}>
                      <a
                        href={tool.path}
                        onClick={(e) => handleNav(e, tool.path)}
                        className="text-[#475569] dark:text-slate-300 hover:text-[var(--brand-accent,#2563EB)] hover:underline"
                      >
                        {tool.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

