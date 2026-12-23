import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { MoreAppItem, MoreAppsConfig } from '../types';

interface AdminAppManagerProps {
  draft: MoreAppsConfig;
  setDraft: (next: MoreAppsConfig) => void;
  saving: boolean;
  onSaveConfig: (nextConfig: MoreAppsConfig) => Promise<void>;
}

function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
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

function isPlayStoreUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname.toLowerCase() === 'play.google.com' && parsed.pathname.startsWith('/store/apps');
  } catch {
    return false;
  }
}

function PlayStoreMiniBadge() {
  return (
    <span
      title="Google Play App"
      className="inline-flex items-center gap-1 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
    >
      <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 shrink-0" aria-hidden="true">
        <path fill="#00D2FF" d="M3.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l.1.1 9.3-9.3v-.2L3.7 2.2l-.1.1z" />
        <path fill="#00F076" d="m16.1 15.6-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1 .6 1 1.6 0 2.1l-3.7 2.1-.1 0z" />
        <path fill="#FF3A44" d="M16.2 15.5 13 12.3 3.6 21.7c.4.4 1 .4 1.7 0l10.9-6.2z" />
        <path fill="#FFD800" d="M16.2 8.5 5.3 2.3c-.7-.4-1.3-.4-1.7 0L13 11.7l3.2-3.2z" />
      </svg>
      Play Store
    </span>
  );
}

const ALLOWED_UPLOAD_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function fileToResizedIconDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      reject(new Error('Please upload a PNG, JPG, or WebP image file.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image file must be under 5 MB.'));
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
        const size = Math.min(512, Math.max(img.width || 512, img.height || 512));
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
        const pngData = canvas.toDataURL('image/png');
        if (pngData.length <= 280_000) {
          resolve(pngData);
          return;
        }
        const webpData = canvas.toDataURL('image/webp', 0.92);
        resolve(webpData.length <= 320_000 ? webpData : canvas.toDataURL('image/webp', 0.8));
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

