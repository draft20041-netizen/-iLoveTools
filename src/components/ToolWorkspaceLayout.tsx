import { useState } from 'react';
import type { ReactNode } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, FileCode2, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { EffectiveTool } from '../context/AppContext';
import { getToolFormats } from '../data/seoRegistry';
import { CATEGORY_META } from '../data/tools';
import { AdUnit } from './AdUnit';
import { SeoHead } from './SeoHead';
import { ToolCard } from './ToolCard';

interface ToolWorkspaceLayoutProps {
  tool: EffectiveTool;
  children: ReactNode;
}

export function ToolWorkspaceLayout({ tool, children }: ToolWorkspaceLayoutProps) {
  const { navigate, enabledTools, seoConfig, siteConfig } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const category = CATEGORY_META[tool.category];
  const formatMeta = getToolFormats(tool);

  const related = tool.relatedIds
    .map((id) => enabledTools.find((t) => t.id === id))
    .filter((t): t is EffectiveTool => Boolean(t))
    .slice(0, 4);

  const baseUrl = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl).replace(/\/+$/, '');
  const structuredData = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: category.name, item: `${baseUrl}${category.path}` },
        { '@type': 'ListItem', position: 3, name: tool.name, item: `${baseUrl}${tool.path}` },
      ],
    },
    {
      '@type': 'SoftwareApplication',
      name: tool.name,
      applicationCategory: 'UtilityApplication',
      operatingSystem: 'All',
      description: tool.seoDescription || tool.longDescription,
      url: `${baseUrl}${tool.path}`,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    ...(tool.faqs.length > 0
      ? [
          {
            '@type': 'FAQPage',
            mainEntity: tool.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      <SeoHead
        title={tool.seoTitle || `${tool.name} – Free Online Tool`}
        description={tool.seoDescription || tool.shortDescription}
        canonicalPath={tool.path}
        structuredData={structuredData}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="hover:text-[#111827] dark:hover:text-white transition-colors"
        >
          Home
        </a>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <a
          href={category.path}
          onClick={(e) => {
            e.preventDefault();
            navigate(category.path);
          }}
          className="hover:text-[#111827] dark:hover:text-white transition-colors"
        >
          {category.name}
        </a>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <span className="font-medium text-[#111827] dark:text-slate-200 truncate">{tool.name}</span>
      </nav>

      {/* Header */}
      <div className="max-w-3xl mb-4">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white text-balance">
          {tool.name}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[#64748B] dark:text-slate-400 leading-relaxed">
          {tool.longDescription}
        </p>
      </div>

      {/* Top non-obstructing ad placement */}
      <AdUnit slotId="tool_top" className="mb-4" />

      {/* Workspace + Optional wide desktop sidebar ad */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start">
        <div className="min-w-0">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs">
            {children}
          </div>

          <AdUnit slotId="tool_bottom" className="mt-5" />

          {/* Formats, Features & Use Cases */}
          <section className="mt-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-white">
              Supported Formats &amp; Capabilities
            </h2>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <FileCode2 className="w-4 h-4 text-[var(--brand-accent,#2563EB)] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-[#111827] dark:text-white">Input &amp; Output Formats</h3>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                      <strong className="text-[#334155] dark:text-slate-200">Inputs:</strong> {formatMeta.inputFormats.join(', ')}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                      <strong className="text-[#334155] dark:text-slate-200">Outputs:</strong> {formatMeta.outputFormats.join(', ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-[#111827] dark:text-white">Privacy &amp; Execution</h3>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{formatMeta.processingMode}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-[#111827] dark:text-white">Key Features &amp; Use Cases</h3>
                  <ul className="mt-1.5 space-y-1.5 text-xs text-[#475569] dark:text-slate-300">
                    {[...formatMeta.features.slice(0, 2), ...formatMeta.useCases.slice(0, 2)].map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* How to use */}
          {tool.steps.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-white">
                How to use {tool.name}
              </h2>
              <ol className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {tool.steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                  >
                    <span className="font-mono text-xs font-semibold text-[var(--brand-accent,#2563EB)] tabular-nums">
                      0{idx + 1}.
                    </span>
                    <p className="mt-1.5 text-sm text-[#334155] dark:text-slate-300 leading-relaxed">{step}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Tool FAQs */}
          {tool.faqs.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-white">
                Frequently asked questions
              </h2>
              <div className="mt-3 divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                {tool.faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={idx}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-semibold text-[#111827] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 transition-colors"
                        aria-expanded={isOpen}
                      >
                        <span>{faq.question}</span>
                        <ChevronDown className={`w-4 h-4 shrink-0 text-[#64748B] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Desktop Sidebar */}
        <aside className="hidden xl:block space-y-5 sticky top-20">
          <AdUnit slotId="tool_sidebar" />
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
              Quick category links
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-sm">
              {enabledTools
                .filter((t) => t.category === tool.category && t.id !== tool.id && !t.comingSoon)
                .slice(0, 6)
                .map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.path}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(item.path);
                      }}
                      className="text-[#475569] dark:text-slate-400 hover:text-[var(--brand-accent,#2563EB)] transition-colors"
                    >
                      {item.name}
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        </aside>
      </div>

      {/* Related tools */}
      {related.length > 0 && (
        <section className="mt-8 pt-6 border-t border-[#E2E8F0] dark:border-slate-800">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-white">
            Related tools
          </h2>
          <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {related.map((item) => (
              <ToolCard key={item.id} tool={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
