import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileCode2,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { EffectiveTool } from '../context/AppContext';
import { normalizeToolLayout } from '../data/defaultToolLayout';
import { getToolFormats } from '../data/seoRegistry';
import { CATEGORY_META } from '../data/tools';
import { localizeCategoryMeta } from '../i18n/translations';
import type { ToolMainBlockId, ToolSidebarBlockId } from '../types';
import { getToolIcon } from '../utils/iconMap';
import { AdUnit } from './AdUnit';
import { SeoHead } from './SeoHead';
import { ShareToolButton } from './ShareToolButton';
import { ToolCard } from './ToolCard';

interface ToolWorkspaceLayoutProps {
  tool: EffectiveTool;
  children: ReactNode;
}

export function ToolWorkspaceLayout({ tool, children }: ToolWorkspaceLayoutProps) {
  const {
    navigate,
    enabledTools,
    seoConfig,
    siteConfig,
    favoriteToolIds,
    recentToolIds,
    toggleFavoriteTool,
    language,
    t,
    tx,
  } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const layout = useMemo(() => normalizeToolLayout(siteConfig.toolLayout), [siteConfig.toolLayout]);
  const category = CATEGORY_META[tool.category];
  const localizedCategory = localizeCategoryMeta(tool.category, language, category);
  const formatMeta = getToolFormats(tool);
  const isFav = favoriteToolIds.includes(tool.id);
  const ToolIcon = getToolIcon(tool.icon);

  const related = useMemo(
    () =>
      tool.relatedIds
        .map((id) => enabledTools.find((t) => t.id === id))
        .filter((t): t is EffectiveTool => Boolean(t))
        .slice(0, 4),
    [tool.relatedIds, enabledTools]
  );

  const quickJumpTools = useMemo(() => {
    const map = new Map(enabledTools.map((t) => [t.id, t]));
    const combinedIds = [...favoriteToolIds, ...recentToolIds].filter((id) => id !== tool.id);
    const seen = new Set<string>();
    const list: EffectiveTool[] = [];
    for (const id of combinedIds) {
      if (seen.has(id)) continue;
      const item = map.get(id);
      if (item && !item.comingSoon) {
        seen.add(id);
        list.push(item);
      }
      if (list.length >= 5) break;
    }
    return list;
  }, [enabledTools, favoriteToolIds, recentToolIds, tool.id]);

  const categoryQuickLinks = useMemo(
    () =>
      enabledTools
        .filter((t) => t.category === tool.category && t.id !== tool.id && !t.comingSoon)
        .slice(0, 6),
    [enabledTools, tool.category, tool.id]
  );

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

  const containerWidthClass =
    layout.mode === 'centered'
      ? 'max-w-[960px]'
      : layout.mode === 'wide'
      ? 'max-w-[1400px]'
      : 'max-w-[1280px]';

  const hasSidebar =
    layout.mode !== 'centered' && layout.sidebarBlocks.some((block) => block.visible);

  const gridClass = !hasSidebar
    ? 'grid-cols-1'
    : layout.mode === 'sidebar-left'
    ? 'grid-cols-1 xl:grid-cols-[300px_minmax(0,1fr)]'
    : layout.mode === 'wide'
    ? 'grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px]'
    : 'grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px]';

  const workspaceSurfaceClass =
    layout.surfaceStyle === 'elevated'
      ? 'rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-md ring-1 ring-slate-900/5 dark:ring-white/5'
      : layout.surfaceStyle === 'minimal'
      ? 'border-y border-[#E2E8F0] dark:border-slate-800 py-5 px-0'
      : 'rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs';

  const renderMainBlock = (blockId: ToolMainBlockId) => {
    switch (blockId) {
      case 'header':
        return (
          <header
            key="header"
            className={`flex flex-wrap items-start justify-between gap-3 ${
              layout.headerStyle === 'compact' ? 'pb-1' : 'pb-2'
            }`}
          >
            <div className="flex items-start gap-3.5 max-w-3xl min-w-0">
              {layout.showToolIcon && (
                <span
                  className={`inline-flex shrink-0 items-center justify-center rounded-xl ${
                    layout.headerStyle === 'compact' ? 'h-11 w-11 mt-0.5' : 'h-12 w-12 mt-1'
                  } ${tool.iconTint}`}
                >
                  <ToolIcon className={layout.headerStyle === 'compact' ? 'w-5 h-5' : 'w-6 h-6'} />
                </span>
              )}
              <div className="min-w-0">
                <h1
                  className={`font-display font-bold tracking-tight text-[#111827] dark:text-white text-balance ${
                    layout.headerStyle === 'compact'
                      ? 'text-2xl sm:text-3xl'
                      : 'text-3xl sm:text-4xl'
                  }`}
                >
                  {tool.name}
                </h1>
                <p
                  className={`text-[#64748B] dark:text-slate-400 leading-relaxed ${
                    layout.headerStyle === 'compact' ? 'mt-1 text-sm' : 'mt-1.5 text-sm sm:text-base'
                  }`}
                >
                  {tool.longDescription}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ShareToolButton
                toolName={tool.name}
                toolPath={tool.path}
                toolDescription={tool.shortDescription}
              />
              <button
                type="button"
                onClick={() => toggleFavoriteTool(tool.id)}
                aria-pressed={isFav}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                  isFav
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                    : 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current text-amber-500' : ''}`} />
                {isFav ? t('tool.pinned') : t('tool.pin')}
              </button>
            </div>
          </header>
        );

      case 'ad_top':
        return <AdUnit key="ad_top" slotId="tool_top" />;

      case 'workspace':
        return (
          <div key="workspace" className={workspaceSurfaceClass}>
            {children}
          </div>
        );

      case 'ad_bottom':
        return <AdUnit key="ad_bottom" slotId="tool_bottom" />;

      case 'formats':
        return (
          <section
            key="formats"
            className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
          >
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-white">
              {t('tool.formatsTitle')}
            </h2>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <FileCode2 className="w-4 h-4 text-[var(--brand-accent,#2563EB)] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-[#111827] dark:text-white">{t('tool.formatsTitle')}</h3>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                      <strong className="text-[#334155] dark:text-slate-200">{t('tool.inputs')}</strong>{' '}
                      {formatMeta.inputFormats.join(', ')}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                      <strong className="text-[#334155] dark:text-slate-200">{t('tool.outputs')}</strong>{' '}
                      {formatMeta.outputFormats.join(', ')}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-[#111827] dark:text-white">{t('tool.privacyExec')}</h3>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                      {formatMeta.processingMode}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-[#111827] dark:text-white">{t('tool.keyFeatures')}</h3>
                  <ul className="mt-1.5 space-y-1.5 text-xs text-[#475569] dark:text-slate-300">
                    {[...formatMeta.features.slice(0, 2), ...formatMeta.useCases.slice(0, 2)].map(
                      (item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        );

      case 'steps':
        if (tool.steps.length === 0) return null;
        return (
          <section key="steps" className="pt-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-white">
              {t('tool.howToUse')} {tool.name}
            </h2>
            <ol className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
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
        );

      case 'faqs':
        if (tool.faqs.length === 0) return null;
        return (
          <section key="faqs" className="pt-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-white">
              {t('tool.faqs')}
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
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[#64748B] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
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
        );

      case 'related':
        if (related.length === 0) return null;
        return (
          <section key="related" className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-white">
              {t('tool.related')}
            </h2>
            <div className="mt-3 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {related.map((item) => (
                <ToolCard key={item.id} tool={item} />
              ))}
            </div>
          </section>
        );
    }
  };

  const renderSidebarBlock = (blockId: ToolSidebarBlockId) => {
    switch (blockId) {
      case 'sidebar_ad':
        return <AdUnit key="sidebar_ad" slotId="tool_sidebar" />;

      case 'sidebar_pinned_recent':
        if (quickJumpTools.length === 0) return null;
        return (
          <div
            key="sidebar_pinned_recent"
            className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#111827] dark:text-white font-display">
              <Clock className="w-3.5 h-3.5 text-[var(--brand-accent,#2563EB)]" />
              <span>{t('tool.pinnedRecent')}</span>
            </div>
            <ul className="mt-2.5 space-y-1.5">
              {quickJumpTools.map((item) => {
                const Icon = getToolIcon(item.icon);
                const pinned = favoriteToolIds.includes(item.id);
                return (
                  <li key={item.id}>
                    <a
                      href={item.path}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(item.path);
                      }}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-[#334155] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
                    >
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${item.iconTint}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate flex-1">{item.name}</span>
                      {pinned && <Star className="w-3 h-3 shrink-0 text-amber-500 fill-current" />}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );

      case 'sidebar_quick_links':
        if (categoryQuickLinks.length === 0) return null;
        return (
          <div
            key="sidebar_quick_links"
            className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
              {t('tool.quickLinks')}
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-sm">
              {categoryQuickLinks.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.path);
                    }}
                    className="block truncate text-[#475569] dark:text-slate-400 hover:text-[var(--brand-accent,#2563EB)] transition-colors"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        );
    }
  };

  return (
    <div className={`mx-auto ${containerWidthClass} px-4 sm:px-6 lg:px-8 py-4 sm:py-6`}>
      <SeoHead
        title={tool.seoTitle || `${tool.name} – Free Online Tool`}
        description={tool.seoDescription || tool.shortDescription}
        canonicalPath={tool.path}
        structuredData={structuredData}
      />

      {layout.showBreadcrumbs && (
        <nav
          aria-label={tx('Breadcrumb')}
          className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="hover:text-[#111827] dark:hover:text-white transition-colors"
          >
            {t('tool.home')}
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
            {localizedCategory.name}
          </a>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="font-medium text-[#111827] dark:text-slate-200 truncate">{tool.name}</span>
        </nav>
      )}

      <div className={`grid ${gridClass} gap-6 items-start`}>
        {/* Main Column */}
        <div
          className={`min-w-0 space-y-5 ${
            layout.mode === 'sidebar-left' ? 'xl:order-2' : 'xl:order-1'
          }`}
        >
          {layout.mainBlocks
            .filter((block) => block.visible || block.id === 'header' || block.id === 'workspace')
            .map((block) => renderMainBlock(block.id))}
        </div>

        {/* Desktop Sidebar Rail */}
        {hasSidebar && (
          <aside
            className={`hidden xl:block space-y-4 ${
              layout.stickySidebar ? 'sticky top-20' : ''
            } ${layout.mode === 'sidebar-left' ? 'xl:order-1' : 'xl:order-2'}`}
          >
            {layout.sidebarBlocks
              .filter((block) => block.visible)
              .map((block) => renderSidebarBlock(block.id))}
          </aside>
        )}
      </div>
    </div>
  );
}
