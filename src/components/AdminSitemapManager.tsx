import { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildDefaultSitemapEntries,
  clampSitemapPriority,
  formatSitemapPriority,
  SITEMAP_CHANGE_FREQS,
} from '../data/seoRegistry';
import type {
  SeoConfig,
  SitemapChangeFreq,
  SitemapEntryMeta,
  ToolOverride,
} from '../types';

interface AdminSitemapManagerProps {
  seoDraft: SeoConfig;
  toolOverrides: Record<string, ToolOverride>;
  saving: boolean;
  onChangeEntries: (
    nextEntries: Record<string, SitemapEntryMeta>,
    nextToolPaths: string[]
  ) => void;
  onSaveSeo: () => Promise<void>;
  onSyncSitemap: (opts?: {
    touchLastmod?: boolean;
    resetDefaults?: boolean;
    autoRegenerate?: boolean;
    scheduleHours?: number;
  }) => Promise<void>;
  onChangeSchedule?: (patch: {
    sitemapAutoRegenerate?: boolean;
    sitemapScheduleHours?: number;
  }) => void;
}

type TypeFilter = 'all' | 'landing' | 'tool' | 'guide' | 'page';

const TYPE_LABELS: Record<SitemapEntryMeta['type'], string> = {
  landing: 'Landing',
  tool: 'Tool',
  guide: 'Guide',
  page: 'Page',
};

