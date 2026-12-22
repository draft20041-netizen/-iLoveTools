import { useMemo, useRef, useState } from 'react';
import {
  Code2,
  Columns2,
  ExternalLink,
  Eye,
  RotateCcw,
  Save,
} from 'lucide-react';
import { CONTENT_PAGE_KEYS, CONTENT_PAGE_META, DEFAULT_CONTENT_PAGES } from '../data/defaultPages';
import type { ContentPageData, ContentPageKey, ContentPagesMap } from '../types';
import { sanitizePageHtml } from '../utils/sanitizeHtml';

interface AdminPagesEditorProps {
  pages: ContentPagesMap;
  saving: boolean;
  onSavePage: (key: ContentPageKey, data: ContentPageData) => Promise<ContentPageData | null>;
  onResetPage: (key: ContentPageKey) => Promise<ContentPageData | null>;
  onOpenPath: (path: string) => void;
}

type ViewMode = 'code' | 'split' | 'preview';

const HTML_SNIPPETS: Array<{ label: string; snippet: string }> = [
  { label: 'H2', snippet: '\n<h2>Section Heading</h2>\n' },
  { label: 'H3', snippet: '\n<h3>Subheading</h3>\n' },
  { label: 'Paragraph', snippet: '\n<p>Write your paragraph here.</p>\n' },
  { label: 'Bold', snippet: '<strong>bold text</strong>' },
  { label: 'Link', snippet: '<a href="https://example.com" target="_blank" rel="noopener noreferrer">link text</a>' },
  {
    label: 'List',
    snippet: '\n<ul>\n  <li>First item</li>\n  <li>Second item</li>\n</ul>\n',
  },
  {
    label: 'Callout',
    snippet: '\n<section class="page-callout">\n  <p><strong>Note:</strong> Highlight important information here.</p>\n</section>\n',
  },
  {
    label: 'Card Grid',
    snippet:
      '\n<div class="page-grid">\n  <div class="page-card">\n    <h3>Card Title</h3>\n    <p>Short supporting detail.</p>\n  </div>\n  <div class="page-card">\n    <h3>Card Title</h3>\n    <p>Short supporting detail.</p>\n  </div>\n</div>\n',
  },
  {
    label: 'Table',
    snippet:
      '\n<table>\n  <thead>\n    <tr><th>Item</th><th>Description</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Example</td><td>Details here</td></tr>\n  </tbody>\n</table>\n',
  },
  {
    label: 'Quote',
    snippet: '\n<blockquote>Highlighted statement or legal note.</blockquote>\n',
  },
];

