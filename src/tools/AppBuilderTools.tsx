import { useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FolderOpen,
  Loader2,
  Package,
  Search,
  Smartphone,
  UploadCloud,
} from 'lucide-react';
import { downloadBlob, formatBytes } from '../utils/format';

export const APP_BUILDER_TOOL_IDS = new Set([
  'apk-bundle-debugger',
  'html-to-app-generator',
  'framework-to-app-generator',
  'pwa-manifest-builder',
]);

function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!value}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function safeSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'my-app'
  );
}

function safePackageId(input: string): string {
  const parts = input
    .toLowerCase()
    .split('.')
    .map((p) => p.replace(/[^a-z0-9_]/g, ''))
    .filter(Boolean);
  if (parts.length < 2) return 'com.example.app';
  return parts.map((p) => (/^[0-9]/.test(p) ? `a${p}` : p)).join('.');
}

function safeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeJsString(str: string): string {
  return JSON.stringify(str);
}

function safeKotlinString(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$');
}

/* ──────────────── 1. APK / AAB Bundle Inspector & Debugger ──────────────── */

interface BundleEntryInfo {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  category: string;
}

interface ApkReport {
  fileName: string;
  fileSize: number;
  bundleType: 'APK' | 'AAB' | 'ZIP Archive';
  totalEntries: number;
  truncated: boolean;
  totalUncompressed: number;
  dexCount: number;
  abis: string[];
  frameworks: string[];
  signatures: string[];
  modules: string[];
  permissions: string[];
  hasManifest: boolean;
  hasResourcesArsc: boolean;
  hasResourcesPb: boolean;
  categoryTotals: Array<{ category: string; bytes: number; count: number }>;
  largestEntries: BundleEntryInfo[];
  allEntries: BundleEntryInfo[];
  warnings: string[];
}

function categorizeEntry(name: string): string {
  if (name.endsWith('.dex')) return 'DEX Code';
  if (name.startsWith('lib/') || name.includes('/lib/')) return 'Native Libraries';
  if (name.startsWith('res/') || name.includes('/res/')) return 'Resources';
  if (name.startsWith('assets/') || name.includes('/assets/')) return 'Assets';
  if (name.startsWith('META-INF/')) return 'Signatures / META-INF';
  if (name.endsWith('.arsc') || name.endsWith('.pb')) return 'Compiled Resources';
  if (name.endsWith('AndroidManifest.xml')) return 'Manifest';
  if (name.startsWith('kotlin/')) return 'Kotlin Metadata';
  return 'Other';
}

function extractReadableStrings(bytes: Uint8Array): string[] {
  const found = new Set<string>();
  // ASCII scan
  let cur = '';
  for (let i = 0; i < bytes.length; i++) {
    const ch = bytes[i];
    if (ch >= 32 && ch <= 126) {
      cur += String.fromCharCode(ch);
    } else {
      if (cur.length >= 6 && cur.length <= 160) found.add(cur);
      cur = '';
    }
  }
  if (cur.length >= 6 && cur.length <= 160) found.add(cur);
  // UTF-16LE scan (common inside Android binary XML string pool)
  let u = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const lo = bytes[i];
    const hi = bytes[i + 1];
    if (hi === 0 && lo >= 32 && lo <= 126) {
      u += String.fromCharCode(lo);
    } else {
      if (u.length >= 6 && u.length <= 160) found.add(u);
      u = '';
    }
  }
  if (u.length >= 6 && u.length <= 160) found.add(u);
  return Array.from(found);
}

const MAX_INSPECT_ENTRIES = 12_000;
const MAX_MANIFEST_BYTES = 1_500_000;

