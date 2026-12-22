import type { EffectiveTool } from '../context/AppContext';
import { useApp } from '../context/AppContext';
import { getToolIcon } from '../utils/iconMap';

export function ToolCard({ tool }: { tool: EffectiveTool }) {
  const { navigate } = useApp();
  const Icon = getToolIcon(tool.icon);

  return (
    <a
      href={tool.path}
      onClick={(e) => {
        e.preventDefault();
        navigate(tool.path);
      }}
      className="group flex flex-col rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-left transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${tool.iconTint}`}>
          <Icon className="w-5 h-5" />
        </span>
        {tool.comingSoon && (
          <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
            Coming soon
          </span>
        )}
      </div>

      <h3 className="mt-4 font-display text-[16px] font-semibold text-[#111827] dark:text-white leading-snug group-hover:text-[var(--brand-accent,#2563EB)] transition-colors">
        {tool.name}
      </h3>
      <p className="mt-1.5 text-[13px] leading-relaxed text-[#64748B] dark:text-slate-400 line-clamp-2">
        {tool.shortDescription}
      </p>
    </a>
  );
}
