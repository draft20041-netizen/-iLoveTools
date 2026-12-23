import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  LayoutTemplate,
  Lock,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  DEFAULT_TOOL_LAYOUT,
  TOOL_LAYOUT_PRESETS,
  TOOL_MAIN_BLOCK_META,
  TOOL_SIDEBAR_BLOCK_META,
  normalizeToolLayout,
} from '../data/defaultToolLayout';
import type {
  SiteConfig,
  ToolHeaderStyle,
  ToolLayoutConfig,
  ToolLayoutPresetMode,
  ToolMainBlockId,
  ToolSidebarBlockId,
  ToolSurfaceStyle,
} from '../types';

interface AdminToolLayoutDesignerProps {
  siteDraft: SiteConfig;
  setSiteDraft: (next: SiteConfig) => void;
  saving: boolean;
  onSave: (next: SiteConfig) => Promise<void>;
}

const MODE_OPTIONS: Array<{
  id: ToolLayoutPresetMode;
  label: string;
  hint: string;
}> = [
  { id: 'sidebar-right', label: 'Right Sidebar', hint: 'Main left · Rail right' },
  { id: 'sidebar-left', label: 'Left Sidebar', hint: 'Rail left · Main right' },
  { id: 'centered', label: 'Centered Focus', hint: 'Single column · 960px' },
  { id: 'wide', label: 'Wide Studio', hint: '1400px · Sidebars & sliders' },
];