export function AdminPagesEditor({
  pages,
  saving,
  onSavePage,
  onResetPage,
  onOpenPath,
}: AdminPagesEditorProps) {
  const [selectedKey, setSelectedKey] = useState<ContentPageKey>('privacy');
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [confirmReset, setConfirmReset] = useState(false);
  const [drafts, setDrafts] = useState<ContentPagesMap>(() => ({
    about: { ...DEFAULT_CONTENT_PAGES.about, ...(pages.about || {}) },
    privacy: { ...DEFAULT_CONTENT_PAGES.privacy, ...(pages.privacy || {}) },
    terms: { ...DEFAULT_CONTENT_PAGES.terms, ...(pages.terms || {}) },
    cookies: { ...DEFAULT_CONTENT_PAGES.cookies, ...(pages.cookies || {}) },
  }));
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const currentDraft = drafts[selectedKey];
  const currentMeta = CONTENT_PAGE_META[selectedKey];
  const sanitizedPreview = useMemo(() => sanitizePageHtml(currentDraft.html), [currentDraft.html]);

  const isDirty = useMemo(() => {
    const saved = pages[selectedKey] || DEFAULT_CONTENT_PAGES[selectedKey];
    return (
      currentDraft.title !== saved.title ||
      currentDraft.subtitle !== saved.subtitle ||
      currentDraft.lastUpdated !== saved.lastUpdated ||
      currentDraft.html !== saved.html
    );
  }, [currentDraft, pages, selectedKey]);

  const updateField = <K extends keyof ContentPageData>(field: K, value: ContentPageData[K]) => {
    setDrafts((prev) => ({
      ...prev,
      [selectedKey]: {
        ...prev[selectedKey],
        [field]: value,
      },
    }));
  };

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      updateField('html', currentDraft.html + snippet);
      return;
    }
    const start = el.selectionStart ?? currentDraft.html.length;
    const end = el.selectionEnd ?? currentDraft.html.length;
    const next = currentDraft.html.slice(0, start) + snippet + currentDraft.html.slice(end);
    updateField('html', next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleSave = async () => {
    const saved = await onSavePage(selectedKey, currentDraft);
    if (saved) {
      setDrafts((prev) => ({
        ...prev,
        [selectedKey]: { ...saved },
      }));
    }
  };

  const handleReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setConfirmReset(false);
    const resetData = await onResetPage(selectedKey);
    if (resetData) {
      setDrafts((prev) => ({
        ...prev,
        [selectedKey]: { ...resetData },
      }));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white">
            Content &amp; Legal Pages
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Edit About Us, Privacy Policy, Terms of Service, and Cookie Policy using styled HTML. Scripts and unsafe attributes are stripped automatically on save and display.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenPath(currentMeta.path)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-[#111827] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800 w-fit shrink-0"
        >
          View live page <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Page selector tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
        {CONTENT_PAGE_KEYS.map((key) => {
          const meta = CONTENT_PAGE_META[key];
          const active = selectedKey === key;
          const saved = pages[key] || DEFAULT_CONTENT_PAGES[key];
          const d = drafts[key];
          const pageDirty =
            d.title !== saved.title ||
            d.subtitle !== saved.subtitle ||
            d.lastUpdated !== saved.lastUpdated ||
            d.html !== saved.html;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSelectedKey(key);
                setConfirmReset(false);
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]'
                  : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
              }`}
            >
              <span>{meta.label}</span>
              {pageDirty && (
                <span className="h-2 w-2 rounded-full bg-amber-400" title="Unsaved changes" />
              )}
            </button>
          );
        })}
      </div>

      {/* Metadata fields */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block text-sm md:col-span-2">
            <span className="block font-medium mb-1">Page title</span>
            <input
              type="text"
              maxLength={140}
              value={currentDraft.title}
              onChange={(e) => updateField('title', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="block font-medium mb-1">Last updated label</span>
            <input
              type="text"
              maxLength={60}
              value={currentDraft.lastUpdated}
              onChange={(e) => updateField('lastUpdated', e.target.value)}
              placeholder="e.g. December 2026"
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <label className="block text-sm">
          <span className="block font-medium mb-1">Subtitle / meta description</span>
          <input
            type="text"
            maxLength={320}
            value={currentDraft.subtitle}
            onChange={(e) => updateField('subtitle', e.target.value)}
            className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
          />
        </label>

        {/* Toolbar & View Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400 mr-1">
              Insert:
            </span>
            {HTML_SNIPPETS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => insertSnippet(item.snippet)}
                className="rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-[#334155] dark:text-slate-200 hover:bg-[#E2E8F0] dark:hover:bg-slate-700 transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-lg bg-[#F1F5F9] dark:bg-slate-800 p-1 w-fit shrink-0">
            {[
              { id: 'code' as const, label: 'HTML', icon: Code2 },
              { id: 'split' as const, label: 'Split', icon: Columns2 },
              { id: 'preview' as const, label: 'Preview', icon: Eye },
            ].map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    viewMode === mode.id
                      ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Editor & Live Preview Area */}
        <div
          className={`grid gap-4 ${
            viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {viewMode !== 'preview' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
                <span>HTML body ({currentMeta.path})</span>
                <span className="font-mono">{currentDraft.html.length.toLocaleString()} / 80,000 chars</span>
              </div>
              <textarea
                ref={textareaRef}
                value={currentDraft.html}
                onChange={(e) => updateField('html', e.target.value)}
                rows={20}
                spellCheck={false}
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-4 font-mono text-xs leading-relaxed text-[#0F172A] dark:text-slate-100 focus:border-[var(--brand-accent,#2563EB)] focus:outline-none"
              />
            </div>
          )}

          {viewMode !== 'code' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
                <span>Sanitized live preview</span>
                <span>Matches public page styling</span>
              </div>
              <div className="max-h-[480px] overflow-y-auto rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-[#0B1120] p-5 sm:p-6">
                <h1 className="font-display text-2xl font-bold text-[#111827] dark:text-white">
                  {currentDraft.title}
                </h1>
                {currentDraft.subtitle && (
                  <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-300">
                    {currentDraft.subtitle}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 pb-4 mb-4 border-b border-[#E2E8F0] dark:border-slate-800">
                  Last updated: {currentDraft.lastUpdated}
                </p>
                <div
                  className="page-html-content"
                  dangerouslySetInnerHTML={{ __html: sanitizedPreview }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <button
            type="button"
            disabled={saving}
            onClick={handleReset}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
              confirmReset
                ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                : 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {confirmReset ? 'Click again to restore default' : 'Reset to default'}
          </button>

          <button
            type="button"
            disabled={saving || !isDirty}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : `Save ${currentMeta.label}`}
          </button>
        </div>
      </div>
    </div>
  );
}
