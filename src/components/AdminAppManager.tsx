import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { MoreAppItem, MoreAppsConfig } from '../types';

interface AdminAppManagerProps {
  draft: MoreAppsConfig;
  setDraft: (next: MoreAppsConfig) => void;
  saving: boolean;
  onSave: () => Promise<void>;
}

function isSafeHref(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafeIconUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  if (/^data:image\/svg\+xml(;utf8|,|;base64,)/i.test(trimmed)) {
    return !/<script|foreignObject|javascript:|on[a-z]+\s*=/i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function fileToResizedIconDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a PNG, JPG, WebP, or SVG image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.clearRect(0, 0, size, size);
        const scale = Math.min(size / (img.width || size), size / (img.height || size));
        const drawW = (img.width || size) * scale;
        const drawH = (img.height || size) * scale;
        const dx = (size - drawW) / 2;
        const dy = (size - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

function normalizePositions(list: MoreAppItem[]): MoreAppItem[] {
  return [...list]
    .sort((a, b) => a.position - b.position)
    .map((item, idx) => ({ ...item, position: idx + 1 }));
}

export function AdminAppManager({ draft, setDraft, saving, onSave }: AdminAppManagerProps) {
  const [newName, setNewName] = useState('');
  const [newIconUrl, setNewIconUrl] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newPosition, setNewPosition] = useState<number>(draft.items.length + 1);
  const [formError, setFormError] = useState('');

  const sortedItems = [...draft.items].sort((a, b) => a.position - b.position);

  const handleUploadNewIcon = async (file: File | undefined) => {
    if (!file) return;
    setFormError('');
    try {
      const dataUrl = await fileToResizedIconDataUrl(file);
      setNewIconUrl(dataUrl);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Icon upload failed.');
    }
  };

  const handleUploadItemIcon = async (id: string, file: File | undefined) => {
    if (!file) return;
    setFormError('');
    try {
      const dataUrl = await fileToResizedIconDataUrl(file);
      setDraft({
        ...draft,
        items: draft.items.map((item) => (item.id === id ? { ...item, iconUrl: dataUrl } : item)),
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Icon upload failed.');
    }
  };

  const handleAddApp = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const name = newName.trim();
    const iconUrl = newIconUrl.trim();
    const linkUrl = newLinkUrl.trim();

    if (!name) {
      setFormError('Enter an app name.');
      return;
    }
    if (!isSafeIconUrl(iconUrl)) {
      setFormError('Provide a valid icon URL (https://, http://, /...) or upload an image file.');
      return;
    }
    if (!isSafeHref(linkUrl)) {
      setFormError('Enter a valid app link starting with https://, http://, or /.');
      return;
    }

    const desiredPos = Math.max(1, Math.round(Number(newPosition) || draft.items.length + 1));
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28) || 'app';
    const nextItem: MoreAppItem = {
      id: `app-${slug}-${Date.now().toString(36)}`,
      name,
      iconUrl,
      linkUrl,
      position: desiredPos,
      enabled: true,
    };

    const inserted = sortedItems.map((item) =>
      item.position >= desiredPos ? { ...item, position: item.position + 1 } : item
    );
    inserted.push(nextItem);

    setDraft({
      ...draft,
      items: normalizePositions(inserted),
    });
    setNewName('');
    setNewIconUrl('');
    setNewLinkUrl('');
    setNewPosition(inserted.length + 1);
  };

  const updateItem = (id: string, patch: Partial<MoreAppItem>) => {
    setDraft({
      ...draft,
      items: draft.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sortedItems.length) return;
    const reordered = [...sortedItems];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    setDraft({
      ...draft,
      items: reordered.map((item, i) => ({ ...item, position: i + 1 })),
    });
  };

  const removeItem = (id: string) => {
    setDraft({
      ...draft,
      items: normalizePositions(draft.items.filter((item) => item.id !== id)),
    });
  };

  const activePreviewItems = sortedItems.filter(
    (item) => item.enabled && isSafeIconUrl(item.iconUrl) && isSafeHref(item.linkUrl)
  );

  return (
    <div className="space-y-6">
      {/* Header & Section Settings */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-[var(--brand-accent,#2563EB)]" />
              App Manager — Our More Apps &amp; Tools
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Manage the auto-scrolling app icon showcase displayed directly after &ldquo;More Useful Tools&rdquo; on the homepage. Configure each app&rsquo;s icon, link, visibility, and display position.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" /> Save App Manager
          </button>
        </div>

        <div className="flex flex-wrap gap-6 text-sm pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
              className="accent-blue-600"
            />
            Show &ldquo;Our More Apps &amp; Tools&rdquo; section on homepage
          </label>
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={draft.showNames !== false}
              onChange={(e) => setDraft({ ...draft, showNames: e.target.checked })}
              className="accent-blue-600"
            />
            Show app titles below icons
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <label className="block">
            <span className="block font-medium mb-1">Section Title</span>
            <input
              type="text"
              maxLength={80}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </label>
          <label className="block sm:col-span-1">
            <span className="block font-medium mb-1">Auto-Scroll Interval (5–10 sec)</span>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={5}
                max={10}
                step={1}
                value={Math.max(5, Math.min(10, draft.autoScrollSeconds || 6))}
                onChange={(e) => setDraft({ ...draft, autoScrollSeconds: Number(e.target.value) })}
                className="flex-1 accent-blue-600"
              />
              <span className="w-14 text-center rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 py-1 font-mono text-xs font-semibold">
                {Math.max(5, Math.min(10, draft.autoScrollSeconds || 6))}s
              </span>
            </div>
          </label>
          <label className="block sm:col-span-3">
            <span className="block font-medium mb-1">Section Subtitle</span>
            <input
              type="text"
              maxLength={200}
              value={draft.subtitle}
              onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </label>
        </div>

        {/* Live Strip Preview */}
        <div className="pt-2">
          <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400 mb-2">
            Live Strip Preview ({activePreviewItems.length} active apps)
          </p>
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 overflow-x-auto">
            {activePreviewItems.length === 0 ? (
              <p className="text-xs text-[#64748B] text-center py-4">No active apps yet. Add an app below to display it here.</p>
            ) : (
              <div className="flex items-start justify-start sm:justify-center gap-5">
                {activePreviewItems.map((item) => (
                  <div key={item.id} className="shrink-0 w-18 flex flex-col items-center text-center">
                    <div className="h-14 w-14 rounded-2xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-xs flex items-center justify-center">
                      <img src={item.iconUrl} alt={item.name} className="h-full w-full rounded-xl object-contain" />
                    </div>
                    {draft.showNames !== false && (
                      <span className="mt-1.5 text-[11px] font-medium text-[#334155] dark:text-slate-300 truncate max-w-full">
                        {item.name}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add App Form */}
      <form
        onSubmit={handleAddApp}
        className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-[var(--brand-accent,#2563EB)]" />
          Add New App / Tool Tile
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-sm items-end">
          <label className="md:col-span-3 block">
            <span className="block font-medium mb-1">App Name</span>
            <input
              type="text"
              maxLength={60}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Thard Studio"
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </label>

          <div className="md:col-span-4">
            <span className="block font-medium mb-1">App Icon (URL or Upload)</span>
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 shrink-0 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 flex items-center justify-center overflow-hidden">
                {isSafeIconUrl(newIconUrl) ? (
                  <img src={newIconUrl.trim()} alt="Preview" className="h-full w-full object-contain" />
                ) : (
                  <ImageIcon className="w-4 h-4 text-[#94A3B8]" />
                )}
              </div>
              <input
                type="text"
                value={newIconUrl}
                onChange={(e) => setNewIconUrl(e.target.value)}
                placeholder="https://... or upload icon"
                className="flex-1 min-w-0 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
              <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-2.5 text-xs font-medium hover:bg-[#F8FAFC] dark:hover:bg-slate-800">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadNewIcon(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <label className="md:col-span-3 block">
            <span className="block font-medium mb-1">App Link</span>
            <input
              type="text"
              maxLength={400}
              value={newLinkUrl}
              onChange={(e) => setNewLinkUrl(e.target.value)}
              placeholder="https://... or /pdf-tools"
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </label>

          <label className="md:col-span-1 block">
            <span className="block font-medium mb-1">Position</span>
            <input
              type="number"
              min={1}
              max={999}
              value={newPosition}
              onChange={(e) => setNewPosition(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono"
            />
          </label>

          <div className="md:col-span-1">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#111827] dark:bg-white text-white dark:text-[#111827] px-3 py-2 text-xs font-semibold hover:opacity-90"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        {formError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>}
      </form>

      {/* Apps Table / Position Manager */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white">
              Apps &amp; Display Order ({sortedItems.length})
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Edit icon URLs, links, or adjust Position numbers / arrows, then click Save App Manager.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" /> Save App Manager
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] dark:bg-slate-800 text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5">Position</th>
                <th className="px-4 py-2.5">Icon</th>
                <th className="px-4 py-2.5">App Name</th>
                <th className="px-4 py-2.5">App Icon Source</th>
                <th className="px-4 py-2.5">App Link</th>
                <th className="px-4 py-2.5 text-center">Visible</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {sortedItems.map((item, idx) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={item.position}
                        onChange={(e) =>
                          updateItem(item.id, { position: Math.max(1, Number(e.target.value) || 1) })
                        }
                        className="w-14 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono text-xs"
                        aria-label={`Position for ${item.name}`}
                      />
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                        aria-label={`Move ${item.name} up`}
                        className="rounded border border-[#E2E8F0] dark:border-slate-700 p-1 text-[#64748B] hover:text-[#111827] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sortedItems.length - 1}
                        onClick={() => moveItem(idx, 1)}
                        aria-label={`Move ${item.name} down`}
                        className="rounded border border-[#E2E8F0] dark:border-slate-700 p-1 text-[#64748B] hover:text-[#111827] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-10 w-10 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-1 flex items-center justify-center shadow-2xs">
                      {isSafeIconUrl(item.iconUrl) ? (
                        <img src={item.iconUrl} alt={item.name} className="h-full w-full rounded-lg object-contain" />
                      ) : (
                        <ImageIcon className="w-4 h-4 text-[#94A3B8]" />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      maxLength={60}
                      value={item.name}
                      onChange={(e) => updateItem(item.id, { name: e.target.value })}
                      className="w-36 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={item.iconUrl}
                        onChange={(e) => updateItem(item.id, { iconUrl: e.target.value })}
                        className="w-44 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono text-[11px]"
                      />
                      <label
                        title="Upload replacement icon"
                        className="inline-flex cursor-pointer items-center justify-center rounded border border-[#E2E8F0] dark:border-slate-700 p-1.5 text-[#475569] hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          onChange={(e) => {
                            void handleUploadItemIcon(item.id, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={400}
                        value={item.linkUrl}
                        onChange={(e) => updateItem(item.id, { linkUrl: e.target.value })}
                        className="w-48 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono text-[11px]"
                      />
                      {isSafeHref(item.linkUrl) && (
                        <a
                          href={item.linkUrl.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#64748B] hover:text-blue-600"
                          title="Open link"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={(e) => updateItem(item.id, { enabled: e.target.checked })}
                      className="accent-blue-600"
                      aria-label={`Show ${item.name}`}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="rounded p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {sortedItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#64748B]">
                    No apps configured. Add an app above to display in the showcase.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