export function AdminToolLayoutDesigner({
  siteDraft,
  setSiteDraft,
  saving,
  onSave,
}: AdminToolLayoutDesignerProps) {
  const layout = normalizeToolLayout(siteDraft.toolLayout);
  const [dragZone, setDragZone] = useState<'main' | 'sidebar' | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const updateLayout = (patch: Partial<ToolLayoutConfig>) => {
    const nextLayout = normalizeToolLayout({ ...layout, ...patch });
    setSiteDraft({ ...siteDraft, toolLayout: nextLayout });
  };

  const applyPreset = (presetConfig: ToolLayoutConfig) => {
    setSiteDraft({ ...siteDraft, toolLayout: normalizeToolLayout(presetConfig) });
  };

  const reorderMain = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= layout.mainBlocks.length || to >= layout.mainBlocks.length) {
      return;
    }
    const next = [...layout.mainBlocks];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    updateLayout({ mainBlocks: next });
  };

  const reorderSidebar = (from: number, to: number) => {
    if (
      from === to ||
      from < 0 ||
      to < 0 ||
      from >= layout.sidebarBlocks.length ||
      to >= layout.sidebarBlocks.length
    ) {
      return;
    }
    const next = [...layout.sidebarBlocks];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    updateLayout({ sidebarBlocks: next });
  };

  const toggleMainVisibility = (id: ToolMainBlockId) => {
    const meta = TOOL_MAIN_BLOCK_META[id];
    if (meta.locked) return;
    updateLayout({
      mainBlocks: layout.mainBlocks.map((b) => (b.id === id ? { ...b, visible: !b.visible } : b)),
    });
  };

  const toggleSidebarVisibility = (id: ToolSidebarBlockId) => {
    updateLayout({
      sidebarBlocks: layout.sidebarBlocks.map((b) => (b.id === id ? { ...b, visible: !b.visible } : b)),
    });
  };

  const clearDrag = () => {
    setDragZone(null);
    setDragIndex(null);
    setOverIndex(null);
  };

  const visibleMainBlocks = layout.mainBlocks.filter((b) => b.visible);
  const visibleSidebarBlocks = layout.sidebarBlocks.filter((b) => b.visible);

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <LayoutTemplate className="w-5 h-5 text-[var(--brand-accent,#2563EB)]" />
              <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
                Tool Page Layout Designer
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Drag sections into any order, toggle visibility, and switch column structure across all tool pages.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPreset(DEFAULT_TOOL_LAYOUT)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-medium text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Default
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => onSave({ ...siteDraft, toolLayout: layout })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> Save Tool Layout
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
          <p className="text-xs font-semibold text-[#475569] dark:text-slate-300 mb-2.5">
            Quick Layout Presets
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {TOOL_LAYOUT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.config)}
                className="text-left rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/70 dark:bg-slate-950/60 p-3 hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
              >
                <p className="text-xs font-semibold text-[#111827] dark:text-white">{preset.name}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400 leading-snug">
                  {preset.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mode & Surface Controls */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div>
          <p className="text-xs font-semibold text-[#475569] dark:text-slate-300 mb-2.5">
            Column &amp; Viewport Structure
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {MODE_OPTIONS.map((opt) => {
              const active = layout.mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateLayout({ mode: opt.id })}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    active
                      ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-500/40'
                      : 'border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {/* Mini structure wireframe diagram */}
                  <div className="mb-2 h-8 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 flex gap-1">
                    {opt.id === 'sidebar-left' && (
                      <>
                        <div className="w-1/4 rounded-xs bg-slate-300 dark:bg-slate-700" />
                        <div className="flex-1 rounded-xs bg-blue-500/30 dark:bg-blue-500/40" />
                      </>
                    )}
                    {opt.id === 'sidebar-right' && (
                      <>
                        <div className="flex-1 rounded-xs bg-blue-500/30 dark:bg-blue-500/40" />
                        <div className="w-1/4 rounded-xs bg-slate-300 dark:bg-slate-700" />
                      </>
                    )}
                    {opt.id === 'centered' && (
                      <div className="mx-auto w-3/4 rounded-xs bg-blue-500/30 dark:bg-blue-500/40" />
                    )}
                    {opt.id === 'wide' && (
                      <>
                        <div className="flex-1 rounded-xs bg-blue-500/40" />
                        <div className="w-1/5 rounded-xs bg-slate-300 dark:bg-slate-700" />
                      </>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[#111827] dark:text-white">{opt.label}</p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">{opt.hint}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-800 text-xs">
          <div>
            <span className="block font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
              Header Style
            </span>
            <div className="inline-flex rounded-lg bg-[#F1F5F9] dark:bg-slate-800 p-1">
              {(
                [
                  ['compact', 'Compact Studio'],
                  ['standard', 'Spacious Editorial'],
                ] as Array<[ToolHeaderStyle, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateLayout({ headerStyle: id })}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                    layout.headerStyle === id
                      ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#64748B] dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
              Workspace Surface
            </span>
            <div className="inline-flex rounded-lg bg-[#F1F5F9] dark:bg-slate-800 p-1">
              {(
                [
                  ['card', 'Clean Card'],
                  ['elevated', 'Elevated Studio'],
                  ['minimal', 'Minimal Hairline'],
                ] as Array<[ToolSurfaceStyle, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateLayout({ surfaceStyle: id })}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                    layout.surfaceStyle === id
                      ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#64748B] dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-2 text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-[#334155] dark:text-slate-300">
            <input
              type="checkbox"
              checked={layout.showBreadcrumbs}
              onChange={(e) => updateLayout({ showBreadcrumbs: e.target.checked })}
              className="accent-blue-600"
            />
            Show breadcrumb navigation
          </label>
          <label className="inline-flex items-center gap-2 font-medium text-[#334155] dark:text-slate-300">
            <input
              type="checkbox"
              checked={layout.showToolIcon}
              onChange={(e) => updateLayout({ showToolIcon: e.target.checked })}
              className="accent-blue-600"
            />
            Show tool icon badge in header
          </label>
          <label className="inline-flex items-center gap-2 font-medium text-[#334155] dark:text-slate-300">
            <input
              type="checkbox"
              checked={layout.stickySidebar}
              onChange={(e) => updateLayout({ stickySidebar: e.target.checked })}
              className="accent-blue-600"
            />
            Sticky desktop sidebar while scrolling
          </label>
        </div>
      </div>

      {/* Drag & Drop Canvas + Live Wireframe Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
        <div className="space-y-5">
          {/* Main Column Draggable List */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                  Main Column Sections (Drag to Reorder)
                </h3>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                  Drag cards or use arrows to arrange vertical flow inside the main column.
                </p>
              </div>
              <span className="text-[11px] font-mono text-[#64748B] dark:text-slate-400 tabular-nums">
                {visibleMainBlocks.length}/{layout.mainBlocks.length} visible
              </span>
            </div>

            <div className="space-y-2">
              {layout.mainBlocks.map((block, idx) => {
                const meta = TOOL_MAIN_BLOCK_META[block.id];
                const isDragging = dragZone === 'main' && dragIndex === idx;
                const isOver = dragZone === 'main' && overIndex === idx && dragIndex !== idx;
                return (
                  <div
                    key={block.id}
                    draggable
                    onDragStart={(e) => {
                      setDragZone('main');
                      setDragIndex(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', `main:${idx}`);
                    }}
                    onDragOver={(e) => {
                      if (dragZone !== 'main') return;
                      e.preventDefault();
                      setOverIndex(idx);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragZone === 'main' && dragIndex !== null) {
                        reorderMain(dragIndex, idx);
                      }
                      clearDrag();
                    }}
                    onDragEnd={clearDrag}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all select-none cursor-grab active:cursor-grabbing ${
                      isOver
                        ? 'border-blue-500 ring-2 ring-blue-500/30 bg-blue-50/50 dark:bg-blue-950/30'
                        : isDragging
                        ? 'opacity-50 border-dashed border-slate-400'
                        : block.visible
                        ? 'border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/80 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
                        : 'border-[#E2E8F0] dark:border-slate-800 bg-slate-100/60 dark:bg-slate-950/20 opacity-60'
                    }`}
                  >
                    <GripVertical className="w-4 h-4 text-[#94A3B8] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                          {meta.label}
                        </p>
                      </div>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                        {meta.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderMain(idx, idx - 1)}
                        className="rounded-md p-1.5 text-[#64748B] hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === layout.mainBlocks.length - 1}
                        onClick={() => reorderMain(idx, idx + 1)}
                        className="rounded-md p-1.5 text-[#64748B] hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      {meta.locked ? (
                        <span
                          className="rounded-md p-1.5 text-[#94A3B8]"
                          title="Core workspace block cannot be hidden"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleMainVisibility(block.id)}
                          className={`rounded-md p-1.5 transition-colors ${
                            block.visible
                              ? 'text-blue-600 dark:text-blue-400 hover:bg-white dark:hover:bg-slate-800'
                              : 'text-[#94A3B8] hover:bg-white dark:hover:bg-slate-800'
                          }`}
                          title={block.visible ? 'Hide section' : 'Show section'}
                        >
                          {block.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sidebar Widgets Draggable List */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                  Desktop Sidebar Widgets
                </h3>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                  {layout.mode === 'centered'
                    ? 'Sidebar is hidden in Centered Focus mode.'
                    : 'Drag to reorder sidebar widgets shown on desktop screens.'}
                </p>
              </div>
              <span className="text-[11px] font-mono text-[#64748B] dark:text-slate-400 tabular-nums">
                {visibleSidebarBlocks.length}/{layout.sidebarBlocks.length} visible
              </span>
            </div>

            <div className={`space-y-2 ${layout.mode === 'centered' ? 'opacity-50 pointer-events-none' : ''}`}>
              {layout.sidebarBlocks.map((block, idx) => {
                const meta = TOOL_SIDEBAR_BLOCK_META[block.id];
                const isDragging = dragZone === 'sidebar' && dragIndex === idx;
                const isOver = dragZone === 'sidebar' && overIndex === idx && dragIndex !== idx;
                return (
                  <div
                    key={block.id}
                    draggable
                    onDragStart={(e) => {
                      setDragZone('sidebar');
                      setDragIndex(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', `sidebar:${idx}`);
                    }}
                    onDragOver={(e) => {
                      if (dragZone !== 'sidebar') return;
                      e.preventDefault();
                      setOverIndex(idx);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragZone === 'sidebar' && dragIndex !== null) {
                        reorderSidebar(dragIndex, idx);
                      }
                      clearDrag();
                    }}
                    onDragEnd={clearDrag}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all select-none cursor-grab active:cursor-grabbing ${
                      isOver
                        ? 'border-blue-500 ring-2 ring-blue-500/30 bg-blue-50/50 dark:bg-blue-950/30'
                        : isDragging
                        ? 'opacity-50 border-dashed border-slate-400'
                        : block.visible
                        ? 'border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/80 dark:bg-slate-950/50'
                        : 'border-[#E2E8F0] dark:border-slate-800 bg-slate-100/60 dark:bg-slate-950/20 opacity-60'
                    }`}
                  >
                    <GripVertical className="w-4 h-4 text-[#94A3B8] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                        {meta.label}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                        {meta.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderSidebar(idx, idx - 1)}
                        className="rounded-md p-1.5 text-[#64748B] hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === layout.sidebarBlocks.length - 1}
                        onClick={() => reorderSidebar(idx, idx + 1)}
                        className="rounded-md p-1.5 text-[#64748B] hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSidebarVisibility(block.id)}
                        className={`rounded-md p-1.5 transition-colors ${
                          block.visible
                            ? 'text-blue-600 dark:text-blue-400 hover:bg-white dark:hover:bg-slate-800'
                            : 'text-[#94A3B8] hover:bg-white dark:hover:bg-slate-800'
                        }`}
                        title={block.visible ? 'Hide widget' : 'Show widget'}
                      >
                        {block.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Visual Blueprint */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sticky top-20">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
              Live Layout Preview
            </h3>
            <span className="text-[11px] text-[#64748B] dark:text-slate-400">
              {layout.mode} · {layout.surfaceStyle}
            </span>
          </div>

          <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 space-y-2.5">
            {layout.showBreadcrumbs && (
              <div className="h-2.5 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            )}

            <div
              className={`grid gap-2.5 ${
                layout.mode === 'centered'
                  ? 'grid-cols-1 max-w-[260px] mx-auto'
                  : layout.mode === 'sidebar-left'
                  ? 'grid-cols-[0.36fr_1fr]'
                  : 'grid-cols-[1fr_0.36fr]'
              }`}
            >
              {/* Main column preview */}
              <div className={`space-y-1.5 ${layout.mode === 'sidebar-left' ? 'order-2' : 'order-1'}`}>
                {visibleMainBlocks.map((b) => {
                  const isWorkspace = b.id === 'workspace';
                  const isAd = b.id === 'ad_top' || b.id === 'ad_bottom';
                  const isHeader = b.id === 'header';
                  return (
                    <div
                      key={b.id}
                      className={`rounded-md border px-2 text-[10px] font-medium flex items-center justify-between ${
                        isWorkspace
                          ? `py-4 border-blue-400 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 ${
                              layout.surfaceStyle === 'elevated' ? 'shadow-sm' : ''
                            }`
                          : isAd
                          ? 'py-1 border-amber-300/70 bg-amber-50/60 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300'
                          : isHeader
                          ? `${layout.headerStyle === 'compact' ? 'py-1.5' : 'py-2.5'} border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[#111827] dark:text-white`
                          : 'py-1.5 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300'
                      }`}
                    >
                      <span className="truncate">{TOOL_MAIN_BLOCK_META[b.id].label}</span>
                      {isAd && <span className="text-[9px] opacity-75">Ad</span>}
                    </div>
                  );
                })}
              </div>

              {/* Sidebar preview */}
              {layout.mode !== 'centered' && (
                <div className={`space-y-1.5 ${layout.mode === 'sidebar-left' ? 'order-1' : 'order-2'}`}>
                  {visibleSidebarBlocks.map((b) => (
                    <div
                      key={b.id}
                      className={`rounded-md border px-2 text-[10px] font-medium ${
                        b.id === 'sidebar_ad'
                          ? 'py-3 border-amber-300/70 bg-amber-50/60 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300'
                          : 'py-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300'
                      }`}
                    >
                      <span className="block truncate">{TOOL_SIDEBAR_BLOCK_META[b.id].label}</span>
                    </div>
                  ))}
                  {visibleSidebarBlocks.length === 0 && (
                    <div className="rounded-md border border-dashed border-slate-300 dark:border-slate-800 py-4 text-center text-[10px] text-[#94A3B8]">
                      Empty rail
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
