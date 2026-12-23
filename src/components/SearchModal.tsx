import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_META } from '../data/tools';
import { localizeCategoryMeta } from '../i18n/translations';
import { getToolIcon } from '../utils/iconMap';

export function SearchModal() {
  const { searchOpen, setSearchOpen, enabledTools, navigate, language, tx } = useApp();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [searchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return enabledTools.filter((t) => t.popular).slice(0, 8);
    }
    return enabledTools
      .filter((t) => {
        const hay = `${t.name} ${t.shortDescription} ${t.category} ${t.subCategory} ${t.keywords.join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 14);
  }, [query, enabledTools]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!searchOpen) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(results.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      navigate(results[activeIndex].path);
    } else if (e.key === 'Escape') {
      setSearchOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 backdrop-blur-xs pt-20 px-4"
      onClick={() => setSearchOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label={tx('Search tools')}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E2E8F0] dark:border-slate-800 px-4 py-3.5">
          <Search className="w-5 h-5 text-[#64748B] dark:text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={tx('Search for a tool (e.g., merge pdf, compress, qr code)...')}
            className="w-full bg-transparent text-sm text-[#111827] dark:text-white placeholder:text-[#94A3B8] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={tx('Close search')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[400px] overflow-y-auto p-2">
          <div className="px-3 py-1.5 text-xs font-medium text-[#64748B] dark:text-slate-400">
            {query.trim() ? tx('Matches ({count})', { count: results.length }) : tx('Popular Tools')}
          </div>
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-[#111827] dark:text-white">{tx('No tools found for “{query}”', { query })}</p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{tx('Try searching for PDF, image, QR, URL, JSON, or calculator.')}</p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {results.map((tool, index) => {
                const Icon = getToolIcon(tool.icon);
                const selected = index === activeIndex;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => navigate(tool.path)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      selected
                        ? 'bg-blue-50 dark:bg-blue-950/50'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tool.iconTint}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#111827] dark:text-white truncate">{tool.name}</span>
                        <span className="text-xs text-[#64748B] dark:text-slate-400 shrink-0">
                          {localizeCategoryMeta(tool.category, language, CATEGORY_META[tool.category]).shortName}
                        </span>
                        {tool.comingSoon && (
                          <span className="text-xs text-amber-700 dark:text-amber-400 shrink-0">{tx('· Coming soon')}</span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">{tool.shortDescription}</p>
                    </div>
                    <ArrowRight className={`w-4 h-4 shrink-0 ${selected ? 'text-[var(--brand-accent,#2563EB)]' : 'text-slate-300 dark:text-slate-600'}`} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/80 px-4 py-2 text-[11px] text-[#64748B] dark:text-slate-400">
          <span>{tx('Use ↑ ↓ to navigate · Enter to open')}</span>
          <span>{tx('Esc to close')}</span>
        </div>
      </div>
    </div>
  );
}