const TYPE_BADGE_CLASSES: Record<SitemapEntryMeta['type'], string> = {
  landing: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900',
  tool: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
  guide: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-900',
  page: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function AdminSitemapManager({
  seoDraft,
  toolOverrides,
  saving,
  onChangeEntries,
  onSaveSeo,
  onSyncSitemap,
  onChangeSchedule,
}: AdminSitemapManagerProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [bulkPriority, setBulkPriority] = useState('0.85');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<string>('sitemap.xml');
  const [previewXml, setPreviewXml] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [copiedXml, setCopiedXml] = useState(false);

  const autoRegenerate = seoDraft.sitemapAutoRegenerate !== false;
  const scheduleHours =
    seoDraft.sitemapScheduleHours === 1 ||
    seoDraft.sitemapScheduleHours === 6 ||
    seoDraft.sitemapScheduleHours === 12 ||
    seoDraft.sitemapScheduleHours === 24
      ? seoDraft.sitemapScheduleHours
      : 6;

  const PUBLIC_SITEMAP_ENDPOINTS = [
    { label: 'sitemap.xml', href: '/sitemap.xml', xml: true },
    { label: 'sitemap-index.xml', href: '/sitemap-index.xml', xml: true },
    { label: 'sitemap-pages.xml', href: '/sitemap-pages.xml', xml: true },
    { label: 'sitemap-tools.xml', href: '/sitemap-tools.xml', xml: true },
    { label: 'sitemap-guides.xml', href: '/sitemap-guides.xml', xml: true },
    { label: '/sitemap (HTML)', href: '/sitemap', xml: false },
  ];

  const loadPreview = async (file: string) => {
    setPreviewFile(file);
    setPreviewOpen(true);
    setPreviewLoading(true);
    try {
      const resp = await fetch(`/${file}`);
      const text = await resp.text();
      setPreviewXml(text);
    } catch {
      setPreviewXml('<!-- Unable to load XML preview -->');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownloadXml = async (file = 'sitemap.xml') => {
    try {
      const resp = await fetch(`/${file}`);
      const text = await resp.text();
      const blob = new Blob([text], { type: 'application/xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore download error
    }
  };

  const handleCopyXml = async () => {
    if (!previewXml) return;
    try {
      await navigator.clipboard.writeText(previewXml);
      setCopiedXml(true);
      window.setTimeout(() => setCopiedXml(false), 1800);
    } catch {
      // ignore clipboard permission errors
    }
  };

  const lastGenLabel = seoDraft.sitemapLastGeneratedAt
    ? new Date(seoDraft.sitemapLastGeneratedAt).toLocaleString()
    : 'Generated on startup';

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const mergedMap = useMemo(
    () => buildDefaultSitemapEntries(toolOverrides, seoDraft.sitemapEntries, today),
    [toolOverrides, seoDraft.sitemapEntries, today]
  );

  const allEntries = useMemo(() => Object.values(mergedMap), [mergedMap]);

  const counts = useMemo(() => {
    const included = allEntries.filter((e) => e.included);
    let newestLastmod = '';
    for (const e of included) {
      if (!newestLastmod || e.lastmod > newestLastmod) newestLastmod = e.lastmod;
    }
    return {
      total: allEntries.length,
      included: included.length,
      landing: included.filter((e) => e.type === 'landing').length,
      tool: included.filter((e) => e.type === 'tool').length,
      guide: included.filter((e) => e.type === 'guide').length,
      page: included.filter((e) => e.type === 'page').length,
      newestLastmod: newestLastmod || today,
    };
  }, [allEntries, today]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (typeFilter !== 'all' && entry.type !== typeFilter) return false;
      if (!q) return true;
      return (
        entry.path.toLowerCase().includes(q) ||
        entry.label.toLowerCase().includes(q)
      );
    });
  }, [allEntries, query, typeFilter]);

  const commitEntries = (nextMap: Record<string, SitemapEntryMeta>) => {
    const nextToolPaths = Object.values(nextMap)
      .filter((entry) => entry.type === 'tool' && entry.included)
      .map((entry) => entry.path);
    onChangeEntries(nextMap, nextToolPaths);
  };

  const updateRow = (path: string, patch: Partial<SitemapEntryMeta>) => {
    const current = mergedMap[path];
    if (!current) return;
    const nextEntry: SitemapEntryMeta = {
      ...current,
      ...patch,
      priority:
        patch.priority !== undefined
          ? clampSitemapPriority(patch.priority, current.priority)
          : current.priority,
    };
    commitEntries({
      ...mergedMap,
      [path]: nextEntry,
    });
  };

  const handleTouchVisibleLastmod = () => {
    const nextMap = { ...mergedMap };
    for (const entry of filteredEntries) {
      nextMap[entry.path] = {
        ...entry,
        lastmod: today,
      };
    }
    commitEntries(nextMap);
  };

  const handleApplyBulkPriority = () => {
    const targetPriority = clampSitemapPriority(Number(bulkPriority), 0.85);
    const nextMap = { ...mergedMap };
    for (const entry of filteredEntries) {
      nextMap[entry.path] = {
        ...entry,
        priority: targetPriority,
      };
    }
    commitEntries(nextMap);
  };

  return (
    <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
              Automated Sitemap Manager
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-3 h-3" /> {counts.included} / {counts.total} Indexed
            </span>
          </div>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Automatically tracks <code className="font-mono">lastmod</code> dates,{' '}
            <code className="font-mono">priority</code> weights (0.0–1.0), and{' '}
            <code className="font-mono">changefreq</code> across all active tools, SEO landing pages, guides, and public pages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              onSyncSitemap({
                touchLastmod: false,
                autoRegenerate,
                scheduleHours,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" /> Generate Now
          </button>
          <button
            type="button"
            onClick={() => loadPreview(previewFile)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Code2 className="w-3.5 h-3.5" /> Preview XML
          </button>
          <button
            type="button"
            onClick={() => handleDownloadXml('sitemap.xml')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" /> Download XML
          </button>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[var(--brand-accent,#2563EB)] hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Live /sitemap.xml <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Automation Schedule & Public Endpoints */}
      <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 font-semibold text-[#111827] dark:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={autoRegenerate}
                onChange={(e) =>
                  onChangeSchedule?.({ sitemapAutoRegenerate: e.target.checked })
                }
                className="accent-blue-600"
              />
              Auto-regenerate sitemaps
            </label>
            <label className="inline-flex items-center gap-1.5 text-[#475569] dark:text-slate-300">
              <span>Interval:</span>
              <select
                aria-label="Sitemap regeneration interval"
                value={scheduleHours}
                disabled={!autoRegenerate}
                onChange={(e) =>
                  onChangeSchedule?.({ sitemapScheduleHours: Number(e.target.value) })
                }
                className="rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium disabled:opacity-50"
              >
                <option value={1}>Every 1 hour</option>
                <option value={6}>Every 6 hours</option>
                <option value={12}>Every 12 hours</option>
                <option value={24}>Daily (24 hours)</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B] dark:text-slate-400">
            <span>Last generated: <strong className="text-[#111827] dark:text-slate-200">{lastGenLabel}</strong></span>
            {seoDraft.sitemapLastTrigger && (
              <span className="rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono uppercase text-[10px]">
                {seoDraft.sitemapLastTrigger}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400 mr-1">
            Public endpoints:
          </span>
          {PUBLIC_SITEMAP_ENDPOINTS.map((ep) => (
            <a
              key={ep.href}
              href={ep.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-mono text-[#334155] dark:text-slate-200 hover:border-blue-400 hover:text-[var(--brand-accent,#2563EB)]"
            >
              {ep.label}
              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
            </a>
          ))}
        </div>
      </div>

      {/* Expandable XML Preview */}
      {previewOpen && (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#0F172A] text-slate-100 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {PUBLIC_SITEMAP_ENDPOINTS.filter((ep) => ep.xml).map((ep) => (
                <button
                  key={ep.label}
                  type="button"
                  onClick={() => loadPreview(ep.label)}
                  className={`rounded px-2 py-1 font-mono text-[11px] ${
                    previewFile === ep.label
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {ep.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyXml}
                className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
              >
                {copiedXml ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copiedXml ? 'Copied' : 'Copy XML'}
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close XML preview"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <pre className="max-h-72 overflow-auto p-3.5 font-mono text-[11px] leading-relaxed text-emerald-200">
            {previewLoading ? 'Loading XML...' : previewXml}
          </pre>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950 p-3">
          <span className="text-[#64748B] dark:text-slate-400">Landing &amp; Hubs</span>
          <p className="mt-1 font-display text-lg font-bold text-[#111827] dark:text-white tabular-nums">
            {counts.landing}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950 p-3">
          <span className="text-[#64748B] dark:text-slate-400">Live Tools</span>
          <p className="mt-1 font-display text-lg font-bold text-[#111827] dark:text-white tabular-nums">
            {counts.tool}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950 p-3">
          <span className="text-[#64748B] dark:text-slate-400">Guides</span>
          <p className="mt-1 font-display text-lg font-bold text-[#111827] dark:text-white tabular-nums">
            {counts.guide}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950 p-3">
          <span className="text-[#64748B] dark:text-slate-400">Info &amp; Legal</span>
          <p className="mt-1 font-display text-lg font-bold text-[#111827] dark:text-white tabular-nums">
            {counts.page}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950 p-3">
          <span className="text-[#64748B] dark:text-slate-400">Newest lastmod</span>
          <p className="mt-1 font-mono text-sm font-bold text-[#111827] dark:text-white tabular-nums">
            {counts.newestLastmod}
          </p>
        </div>
      </div>

      {/* Action & Filter Toolbar */}
      <div className="flex flex-col gap-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${allEntries.length})`],
                ['landing', `Landing (${allEntries.filter((e) => e.type === 'landing').length})`],
                ['tool', `Tools (${allEntries.filter((e) => e.type === 'tool').length})`],
                ['guide', `Guides (${allEntries.filter((e) => e.type === 'guide').length})`],
                ['page', `Pages (${allEntries.filter((e) => e.type === 'page').length})`],
              ] as Array<[TypeFilter, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTypeFilter(id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  typeFilter === id
                    ? 'bg-[var(--brand-accent,#2563EB)] text-white'
                    : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#475569] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#94A3B8]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter path or tool name..."
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => onSyncSitemap({})}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync All Tools &amp; Landing Pages
            </button>
            <button
              type="button"
              disabled={saving || filteredEntries.length === 0}
              onClick={handleTouchVisibleLastmod}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <CalendarClock className="w-3.5 h-3.5" /> Set Visible lastmod to Today
            </button>
            <div className="inline-flex items-center gap-1.5">
              <select
                aria-label="Bulk priority"
                value={bulkPriority}
                onChange={(e) => setBulkPriority(e.target.value)}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs font-mono"
              >
                <option value="1.0">1.0</option>
                <option value="0.9">0.9</option>
                <option value="0.85">0.85</option>
                <option value="0.8">0.8</option>
                <option value="0.7">0.7</option>
                <option value="0.6">0.6</option>
                <option value="0.5">0.5</option>
                <option value="0.4">0.4</option>
              </select>
              <button
                type="button"
                disabled={saving || filteredEntries.length === 0}
                onClick={handleApplyBulkPriority}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                Apply Priority to Visible
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                onSyncSitemap({ resetDefaults: true, touchLastmod: true })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-[#475569] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={onSaveSeo}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> Save Sitemap
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto max-h-[460px] overflow-y-auto rounded-xl border border-[#E5E7EB] dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 z-10 bg-[#F8FAFC] dark:bg-slate-800 text-[#64748B] dark:text-slate-300 border-b border-[#E5E7EB] dark:border-slate-700">
            <tr>
              <th className="px-3 py-2.5 text-center w-14">Index</th>
              <th className="px-3 py-2.5">Page / Tool &amp; URL</th>
              <th className="px-3 py-2.5 w-24">Type</th>
              <th className="px-3 py-2.5 w-40">Last Modified</th>
              <th className="px-3 py-2.5 w-28">Priority</th>
              <th className="px-3 py-2.5 w-32">Change Freq</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
            {filteredEntries.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-xs text-[#64748B]"
                >
                  No sitemap entries match your filter.
                </td>
              </tr>
            ) : (
              filteredEntries.map((entry) => (
                <tr
                  key={entry.path}
                  className={
                    entry.included
                      ? 'bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                      : 'bg-slate-50/70 dark:bg-slate-950/60 opacity-60'
                  }
                >
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      aria-label={`Include ${entry.path} in sitemap.xml`}
                      checked={entry.included}
                      onChange={(e) =>
                        updateRow(entry.path, { included: e.target.checked })
                      }
                      className="accent-blue-600"
                    />
                  </td>
                  <td className="px-3 py-2 min-w-[220px]">
                    <p className="font-semibold text-[#111827] dark:text-white truncate max-w-xs">
                      {entry.label}
                    </p>
                    <p className="font-mono text-[11px] text-[#64748B] dark:text-slate-400 truncate max-w-xs">
                      {entry.path}
                    </p>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${
                        TYPE_BADGE_CLASSES[entry.type]
                      }`}
                    >
                      {TYPE_LABELS[entry.type]}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="date"
                      aria-label={`lastmod for ${entry.path}`}
                      value={entry.lastmod}
                      onChange={(e) => {
                        if (e.target.value) {
                          updateRow(entry.path, { lastmod: e.target.value });
                        }
                      }}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono text-[11px] tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.05}
                        aria-label={`priority for ${entry.path}`}
                        value={entry.priority}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (!Number.isNaN(parsed)) {
                            updateRow(entry.path, { priority: parsed });
                          }
                        }}
                        className="w-16 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono text-[11px] tabular-nums"
                      />
                      <span className="text-[10px] font-mono text-[#94A3B8]">
                        {formatSitemapPriority(entry.priority)}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      aria-label={`changefreq for ${entry.path}`}
                      value={entry.changefreq}
                      onChange={(e) =>
                        updateRow(entry.path, {
                          changefreq: e.target.value as SitemapChangeFreq,
                        })
                      }
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-[11px]"
                    >
                      {SITEMAP_CHANGE_FREQS.map((freq) => (
                        <option key={freq} value={freq}>
                          {freq}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
