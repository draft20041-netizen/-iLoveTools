import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AdUnit } from '../components/AdUnit';
import { SeoHead } from '../components/SeoHead';
import { ToolCard } from '../components/ToolCard';
import { useApp } from '../context/AppContext';
import { CATEGORY_META } from '../data/tools';
import type { ToolCategory } from '../types';

export function CategoryPage({ category }: { category: ToolCategory | 'all' }) {
  const { enabledTools, siteConfig } = useApp();
  const [query, setQuery] = useState('');
  const [sub, setSub] = useState('all');

  const meta =
    category === 'all'
      ? {
          name: 'All Online Tools',
          description: 'Browse every free PDF, image, QR, URL, text, developer, and calculator tool in one place.',
          path: '/all-tools',
        }
      : CATEGORY_META[category];

  const baseList = useMemo(
    () => (category === 'all' ? enabledTools : enabledTools.filter((t) => t.category === category)),
    [enabledTools, category]
  );

  const subCategories = useMemo(() => {
    const set = new Set(baseList.map((t) => t.subCategory));
    return ['all', ...Array.from(set)];
  }, [baseList]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return baseList.filter((t) => {
      if (sub !== 'all' && t.subCategory !== sub) return false;
      if (!q) return true;
      return `${t.name} ${t.shortDescription} ${t.keywords.join(' ')}`.toLowerCase().includes(q);
    });
  }, [baseList, query, sub]);

  const workingCount = filtered.filter((t) => !t.comingSoon).length;

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <SeoHead
        title={`${meta.name} – Free Online Utilities`}
        description={meta.description}
        canonicalPath={meta.path}
      />

      <div className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
          {meta.name}
        </h1>
        <p className="mt-2.5 text-base text-[#64748B] dark:text-slate-400 leading-relaxed">
          {meta.description}
        </p>
        <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
          {workingCount} live tool(s) available · Free with no signup · {siteConfig.brandName}
        </p>
      </div>

      <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5 rounded-lg bg-[#F1F5F9] dark:bg-slate-800/80 p-1 w-fit">
          {subCategories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setSub(item)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                sub === item
                  ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              {item === 'all' ? 'All' : item}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools..."
            className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <AdUnit slotId="home_banner" className="mt-8" />

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-sm font-medium text-[#111827] dark:text-white">No tools match “{query}”.</p>
          <button type="button" onClick={() => { setQuery(''); setSub('all'); }} className="mt-3 text-xs font-semibold text-[var(--brand-accent,#2563EB)] hover:underline">
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
