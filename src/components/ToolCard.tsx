import { useState } from 'react';
import { Check, Share2, Star } from 'lucide-react';
import type { EffectiveTool } from '../context/AppContext';
import { useApp } from '../context/AppContext';
import { getToolIcon } from '../utils/iconMap';
import { buildToolShareUrl, copyTextToClipboard } from './ShareToolButton';

export function ToolCard({ tool }: { tool: EffectiveTool }) {
  const { navigate, favoriteToolIds, toggleFavoriteTool, language, t, tx } = useApp();
  const [copied, setCopied] = useState(false);
  const Icon = getToolIcon(tool.icon);
  const isFav = favoriteToolIds.includes(tool.id);

  const handleQuickShare = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const url = buildToolShareUrl(tool.path, language);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: tool.name,
          text: tool.shortDescription,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <a
      href={tool.path}
      onClick={(e) => {
        e.preventDefault();
        navigate(tool.path);
      }}
      className="group relative flex flex-col rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-left transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${tool.iconTint}`}>
          <Icon className="w-5 h-5" />
        </span>
        <div className="flex items-center gap-1">
          {tool.comingSoon && (
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap mr-0.5">
              {tx('Coming soon')}
            </span>
          )}
          <button
            type="button"
            onClick={handleQuickShare}
            aria-label={copied ? t('tool.linkCopied') : `${t('tool.share')} ${tool.name}`}
            title={copied ? t('tool.linkCopied') : t('tool.shareTitle')}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-all cursor-pointer ${
              copied
                ? 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/60 opacity-100'
                : 'text-[#94A3B8] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[var(--brand-accent,#2563EB)] hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleFavoriteTool(tool.id);
            }}
            aria-label={isFav ? tx('Remove {name} from favorites', { name: tool.name }) : tx('Pin {name} to favorites', { name: tool.name })}
            title={isFav ? tx('Remove from favorites') : tx('Pin to favorites')}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-all cursor-pointer ${
              isFav
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/50 opacity-100'
                : 'text-[#94A3B8] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      <h3 className="mt-3 font-display text-[15px] font-semibold text-[#111827] dark:text-white leading-snug group-hover:text-[var(--brand-accent,#2563EB)] transition-colors">
        {tool.name}
      </h3>
      <p className="mt-1 text-[13px] leading-relaxed text-[#64748B] dark:text-slate-400 line-clamp-2">
        {tool.shortDescription}
      </p>
    </a>
  );
}