export function AdminAppManager({ draft, setDraft, saving, onSaveConfig }: AdminAppManagerProps) {
  const [newName, setNewName] = useState('');
  const [newIconUrl, setNewIconUrl] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newPosition, setNewPosition] = useState<number>(draft.items.length + 1);
  const [newActive, setNewActive] = useState(true);
  const [formError, setFormError] = useState('');

  const [editingItem, setEditingItem] = useState<MoreAppItem | null>(null);
  const [editError, setEditError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<MoreAppItem | null>(null);

  const sortedItems = [...draft.items].sort((a, b) => a.position - b.position);
  const activePreviewItems = sortedItems.filter(
    (item) => item.enabled && isSafeIconUrl(item.iconUrl) && isSafeHttpUrl(item.linkUrl)
  );

  const persistNext = async (nextConfig: MoreAppsConfig) => {
    setDraft(nextConfig);
    await onSaveConfig(nextConfig);
  };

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

  const handleUploadEditIcon = async (file: File | undefined) => {
    if (!file || !editingItem) return;
    setEditError('');
    try {
      const dataUrl = await fileToResizedIconDataUrl(file);
      setEditingItem({ ...editingItem, iconUrl: dataUrl });
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Icon upload failed.');
    }
  };

  const handleAddApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const name = newName.trim();
    const iconUrl = newIconUrl.trim();
    const linkUrl = newLinkUrl.trim();

    if (!name) {
      setFormError('App name is required.');
      return;
    }
    if (!isSafeIconUrl(iconUrl)) {
      setFormError('App icon is required: upload PNG/JPG/WebP or paste a valid http/https image URL.');
      return;
    }
    if (!isSafeHttpUrl(linkUrl)) {
      setFormError('App link is required and must be a valid http:// or https:// URL.');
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
      enabled: newActive,
    };

    const inserted = sortedItems.map((item) =>
      item.position >= desiredPos ? { ...item, position: item.position + 1 } : item
    );
    inserted.push(nextItem);

    const nextConfig: MoreAppsConfig = {
      ...draft,
      items: normalizePositions(inserted),
    };

    await persistNext(nextConfig);
    setNewName('');
    setNewIconUrl('');
    setNewLinkUrl('');
    setNewPosition(inserted.length + 1);
    setNewActive(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setEditError('');

    const name = editingItem.name.trim();
    const iconUrl = editingItem.iconUrl.trim();
    const linkUrl = editingItem.linkUrl.trim();

    if (!name) {
      setEditError('App name is required.');
      return;
    }
    if (!isSafeIconUrl(iconUrl)) {
      setEditError('App icon is required: upload PNG/JPG/WebP or paste a valid http/https image URL.');
      return;
    }
    if (!isSafeHttpUrl(linkUrl)) {
      setEditError('App link must be a valid http:// or https:// URL.');
      return;
    }

    const desiredPos = Math.max(1, Math.round(Number(editingItem.position) || 1));
    const others = sortedItems.filter((item) => item.id !== editingItem.id);
    const updatedList: MoreAppItem[] = [];
    let inserted = false;

    others.forEach((item, idx) => {
      if (!inserted && idx + 1 >= desiredPos) {
        updatedList.push({ ...editingItem, name, iconUrl, linkUrl, position: desiredPos });
        inserted = true;
      }
      updatedList.push(item);
    });
    if (!inserted) {
      updatedList.push({ ...editingItem, name, iconUrl, linkUrl, position: updatedList.length + 1 });
    }

    const nextConfig: MoreAppsConfig = {
      ...draft,
      items: updatedList.map((item, idx) => ({ ...item, position: idx + 1 })),
    };

    await persistNext(nextConfig);
    setEditingItem(null);
  };

  const handleToggleActive = async (id: string) => {
    const nextConfig: MoreAppsConfig = {
      ...draft,
      items: draft.items.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)),
    };
    await persistNext(nextConfig);
  };

  const moveItem = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sortedItems.length) return;
    const reordered = [...sortedItems];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const nextConfig: MoreAppsConfig = {
      ...draft,
      items: reordered.map((item, i) => ({ ...item, position: i + 1 })),
    };
    await persistNext(nextConfig);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const nextConfig: MoreAppsConfig = {
      ...draft,
      items: normalizePositions(draft.items.filter((item) => item.id !== deleteTarget.id)),
    };
    setDeleteTarget(null);
    await persistNext(nextConfig);
  };

  return (
    <div className="space-y-6">
      {/* Header & Section Settings */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-[var(--brand-accent,#2563EB)]" />
              More Apps
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Manage the &ldquo;Our More Apps &amp; Tools&rdquo; showcase shown after More Useful Tools. Add, edit, reorder, hide, or delete apps stored in the database.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSaveConfig(draft)}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" /> Save Section Settings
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
          <label className="block sm:col-span-2">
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

        {/* Live Dark Navy Preview */}
        <div className="pt-2">
          <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400 mb-2">
            Live Showcase Preview ({activePreviewItems.length} active apps)
          </p>
          <div className="rounded-2xl border border-[#1E293B] bg-[#0B1120] p-4 overflow-x-auto">
            {activePreviewItems.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                No active apps configured — the section will be hidden on the homepage.
              </p>
            ) : (
              <div className="flex items-start justify-start sm:justify-center gap-4">
                {activePreviewItems.map((item) => (
                  <div key={item.id} className="shrink-0 w-[86px] flex flex-col items-center text-center">
                    <div className="relative h-14 w-14 rounded-2xl border border-slate-700/75 bg-[#131C2E] p-2 flex items-center justify-center">
                      <div className="h-full w-full rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden">
                        <img src={item.iconUrl} alt={item.name} className="h-full w-full rounded-lg object-contain" />
                      </div>
                      {isPlayStoreUrl(item.linkUrl) && (
                        <span
                          title="Google Play App"
                          className="absolute -bottom-1 -right-1 inline-flex h-4 w-4 items-center justify-center rounded-full border border-slate-700 bg-[#0F172A]"
                        >
                          <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" aria-hidden="true">
                            <path fill="#00D2FF" d="M3.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l.1.1 9.3-9.3v-.2L3.7 2.2l-.1.1z" />
                            <path fill="#00F076" d="m16.1 15.6-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1 .6 1 1.6 0 2.1l-3.7 2.1-.1 0z" />
                            <path fill="#FF3A44" d="M16.2 15.5 13 12.3 3.6 21.7c.4.4 1 .4 1.7 0l10.9-6.2z" />
                            <path fill="#FFD800" d="M16.2 8.5 5.3 2.3c-.7-.4-1.3-.4-1.7 0L13 11.7l3.2-3.2z" />
                          </svg>
                        </span>
                      )}
                    </div>
                    <span className="mt-1.5 w-full truncate text-xs font-medium text-slate-200">
                      {item.name}
                    </span>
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-[var(--brand-accent,#2563EB)]" />
            Add New App
          </h3>
          <span className="text-[11px] text-[#64748B] dark:text-slate-400">
            Supports Google Play app links &amp; web tools · Square 512×512 PNG/JPG/WebP icon recommended
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-sm items-end">
          <label className="md:col-span-3 block">
            <span className="block font-medium mb-1">
              App Name <span className="text-rose-500">*</span>
            </span>
            <input
              type="text"
              required
              maxLength={60}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Thard Studio"
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </label>

          <div className="md:col-span-4">
            <span className="block font-medium mb-1">
              App Icon (PNG/JPG/WebP or URL) <span className="text-rose-500">*</span>
            </span>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 shrink-0 rounded-xl border border-slate-700 bg-[#131C2E] p-1.5 flex items-center justify-center">
                <div className="h-full w-full rounded-lg bg-white flex items-center justify-center overflow-hidden">
                  {isSafeIconUrl(newIconUrl) ? (
                    <img src={newIconUrl.trim()} alt="Icon preview" className="h-full w-full object-contain" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-[#94A3B8]" />
                  )}
                </div>
              </div>
              <input
                type="text"
                value={newIconUrl}
                onChange={(e) => setNewIconUrl(e.target.value)}
                placeholder="https://... or upload image"
                className="flex-1 min-w-0 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
              <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 text-xs font-medium hover:bg-[#F8FAFC] dark:hover:bg-slate-800">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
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
            <span className="block font-medium mb-1">
              App Link (Play Store or HTTPS) <span className="text-rose-500">*</span>
            </span>
            <input
              type="url"
              required
              maxLength={400}
              value={newLinkUrl}
              onChange={(e) => setNewLinkUrl(e.target.value)}
              placeholder="https://play.google.com/store/apps/details?id=com.example.app"
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
          </label>

          <label className="md:col-span-1 block">
            <span className="block font-medium mb-1">Order</span>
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
              disabled={saving}
              className="w-full h-10 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#111827] dark:bg-white text-white dark:text-[#111827] px-3 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#475569] dark:text-slate-300">
            <input
              type="checkbox"
              checked={newActive}
              onChange={(e) => setNewActive(e.target.checked)}
              className="accent-blue-600"
            />
            Active (visible on homepage immediately)
          </label>
          {formError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>}
        </div>
      </form>

      {/* Apps List / Management Table */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white">
              Saved Apps ({sortedItems.length})
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Reorder, toggle active/hidden status, edit details, or delete apps. All updates save directly to the database.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] dark:bg-slate-800 text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5">Order</th>
                <th className="px-4 py-2.5">Icon</th>
                <th className="px-4 py-2.5">App Name</th>
                <th className="px-4 py-2.5">App Link</th>
                <th className="px-4 py-2.5 text-center">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {sortedItems.map((item, idx) => (
                <tr key={item.id} className={!item.enabled ? 'opacity-65 bg-slate-50/60 dark:bg-slate-900/40' : ''}>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 font-mono text-xs font-semibold">
                        {item.position}
                      </span>
                      <button
                        type="button"
                        disabled={saving || idx === 0}
                        onClick={() => void moveItem(idx, -1)}
                        aria-label={`Move ${item.name} up`}
                        className="rounded border border-[#E2E8F0] dark:border-slate-700 p-1.5 text-[#64748B] hover:text-[#111827] dark:hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={saving || idx === sortedItems.length - 1}
                        onClick={() => void moveItem(idx, 1)}
                        aria-label={`Move ${item.name} down`}
                        className="rounded border border-[#E2E8F0] dark:border-slate-700 p-1.5 text-[#64748B] hover:text-[#111827] dark:hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-11 w-11 rounded-xl border border-slate-700 bg-[#131C2E] p-1.5 flex items-center justify-center">
                      <div className="h-full w-full rounded-lg bg-white p-1 flex items-center justify-center overflow-hidden">
                        {isSafeIconUrl(item.iconUrl) ? (
                          <img src={item.iconUrl} alt={item.name} className="h-full w-full rounded object-contain" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-[#94A3B8]" />
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#111827] dark:text-white">
                    <div className="flex items-center gap-2">
                      <span>{item.name}</span>
                      {isPlayStoreUrl(item.linkUrl) && <PlayStoreMiniBadge />}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 max-w-xs">
                      <span className="truncate font-mono text-[11px] text-[#475569] dark:text-slate-300">
                        {item.linkUrl}
                      </span>
                      {isSafeHttpUrl(item.linkUrl) && (
                        <a
                          href={item.linkUrl.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 text-[#64748B] hover:text-blue-600"
                          title="Open app link in new tab"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleToggleActive(item.id)}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        item.enabled
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {item.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      {item.enabled ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        setEditError('');
                        setEditingItem({ ...item });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                    >
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-200 dark:border-rose-900/60 px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
              {sortedItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                    No apps saved yet. Add an app above to display the showcase on the homepage.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit App Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Edit app"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4 text-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white">
                Edit App
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="Close edit modal"
                className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block">
              <span className="block font-medium mb-1">
                App Name <span className="text-rose-500">*</span>
              </span>
              <input
                type="text"
                required
                maxLength={60}
                value={editingItem.name}
                onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
              />
            </label>

            <div>
              <span className="block font-medium mb-1">
                App Icon (PNG/JPG/WebP or URL) <span className="text-rose-500">*</span>
              </span>
              <div className="flex items-center gap-2.5">
                <div className="h-12 w-12 shrink-0 rounded-xl border border-slate-700 bg-[#131C2E] p-1.5 flex items-center justify-center">
                  <div className="h-full w-full rounded-lg bg-white p-1 flex items-center justify-center overflow-hidden">
                    {isSafeIconUrl(editingItem.iconUrl) ? (
                      <img src={editingItem.iconUrl} alt={editingItem.name} className="h-full w-full object-contain" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-[#94A3B8]" />
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={editingItem.iconUrl}
                  onChange={(e) => setEditingItem({ ...editingItem, iconUrl: e.target.value })}
                  className="flex-1 min-w-0 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs"
                />
                <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 text-xs font-medium hover:bg-[#F8FAFC] dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      void handleUploadEditIcon(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            <label className="block">
              <span className="block font-medium mb-1">
                App Link (http/https) <span className="text-rose-500">*</span>
              </span>
              <input
                type="url"
                required
                maxLength={400}
                value={editingItem.linkUrl}
                onChange={(e) => setEditingItem({ ...editingItem, linkUrl: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs"
              />
            </label>

            <div className="grid grid-cols-2 gap-4 items-center">
              <label className="block">
                <span className="block font-medium mb-1">Display Order</span>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={editingItem.position}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, position: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono"
                />
              </label>

              <label className="inline-flex items-center gap-2 font-medium pt-5">
                <input
                  type="checkbox"
                  checked={editingItem.enabled}
                  onChange={(e) => setEditingItem({ ...editingItem, enabled: e.target.checked })}
                  className="accent-blue-600"
                />
                Active (visible on site)
              </label>
            </div>

            {editError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{editError}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-2 text-xs font-semibold text-[#475569] dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" /> Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete app"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4">
            <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white">
              Delete &ldquo;{deleteTarget.name}&rdquo;?
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
              This will permanently remove this app from the database and the homepage showcase.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-2 text-xs font-semibold text-[#475569] dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void confirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete App
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