async function analyzeBundleFile(file: File): Promise<ApkReport> {
  const zip = await JSZip.loadAsync(file);
  const rawNames = Object.keys(zip.files);
  const truncated = rawNames.length > MAX_INSPECT_ENTRIES;
  const inspectedNames = rawNames.slice(0, MAX_INSPECT_ENTRIES);

  const allEntries: BundleEntryInfo[] = [];
  const catMap = new Map<string, { bytes: number; count: number }>();
  const abiSet = new Set<string>();
  const sigList: string[] = [];
  const moduleSet = new Set<string>();
  const frameworkSet = new Set<string>();

  let dexCount = 0;
  let totalUncompressed = 0;
  let hasManifest = false;
  let hasResourcesArsc = false;
  let hasResourcesPb = false;
  let manifestEntryName = '';

  for (const name of inspectedNames) {
    const entry = zip.files[name];
    if (entry.dir) continue;
    const internal = entry as unknown as { _data?: { compressedSize?: number; uncompressedSize?: number } };
    const compressedSize = Number(internal._data?.compressedSize || 0);
    const uncompressedSize = Number(internal._data?.uncompressedSize || 0);
    totalUncompressed += uncompressedSize;

    const category = categorizeEntry(name);
    allEntries.push({ name, compressedSize, uncompressedSize, category });

    const prevCat = catMap.get(category) || { bytes: 0, count: 0 };
    catMap.set(category, { bytes: prevCat.bytes + uncompressedSize, count: prevCat.count + 1 });

    if (name === 'AndroidManifest.xml' || name.endsWith('/manifest/AndroidManifest.xml')) {
      hasManifest = true;
      if (!manifestEntryName || name === 'AndroidManifest.xml') manifestEntryName = name;
    }
    if (name === 'resources.arsc') hasResourcesArsc = true;
    if (name.endsWith('resources.pb')) hasResourcesPb = true;
    if (/classes\d*\.dex$/i.test(name)) dexCount += 1;

    const abiMatch = name.match(/(?:^|\/)lib\/(arm64-v8a|armeabi-v7a|x86_64|x86|armeabi|mips|mips64)\//i);
    if (abiMatch) abiSet.add(abiMatch[1]);

    if (name.startsWith('META-INF/') && /\.(RSA|DSA|EC|SF|MF)$/i.test(name)) {
      sigList.push(name.replace('META-INF/', ''));
    }

    const modMatch = name.match(/^([^/]+)\/manifest\/AndroidManifest\.xml$/);
    if (modMatch) moduleSet.add(modMatch[1]);

    // Framework signatures
    const lower = name.toLowerCase();
    if (lower.includes('libflutter.so')) frameworkSet.add('Flutter');
    if (lower.includes('libhermes.so') || lower.includes('index.android.bundle')) frameworkSet.add('React Native');
    if (lower.includes('capacitor.config') || lower.includes('assets/public/')) frameworkSet.add('Capacitor');
    if (lower.includes('cordova.js') || lower.includes('assets/www/')) frameworkSet.add('Cordova / PhoneGap');
    if (lower.includes('libunity.so')) frameworkSet.add('Unity');
    if (lower.includes('libgodot_android.so')) frameworkSet.add('Godot');
    if (lower.includes('libmonodroid.so') || lower.includes('libmonosgen')) frameworkSet.add('Xamarin / .NET MAUI');
  }

  let bundleType: ApkReport['bundleType'] = 'ZIP Archive';
  if (file.name.toLowerCase().endsWith('.aab') || rawNames.includes('BundleConfig.pb') || moduleSet.size > 0) {
    bundleType = 'AAB';
  } else if (file.name.toLowerCase().endsWith('.apk') || (hasManifest && dexCount > 0)) {
    bundleType = 'APK';
  }

  // Extract permission string hints from manifest (capped to avoid large memory use)
  const permissions: string[] = [];
  if (manifestEntryName) {
    const manifestObj = zip.files[manifestEntryName];
    const mInternal = manifestObj as unknown as { _data?: { uncompressedSize?: number } };
    if ((mInternal._data?.uncompressedSize || 0) <= MAX_MANIFEST_BYTES) {
      try {
        const bytes = await manifestObj.async('uint8array');
        const strs = extractReadableStrings(bytes);
        const permSet = new Set<string>();
        for (const s of strs) {
          if (/^android\.permission\.[A-Z0-9_]+$/.test(s)) {
            permSet.add(s);
          }
        }
        permissions.push(...Array.from(permSet).sort());
      } catch {
        // leave empty if binary extraction fails
      }
    }
  }

  const warnings: string[] = [];
  if (bundleType === 'APK' && sigList.length === 0) {
    warnings.push('No v1 META-INF signature files detected (APK may be unsigned or use v2/v3 APK Signature Scheme only).');
  }
  if (abiSet.size > 0 && !abiSet.has('arm64-v8a')) {
    warnings.push('Missing 64-bit arm64-v8a native library — required for Google Play submissions.');
  }
  if (dexCount > 1) {
    warnings.push(`Multidex detected (${dexCount} DEX files). Ensure minSdkVersion or multidex support is configured.`);
  }
  if (file.size > 150 * 1024 * 1024 && bundleType === 'APK') {
    warnings.push('APK exceeds 150 MB — consider publishing an Android App Bundle (.aab) instead.');
  }
  if (!hasManifest && bundleType !== 'ZIP Archive') {
    warnings.push('AndroidManifest.xml was not found at the expected path.');
  }
  if (truncated) {
    warnings.push(`Archive contains more than ${MAX_INSPECT_ENTRIES.toLocaleString()} entries; inspection was capped for browser safety.`);
  }

  const categoryTotals = Array.from(catMap.entries())
    .map(([category, val]) => ({ category, bytes: val.bytes, count: val.count }))
    .sort((a, b) => b.bytes - a.bytes);

  const largestEntries = [...allEntries]
    .sort((a, b) => b.uncompressedSize - a.uncompressedSize)
    .slice(0, 25);

  return {
    fileName: file.name,
    fileSize: file.size,
    bundleType,
    totalEntries: allEntries.length,
    truncated,
    totalUncompressed,
    dexCount,
    abis: Array.from(abiSet).sort(),
    frameworks: Array.from(frameworkSet),
    signatures: sigList.sort(),
    modules: Array.from(moduleSet).sort(),
    permissions,
    hasManifest,
    hasResourcesArsc,
    hasResourcesPb,
    categoryTotals,
    largestEntries,
    allEntries,
    warnings,
  };
}

function ApkBundleDebuggerTool() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState<ApkReport | null>(null);
  const [search, setSearch] = useState('');
  const [activeView, setActiveView] = useState<'overview' | 'largest' | 'files'>('overview');

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError('');
    setBusy(true);
    setReport(null);
    try {
      const parsed = await analyzeBundleFile(file);
      setReport(parsed);
      setActiveView('overview');
    } catch (err) {
      setError(
        err instanceof Error
          ? `Could not read bundle: ${err.message}. Make sure this is a valid .apk, .aab, or .zip archive.`
          : 'Failed to inspect archive.'
      );
    } finally {
      setBusy(false);
    }
  };

  const filteredFiles = useMemo(() => {
    if (!report) return [];
    const q = search.trim().toLowerCase();
    return report.allEntries
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
      .slice(0, 250);
  }, [report, search]);

  const exportJson = () => {
    if (!report) return;
    const payload = {
      ...report,
      allEntries: undefined,
      entryCount: report.totalEntries,
    };
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      `${safeSlug(report.fileName)}-debug-report.json`
    );
  };

  return (
    <div className="space-y-5">
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/50 px-6 py-10 text-center cursor-pointer hover:border-[var(--brand-accent,#2563EB)] transition-colors">
        <input
          type="file"
          accept=".apk,.aab,.zip,.xapk"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[var(--brand-accent,#2563EB)]">
          {busy ? <Loader2 className="w-6 h-6 animate-spin" /> : <UploadCloud className="w-6 h-6" />}
        </span>
        <span className="mt-3 text-sm font-semibold text-[#111827] dark:text-white">
          {busy ? 'Inspecting bundle locally...' : 'Drop or choose an .apk, .aab, or .zip bundle'}
        </span>
        <span className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
          Analyzed 100% locally in your browser. Your app binary is never uploaded to any server.
        </span>
      </label>

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {report && (
        <div className="space-y-5">
          {/* Summary header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 shrink-0">
                <Package className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-sm text-[#111827] dark:text-white">{report.fileName}</p>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  {report.bundleType} · {formatBytes(report.fileSize)} archive · {report.totalEntries.toLocaleString()} files
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-700"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON Report
            </button>
          </div>

          {/* KPI row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ['Archive Type', report.bundleType],
              ['Uncompressed Size', formatBytes(report.totalUncompressed)],
              ['DEX Files', String(report.dexCount)],
              ['Detected Stack', report.frameworks.length ? report.frameworks.join(', ') : 'Native / Unknown'],
            ].map(([label, val]) => (
              <div key={label} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-3.5">
                <p className="text-[11px] font-medium text-[#64748B]">{label}</p>
                <p className="mt-1 font-display text-sm font-bold text-[#111827] dark:text-white truncate">{val}</p>
              </div>
            ))}
          </div>

          {/* Warnings */}
          {report.warnings.length > 0 ? (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4" /> Debug Checks ({report.warnings.length})
              </p>
              <ul className="list-disc pl-5 text-xs text-amber-800 dark:text-amber-200 space-y-1">
                {report.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4" /> No basic structural warnings detected in this bundle.
            </div>
          )}

          {/* Sub-view tabs */}
          <div className="flex flex-wrap gap-1 rounded-lg bg-[#F1F5F9] dark:bg-slate-800 p-1 w-fit">
            {[
              ['overview', 'Overview & Permissions'],
              ['largest', 'Top 25 Largest'],
              ['files', 'File Explorer'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id as typeof activeView)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  activeView === id
                    ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeView === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Size Breakdown by Category</h3>
                <div className="space-y-2.5">
                  {report.categoryTotals.map((cat) => {
                    const pct = report.totalUncompressed > 0 ? Math.min(100, (cat.bytes / report.totalUncompressed) * 100) : 0;
                    return (
                      <div key={cat.category} className="space-y-1 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="font-medium">{cat.category} ({cat.count})</span>
                          <span className="font-mono text-[#64748B]">{formatBytes(cat.bytes)} · {pct.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden">
                          <div className="h-full bg-[var(--brand-accent,#2563EB)] rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-xs">
                  <h3 className="font-semibold uppercase tracking-wide text-[#64748B]">ABIs, Modules &amp; Signing</h3>
                  <p><strong>Native ABIs:</strong> {report.abis.length ? report.abis.join(', ') : 'None (pure bytecode / web)'}</p>
                  <p><strong>App Modules:</strong> {report.modules.length ? report.modules.join(', ') : 'Single base / APK'}</p>
                  <p><strong>META-INF Signatures:</strong> {report.signatures.length ? report.signatures.join(', ') : 'None detected'}</p>
                  <p>
                    <strong>Resources:</strong>{' '}
                    {report.hasResourcesArsc ? 'resources.arsc' : report.hasResourcesPb ? 'resources.pb (AAB)' : 'Not found'}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Manifest Permission Hints ({report.permissions.length})
                  </h3>
                  {report.permissions.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No readable android.permission.* strings extracted.</p>
                  ) : (
                    <div className="max-h-40 overflow-y-auto space-y-1 font-mono text-[11px]">
                      {report.permissions.map((perm) => (
                        <div key={perm} className="rounded bg-[#F8FAFC] dark:bg-slate-800 px-2 py-1 truncate">
                          {perm}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeView === 'largest' && (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] dark:bg-slate-800/60 text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Path</th>
                    <th className="px-4 py-2.5 font-semibold">Category</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Uncompressed</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Compressed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800 font-mono">
                  {report.largestEntries.map((item) => (
                    <tr key={item.name}>
                      <td className="px-4 py-2 max-w-[360px] truncate">{item.name}</td>
                      <td className="px-4 py-2 font-sans text-[#64748B]">{item.category}</td>
                      <td className="px-4 py-2 text-right">{formatBytes(item.uncompressedSize)}</td>
                      <td className="px-4 py-2 text-right text-[#64748B]">{formatBytes(item.compressedSize)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeView === 'files' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter files by path or category (e.g. lib/, .dex, assets/)..."
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <div className="max-h-96 overflow-y-auto rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-[#E2E8F0] dark:divide-slate-800 font-mono text-[11px]">
                {filteredFiles.map((f) => (
                  <div key={f.name} className="flex items-center justify-between gap-3 px-3.5 py-2">
                    <span className="truncate">{f.name}</span>
                    <span className="shrink-0 text-[#64748B]">{formatBytes(f.uncompressedSize)}</span>
                  </div>
                ))}
                {filteredFiles.length === 0 && (
                  <p className="p-6 text-center font-sans text-xs text-[#64748B]">No files match that filter.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ──────────────── Shared File Previewer ──────────────── */

function FileTreePreview({ files }: { files: Record<string, string> }) {
  const names = Object.keys(files);
  const [selected, setSelected] = useState(names[0] || '');
  const activeFile = files[selected] !== undefined ? selected : names[0] || '';
  const content = files[activeFile] || '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
      <div className="border-b lg:border-b-0 lg:border-r border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 p-2 space-y-1 max-h-80 lg:max-h-[420px] overflow-y-auto">
        {names.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setSelected(name)}
            className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-mono text-xs transition-colors ${
              activeFile === name
                ? 'bg-blue-50 text-[var(--brand-accent,#2563EB)] dark:bg-blue-950/60 dark:text-blue-300 font-semibold'
                : 'text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{name}</span>
          </button>
        ))}
      </div>
      <div className="lg:col-span-2 flex flex-col min-w-0">
        <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[#E2E8F0] dark:border-slate-800">
          <span className="font-mono text-xs font-semibold truncate">{activeFile}</span>
          <CopyButton value={content} />
        </div>
        <pre className="p-4 text-[11px] font-mono leading-relaxed overflow-auto max-h-[380px] text-[#0F172A] dark:text-slate-200">
          {content}
        </pre>
      </div>
    </div>
  );
}

/* ──────────────── 2. HTML / Web to App Starter Generator ──────────────── */

type HtmlTarget = 'capacitor' | 'webview-android' | 'pwa' | 'electron';

function buildHtmlToAppFiles(cfg: {
  target: HtmlTarget;
  appName: string;
  packageId: string;
  version: string;
  themeColor: string;
  webUrl: string;
  sourceMode: 'url' | 'html';
  htmlCode: string;
}): Record<string, string> {
  const slug = safeSlug(cfg.appName);
  const pkg = safePackageId(cfg.packageId);
  const safeNameXml = safeXml(cfg.appName);
  const safeUrl = /^https?:\/\//i.test(cfg.webUrl.trim()) ? cfg.webUrl.trim() : 'https://example.com';

  const manifestJson = JSON.stringify(
    {
      name: cfg.appName,
      short_name: cfg.appName.slice(0, 12),
      start_url: '/',
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: cfg.themeColor,
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2
  );

  const swJs = `const CACHE_NAME = ${safeJsString(`${slug}-v${cfg.version}`)};
const CORE_ASSETS = ['/', '/index.html', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
`;

  if (cfg.target === 'capacitor') {
    const capConfig = `import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: ${safeJsString(pkg)},
  appName: ${safeJsString(cfg.appName)},
  webDir: 'www',${
    cfg.sourceMode === 'url'
      ? `\n  server: {\n    url: ${safeJsString(safeUrl)},\n    cleartext: false,\n  },`
      : ''
  }
};

export default config;
`;
    return {
      'package.json': JSON.stringify(
        {
          name: slug,
          version: cfg.version,
          private: true,
          scripts: {
            'cap:add:android': 'npx cap add android',
            'cap:sync': 'npx cap sync',
            'cap:open:android': 'npx cap open android',
          },
          dependencies: {
            '@capacitor/core': '^6.0.0',
            '@capacitor/android': '^6.0.0',
          },
          devDependencies: {
            '@capacitor/cli': '^6.0.0',
          },
        },
        null,
        2
      ),
      'capacitor.config.ts': capConfig,
      'www/index.html': cfg.htmlCode,
      'www/manifest.webmanifest': manifestJson,
      'README.md': `# ${cfg.appName} (Capacitor Android/iOS Starter)\n\n## Build APK / AAB locally\n1. Install dependencies: \`npm install\`\n2. Add Android platform: \`npx cap add android\`\n3. Sync web files: \`npx cap sync\`\n4. Open in Android Studio: \`npx cap open android\`\n5. In Android Studio choose **Build → Generate Signed Bundle / APK**.\n`,
    };
  }

  if (cfg.target === 'webview-android') {
    const pkgPath = pkg.replace(/\./g, '/');
    return {
      'app/src/main/AndroidManifest.xml': `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET" />
  <application
    android:allowBackup="true"
    android:label="${safeNameXml}"
    android:supportsRtl="true"
    android:usesCleartextTraffic="false"
    android:theme="@style/Theme.AppCompat.Light.NoActionBar">
    <activity
      android:name=".MainActivity"
      android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
  </application>
</manifest>
`,
      [`app/src/main/java/${pkgPath}/MainActivity.kt`]: `package ${pkg}

import android.annotation.SuppressLint
import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        setContentView(webView)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.webViewClient = WebViewClient()
        webView.loadUrl("${
          cfg.sourceMode === 'url' ? safeKotlinString(safeUrl) : 'file:///android_asset/index.html'
        }")
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
}
`,
      ...(cfg.sourceMode === 'html' ? { 'app/src/main/assets/index.html': cfg.htmlCode } : {}),
      'README.md': `# ${cfg.appName} (Android WebView Kotlin Starter)\n\n1. Create a new Empty Views Activity project in Android Studio with package name \`${pkg}\`.\n2. Copy \`AndroidManifest.xml\`, \`MainActivity.kt\`, and \`assets/index.html\` (if using local HTML) into the project.\n3. Run on a device/emulator or choose **Build → Generate Signed Bundle / APK**.\n`,
    };
  }

  if (cfg.target === 'electron') {
    return {
      'package.json': JSON.stringify(
        {
          name: slug,
          version: cfg.version,
          main: 'main.js',
          scripts: {
            start: 'electron .',
            build: 'electron-builder',
          },
          devDependencies: {
            electron: '^33.0.0',
            'electron-builder': '^25.0.0',
          },
          build: {
            appId: pkg,
            productName: cfg.appName,
          },
        },
        null,
        2
      ),
      'main.js': `const { app, BrowserWindow } = require('electron');
const path = require('node:path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    title: ${safeJsString(cfg.appName)},
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
${
  cfg.sourceMode === 'url'
    ? `  win.loadURL(${safeJsString(safeUrl)});`
    : `  win.loadFile(path.join(__dirname, 'index.html'));`
}
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
`,
      ...(cfg.sourceMode === 'html' ? { 'index.html': cfg.htmlCode } : {}),
      'README.md': `# ${cfg.appName} (Electron Desktop Starter)\n\n1. Run \`npm install\`\n2. Preview desktop app: \`npm start\`\n3. Package installer (.exe / .dmg / .AppImage): \`npm run build\`\n`,
    };
  }

  // PWA
  return {
    'index.html': cfg.htmlCode,
    'manifest.webmanifest': manifestJson,
    'sw.js': swJs,
    'README.md': `# ${cfg.appName} (PWA Starter)\n\n1. Add \`icon-192.png\` and \`icon-512.png\` to the root folder.\n2. Serve over HTTPS (required for Service Workers).\n3. Add \`<link rel="manifest" href="/manifest.webmanifest">\` and register \`/sw.js\`.\n`,
  };
}

function HtmlToAppGeneratorTool() {
  const [target, setTarget] = useState<HtmlTarget>('capacitor');
  const [appName, setAppName] = useState('My Web App');
  const [packageId, setPackageId] = useState('com.example.mywebapp');
  const [version, setVersion] = useState('1.0.0');
  const [themeColor, setThemeColor] = useState('#2563EB');
  const [sourceMode, setSourceMode] = useState<'url' | 'html'>('html');
  const [webUrl, setWebUrl] = useState('https://ilovetools.thardstudio.com');
  const [htmlCode, setHtmlCode] = useState(
    `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>My Web App</title>\n  <link rel="manifest" href="/manifest.webmanifest" />\n</head>\n<body>\n  <h1>Hello from My Web App</h1>\n  <p>Edit this HTML and build your mobile or desktop app.</p>\n</body>\n</html>\n`
  );

  const files = useMemo(
    () => buildHtmlToAppFiles({ target, appName, packageId, version, themeColor, webUrl, sourceMode, htmlCode }),
    [target, appName, packageId, version, themeColor, webUrl, sourceMode, htmlCode]
  );

  const downloadZip = async () => {
    const zip = new JSZip();
    for (const [name, content] of Object.entries(files)) {
      zip.file(name, content);
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `${safeSlug(appName)}-${target}-starter.zip`);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/30 p-3.5 text-xs text-[#1E3A8A] dark:text-blue-200 flex items-start gap-2.5">
        <Smartphone className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Generates a real, build-ready starter project ZIP (configs, manifest, Kotlin/Electron entry points, and build instructions). Compile the final binary with Android Studio, Capacitor CLI, or Electron locally.
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ['capacitor', 'Capacitor (Android/iOS)'],
          ['webview-android', 'Android WebView (Kotlin)'],
          ['electron', 'Electron (Desktop)'],
          ['pwa', 'PWA (Installable Web)'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTarget(id as HtmlTarget)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              target === id
                ? 'bg-[var(--brand-accent,#2563EB)] text-white'
                : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <label className="block">
          <span className="block font-medium mb-1">App name</span>
          <input value={appName} onChange={(e) => setAppName(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Package / App ID</span>
          <input value={packageId} onChange={(e) => setPackageId(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Version</span>
          <input value={version} onChange={(e) => setVersion(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Theme color</span>
          <div className="flex items-center gap-2">
            <input type="color" value={themeColor} onChange={(e) => setThemeColor(e.target.value)} className="h-9 w-12 rounded cursor-pointer" />
            <input value={themeColor} onChange={(e) => setThemeColor(e.target.value)} className="flex-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono" />
          </div>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="font-medium text-[#475569] dark:text-slate-300">Source:</span>
        {(['html', 'url'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setSourceMode(m)}
            className={`rounded-md px-3 py-1.5 font-semibold ${
              sourceMode === m ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]' : 'border border-[#E2E8F0] dark:border-slate-700'
            }`}
          >
            {m === 'html' ? 'Embed HTML file' : 'Wrap live HTTPS URL'}
          </button>
        ))}
      </div>

      {sourceMode === 'url' ? (
        <label className="block text-xs">
          <span className="block font-medium mb-1">Website URL (HTTPS)</span>
          <input value={webUrl} onChange={(e) => setWebUrl(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono" />
        </label>
      ) : (
        <label className="block text-xs">
          <span className="block font-medium mb-1">Starter index.html</span>
          <textarea
            value={htmlCode}
            onChange={(e) => setHtmlCode(e.target.value)}
            rows={7}
            spellCheck={false}
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-xs"
          />
        </label>
      )}

      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B] flex items-center gap-1.5">
          <FolderOpen className="w-4 h-4" /> Generated Files ({Object.keys(files).length})
        </h3>
        <button
          type="button"
          onClick={downloadZip}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
        >
          <Download className="w-3.5 h-3.5" /> Download Project ZIP
        </button>
      </div>

      <FileTreePreview files={files} />
    </div>
  );
}

/* ──────────────── 3. React / Node.js / PHP to App Generator ──────────────── */

type StackType = 'react-mobile' | 'node-desktop' | 'php-app';

function buildFrameworkAppFiles(cfg: {
  stack: StackType;
  appName: string;
  packageId: string;
  apiBaseUrl: string;
  port: string;
}): Record<string, string> {
  const slug = safeSlug(cfg.appName);
  const pkg = safePackageId(cfg.packageId);
  const safePort = Math.max(1, Math.min(65535, Number(cfg.port) || 3000));
  const safeApi = /^https?:\/\//i.test(cfg.apiBaseUrl.trim()) ? cfg.apiBaseUrl.trim() : 'https://api.example.com';

  if (cfg.stack === 'react-mobile') {
    return {
      'package.json': JSON.stringify(
        {
          name: slug,
          private: true,
          version: '1.0.0',
          type: 'module',
          scripts: {
            dev: 'vite',
            build: 'vite build',
            'mobile:sync': 'npm run build && npx cap sync',
          },
          dependencies: {
            react: '^19.0.0',
            'react-dom': '^19.0.0',
            '@capacitor/core': '^6.0.0',
            '@capacitor/android': '^6.0.0',
          },
          devDependencies: {
            '@vitejs/plugin-react': '^4.3.0',
            '@capacitor/cli': '^6.0.0',
            typescript: '^5.6.0',
            vite: '^6.0.0',
          },
        },
        null,
        2
      ),
      'capacitor.config.ts': `import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: ${safeJsString(pkg)},
  appName: ${safeJsString(cfg.appName)},
  webDir: 'dist',
};

export default config;
`,
      '.env.example': `VITE_API_BASE_URL=${safeApi}\n`,
      'index.html': `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${safeXml(cfg.appName)}</title>\n</head>\n<body>\n  <div id="root"></div>\n  <script type="module" src="/src/main.tsx"></script>\n</body>\n</html>\n`,
      'src/main.tsx': `import { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n`,
      'src/App.tsx': `export default function App() {\n  return (\n    <main style={{ fontFamily: 'system-ui', padding: 24 }}>\n      <h1>${safeXml(cfg.appName)}</h1>\n      <p>React + Vite + Capacitor starter ready to build for Android, iOS, and Web.</p>\n    </main>\n  );\n}\n`,
      'README.md': `# ${cfg.appName} (React → Mobile/Web App)\n\n1. \`npm install\`\n2. Copy \`.env.example\` to \`.env\`\n3. Run web dev server: \`npm run dev\`\n4. Build & wrap for Android: \`npm run build && npx cap add android && npx cap sync && npx cap open android\`\n`,
    };
  }

  if (cfg.stack === 'node-desktop') {
    return {
      'package.json': JSON.stringify(
        {
          name: slug,
          version: '1.0.0',
          private: true,
          main: 'electron/main.js',
          scripts: {
            start: 'node server.js',
            desktop: 'electron .',
            'build:desktop': 'electron-builder',
          },
          dependencies: {
            dotenv: '^16.4.0',
            express: '^4.21.0',
          },
          devDependencies: {
            electron: '^33.0.0',
            'electron-builder': '^25.0.0',
          },
          build: {
            appId: pkg,
            productName: cfg.appName,
          },
        },
        null,
        2
      ),
      '.env.example': `PORT=${safePort}\nAPI_BASE_URL=${safeApi}\n`,
      'server.js': `require('dotenv').config();
const path = require('node:path');
const express = require('express');

const app = express();
const PORT = Number(process.env.PORT) || ${safePort};

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: ${safeJsString(cfg.appName)} });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(${safeJsString(`${cfg.appName} running at `)} + 'http://127.0.0.1:' + PORT);
});
`,
      'electron/main.js': `const { app, BrowserWindow } = require('electron');
const { fork } = require('node:child_process');
const path = require('node:path');

let serverProc;

function createWindow() {
  serverProc = fork(path.join(__dirname, '..', 'server.js'));
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    title: ${safeJsString(cfg.appName)},
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  setTimeout(() => win.loadURL('http://127.0.0.1:${safePort}'), 800);
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (serverProc) serverProc.kill();
  if (process.platform !== 'darwin') app.quit();
});
`,
      'Dockerfile': `FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nEXPOSE ${safePort}\nCMD ["node", "server.js"]\n`,
      'public/index.html': `<!doctype html>\n<html lang="en">\n<head><meta charset="UTF-8" /><title>${safeXml(cfg.appName)}</title></head>\n<body style="font-family:system-ui;padding:24px">\n  <h1>${safeXml(cfg.appName)}</h1>\n  <p>Node.js Express server + Electron desktop wrapper starter.</p>\n</body>\n</html>\n`,
      'README.md': `# ${cfg.appName} (Node.js → Desktop / Docker App)\n\n1. \`npm install\`\n2. Run server: \`npm start\`\n3. Run Electron desktop window: \`npm run desktop\`\n4. Build installer: \`npm run build:desktop\`\n5. Or run in Docker: \`docker build -t ${slug} . && docker run -p ${safePort}:${safePort} ${slug}\`\n`,
    };
  }

  // PHP
  return {
    'composer.json': JSON.stringify(
      {
        name: `${safeSlug(pkg.split('.')[1] || 'studio')}/${slug}`,
        description: `${cfg.appName} PHP app starter`,
        require: { php: '>=8.1' },
      },
      null,
      2
    ),
    '.env.example': `APP_NAME="${cfg.appName.replace(/"/g, '')}"\nAPP_URL=${safeApi}\n`,
    'public/index.php': `<?php
declare(strict_types=1);
$appName = getenv('APP_NAME') ?: ${safeJsString(cfg.appName)};
$safeName = htmlspecialchars($appName, ENT_QUOTES, 'UTF-8');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= $safeName ?></title>
  <link rel="manifest" href="/manifest.webmanifest" />
</head>
<body style="font-family:system-ui;padding:24px">
  <h1><?= $safeName ?></h1>
  <p>PHP 8.1+ hybrid app starter ready for Docker, PWA, or Capacitor WebView wrapping.</p>
</body>
</html>
`,
    'public/manifest.webmanifest': JSON.stringify(
      { name: cfg.appName, short_name: cfg.appName.slice(0, 12), start_url: '/', display: 'standalone' },
      null,
      2
    ),
    'capacitor.config.json': JSON.stringify(
      {
        appId: pkg,
        appName: cfg.appName,
        webDir: 'public',
        server: { url: safeApi, cleartext: false },
      },
      null,
      2
    ),
    'Dockerfile': `FROM php:8.3-apache\nRUN a2enmod rewrite\nCOPY public/ /var/www/html/\nEXPOSE 80\n`,
    'README.md': `# ${cfg.appName} (PHP → Web / Container / Mobile Wrapper)\n\n1. Local dev server: \`php -S 127.0.0.1:${safePort} -t public\`\n2. Docker: \`docker build -t ${slug} . && docker run -p ${safePort}:80 ${slug}\`\n3. Android/iOS wrapper: host your PHP backend over HTTPS, set \`server.url\` in \`capacitor.config.json\`, then run \`npx cap add android && npx cap sync\`.\n`,
  };
}

function FrameworkToAppTool() {
  const [stack, setStack] = useState<StackType>('react-mobile');
  const [appName, setAppName] = useState('Studio App');
  const [packageId, setPackageId] = useState('com.example.studioapp');
  const [apiBaseUrl, setApiBaseUrl] = useState('https://api.example.com');
  const [port, setPort] = useState('3000');

  const files = useMemo(
    () => buildFrameworkAppFiles({ stack, appName, packageId, apiBaseUrl, port }),
    [stack, appName, packageId, apiBaseUrl, port]
  );

  const downloadZip = async () => {
    const zip = new JSZip();
    for (const [name, content] of Object.entries(files)) {
      zip.file(name, content);
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `${safeSlug(appName)}-${stack}.zip`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[
          ['react-mobile', 'React + Vite → Android/iOS (Capacitor)'],
          ['node-desktop', 'Node.js → Electron Desktop & Docker'],
          ['php-app', 'PHP → PWA / Docker / Capacitor'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setStack(id as StackType)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              stack === id
                ? 'bg-[var(--brand-accent,#2563EB)] text-white'
                : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <label className="block">
          <span className="block font-medium mb-1">App name</span>
          <input value={appName} onChange={(e) => setAppName(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Package / App ID</span>
          <input value={packageId} onChange={(e) => setPackageId(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">API / Backend URL</span>
          <input value={apiBaseUrl} onChange={(e) => setApiBaseUrl(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Local port</span>
          <input type="number" min={1} max={65535} value={port} onChange={(e) => setPort(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono" />
        </label>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B] flex items-center gap-1.5">
          <FolderOpen className="w-4 h-4" /> Starter Files ({Object.keys(files).length})
        </h3>
        <button
          type="button"
          onClick={downloadZip}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
        >
          <Download className="w-3.5 h-3.5" /> Download Starter ZIP
        </button>
      </div>

      <FileTreePreview files={files} />
    </div>
  );
}

/* ──────────────── 4. PWA Manifest & Service Worker Builder ──────────────── */

function PwaManifestBuilderTool() {
  const [name, setName] = useState('My Progressive App');
  const [shortName, setShortName] = useState('MyApp');
  const [startUrl, setStartUrl] = useState('/');
  const [display, setDisplay] = useState<'standalone' | 'fullscreen' | 'minimal-ui' | 'browser'>('standalone');
  const [orientation, setOrientation] = useState<'any' | 'portrait' | 'landscape'>('any');
  const [themeColor, setThemeColor] = useState('#2563EB');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [cacheVersion, setCacheVersion] = useState('v1');

  const manifest = useMemo(
    () =>
      JSON.stringify(
        {
          name,
          short_name: shortName,
          start_url: startUrl || '/',
          display,
          orientation,
          theme_color: themeColor,
          background_color: bgColor,
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
        null,
        2
      ),
    [name, shortName, startUrl, display, orientation, themeColor, bgColor]
  );

  const sw = useMemo(
    () => `const CACHE = ${safeJsString(`${safeSlug(shortName)}-${cacheVersion}`)};
const PRECACHE = ['/', '/index.html', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});
`,
    [shortName, cacheVersion]
  );

  const headTags = `<link rel="manifest" href="/manifest.webmanifest" />\n<meta name="theme-color" content="${safeXml(themeColor)}" />\n<script>\n  if ('serviceWorker' in navigator) {\n    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));\n  }\n</script>`;

  const files = useMemo(
    () => ({
      'manifest.webmanifest': manifest,
      'sw.js': sw,
      'head-snippet.html': headTags,
    }),
    [manifest, sw, headTags]
  );

  const downloadZip = async () => {
    const zip = new JSZip();
    for (const [k, v] of Object.entries(files)) zip.file(k, v);
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `${safeSlug(shortName)}-pwa-files.zip`);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <label className="block">
          <span className="block font-medium mb-1">Full name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Short name</span>
          <input value={shortName} onChange={(e) => setShortName(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Start URL</span>
          <input value={startUrl} onChange={(e) => setStartUrl(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Cache version</span>
          <input value={cacheVersion} onChange={(e) => setCacheVersion(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Display mode</span>
          <select value={display} onChange={(e) => setDisplay(e.target.value as typeof display)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2">
            <option value="standalone">standalone</option>
            <option value="fullscreen">fullscreen</option>
            <option value="minimal-ui">minimal-ui</option>
            <option value="browser">browser</option>
          </select>
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Orientation</span>
          <select value={orientation} onChange={(e) => setOrientation(e.target.value as typeof orientation)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2">
            <option value="any">any</option>
            <option value="portrait">portrait</option>
            <option value="landscape">landscape</option>
          </select>
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Theme color</span>
          <input type="color" value={themeColor} onChange={(e) => setThemeColor(e.target.value)} className="h-9 w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 cursor-pointer" />
        </label>
        <label className="block">
          <span className="block font-medium mb-1">Background color</span>
          <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 cursor-pointer" />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={downloadZip}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
        >
          <Download className="w-3.5 h-3.5" /> Download PWA ZIP
        </button>
      </div>

      <FileTreePreview files={files} />
    </div>
  );
}

/* ──────────────── Router ──────────────── */

export function AppBuilderToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'apk-bundle-debugger':
      return <ApkBundleDebuggerTool />;
    case 'html-to-app-generator':
      return <HtmlToAppGeneratorTool />;
    case 'framework-to-app-generator':
      return <FrameworkToAppTool />;
    case 'pwa-manifest-builder':
      return <PwaManifestBuilderTool />;
    default:
      return null;
  }
}
