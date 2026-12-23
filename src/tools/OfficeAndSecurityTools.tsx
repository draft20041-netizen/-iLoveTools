import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileArchive,
  KeyRound,
  Loader2,
  Lock,
  LockOpen,
  RotateCcw,
} from 'lucide-react';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { FileUploadZone } from '../components/FileUploadZone';
import { useApp } from '../context/AppContext';
import { calcReductionPercent, downloadBlob, formatBytes, stripExt } from '../utils/format';
import { zipFiles, type OutputImageFormat } from '../utils/imageUtils';
import {
  convertExcelToPdf,
  convertHeicFile,
  convertPdfToExcel,
  convertPdfToPowerpoint,
  convertPdfToWordDocx,
  convertPowerpointToPdf,
  convertWordToPdf,
  protectPdfWithPassword,
  unlockPdfWithPassword,
  type HeicConvertResult,
} from '../utils/officeAndSecurityUtils';

export const OFFICE_AND_SECURITY_TOOL_IDS = new Set([
  'heic-to-jpg',
  'protect-pdf',
  'unlock-pdf',
  'pdf-to-word',
  'word-to-pdf',
  'pdf-to-excel',
  'excel-to-pdf',
  'pdf-to-powerpoint',
  'powerpoint-to-pdf',
]);

/* ==================== 1. HEIC TO JPG / PNG / WEBP ==================== */
function HeicToJpgTool() {
  const { trackToolUsage, sendFilesToTool } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<OutputImageFormat>('image/jpeg');
  const [quality, setQuality] = useState(90);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [results, setResults] = useState<Array<{ file: File; res: HeicConvertResult }>>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    return () => {
      results.forEach((r) => {
        URL.revokeObjectURL(r.res.beforeUrl);
        URL.revokeObjectURL(r.res.afterUrl);
      });
    };
  }, [results]);

  const handleConvert = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setError('');
    setProgress(0);
    const out: Array<{ file: File; res: HeicConvertResult }> = [];
    try {
      for (let i = 0; i < files.length; i += 1) {
        const f = files[i];
        const res = await convertHeicFile(f, format, quality / 100);
        out.push({ file: f, res });
        setProgress(Math.round(((i + 1) / files.length) * 100));
      }
      setResults(out);
      setSelectedIdx(0);
      trackToolUsage({
        toolId: 'heic-to-jpg',
        category: 'image',
        filesCount: out.length,
        bytesIn: out.reduce((s, r) => s + r.res.originalSize, 0),
        bytesOut: out.reduce((s, r) => s + r.res.outputSize, 0),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode HEIC file. Ensure it is a valid HEIC/HEIF image.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadAll = async () => {
    const zip = await zipFiles(
      results.map((r) => ({ name: `${stripExt(r.file.name)}.${r.res.ext}`, blob: r.res.blob }))
    );
    downloadBlob(zip, 'heic-converted-images.zip');
  };

  const active = results[selectedIdx] || results[0];
  const outputFiles = results.map(
    (r) => new File([r.res.blob], `${stripExt(r.file.name)}.${r.res.ext}`, { type: r.res.blob.type || 'image/jpeg' })
  );

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept=".heic,.heif,image/heic,image/heif"
        multiple
        label={files.length ? 'Add more HEIC / HEIF photos' : 'Upload iPhone HEIC or HEIF photos'}
        hint="Decodes HEIC locally in your browser via libheif WASM with zero server upload"
        onFiles={(incoming) => {
          setResults([]);
          setFiles((prev) => [...prev, ...incoming]);
        }}
      />

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <label>
              <span className="block font-medium mb-1">Output Format</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as OutputImageFormat)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
              >
                <option value="image/jpeg">JPG (Most compatible)</option>
                <option value="image/png">PNG (Lossless)</option>
                <option value="image/webp">WebP (Smallest size)</option>
              </select>
            </label>
            {format !== 'image/png' && (
              <label>
                <span className="block font-medium mb-1">Quality ({quality}%)</span>
                <input
                  type="range"
                  min={40}
                  max={98}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-blue-600 mt-2"
                />
              </label>
            )}
          </div>

          {busy && (
            <div className="space-y-1.5">
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-[var(--brand-accent,#2563EB)] transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-xs text-[#64748B]">Decoding HEIC photos locally ({progress}%)...</p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleConvert}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {busy ? 'Converting HEIC...' : `Convert ${files.length} Photo${files.length > 1 ? 's' : ''}`}
            </button>
            <button type="button" onClick={() => { setFiles([]); setResults([]); }} className="text-sm text-slate-500 hover:text-rose-600 px-2">
              Clear all
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      {results.length > 0 && active && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
            <span className="text-sm font-semibold text-[#111827] dark:text-white">
              Converted {results.length} HEIC photo{results.length > 1 ? 's' : ''} cleanly
            </span>
            {results.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
              >
                <FileArchive className="w-4 h-4" /> Download ZIP
              </button>
            )}
          </div>

          {results.length > 1 && (
            <div className="flex flex-wrap gap-2 text-xs">
              {results.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedIdx(i)}
                  className={`rounded-md px-2.5 py-1 max-w-[180px] truncate ${
                    i === selectedIdx
                      ? 'bg-[var(--brand-accent,#2563EB)] text-white font-semibold'
                      : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  {r.file.name}
                </button>
              ))}
            </div>
          )}

          <BeforeAfterSlider
            beforeSrc={active.res.beforeUrl}
            afterSrc={active.res.afterUrl}
            beforeLabel="Decoded Source"
            afterLabel={active.res.ext.toUpperCase()}
            beforeMeta={`${active.res.width}×${active.res.height} · ${formatBytes(active.res.originalSize)}`}
            afterMeta={`${active.res.width}×${active.res.height} · ${formatBytes(active.res.outputSize)}`}
            badgeText={
              calcReductionPercent(active.res.originalSize, active.res.outputSize) > 0
                ? `-${calcReductionPercent(active.res.originalSize, active.res.outputSize)}% smaller`
                : undefined
            }
          />

          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
            {results.map((r, i) => (
              <div key={i} className="flex flex-wrap items-center gap-4 p-3.5 bg-white dark:bg-slate-900">
                <img src={r.res.afterUrl} alt={r.file.name} className="h-12 w-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#111827] dark:text-white truncate">{stripExt(r.file.name)}.{r.res.ext}</p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                    {r.res.width}×{r.res.height} · {formatBytes(r.res.originalSize)} → {formatBytes(r.res.outputSize)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadBlob(r.res.blob, `${stripExt(r.file.name)}.${r.res.ext}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-4 py-3 text-xs">
            <span className="font-semibold text-[#475569] dark:text-slate-300 mr-1">Continue with result:</span>
            {[
              { label: 'Compress Images', path: '/image/image-compressor' },
              { label: 'Resize Image', path: '/image/image-resizer' },
              { label: 'JPG to PDF', path: '/pdf/jpg-to-pdf' },
            ].map((opt) => (
              <button
                key={opt.path}
                type="button"
                onClick={() => sendFilesToTool(opt.path, outputFiles)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium hover:border-blue-400 hover:text-[var(--brand-accent,#2563EB)]"
              >
                {opt.label}
                <ArrowRight className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== 2. PROTECT PDF (AES-256) ==================== */
function ProtectPdfTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(false);
  const [allowModifying, setAllowModifying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Blob | null>(null);

  const handleProtect = async () => {
    if (!file) return;
    if (!password.trim() || password.length < 4) {
      setError('Please enter a password of at least 4 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const blob = await protectPdfWithPassword(file, {
        userPassword: password,
        allowPrinting,
        allowCopying,
        allowModifying,
      });
      setResult(blob);
      trackToolUsage({ toolId: 'protect-pdf', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to encrypt this PDF.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    return (
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Lock className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
              PDF encrypted with AES-256 protection
            </h3>
            <p className="mt-1 text-sm text-[#475569] dark:text-slate-300">
              {file.name} ({formatBytes(file.size)} → {formatBytes(result.size)}) now requires your password to open.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => downloadBlob(result, `${stripExt(file.name)}_protected.pdf`)}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Download className="w-4 h-4" /> Download Protected PDF
          </button>
          <button
            type="button"
            onClick={() => { setFile(null); setResult(null); setPassword(''); setConfirm(''); }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" /> Protect another PDF
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="application/pdf,.pdf" label="Upload a PDF to password-protect" hint="Encrypted locally in your browser using AES-256 PDF security" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 px-4 py-3 text-sm">
            <span className="font-medium truncate">{file.name} ({formatBytes(file.size)})</span>
            <button type="button" onClick={() => setFile(null)} className="text-xs text-rose-600 hover:underline">Change</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <label>
              <span className="block font-medium mb-1">Open Password</span>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter strong password"
                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
            <label>
              <span className="block font-medium mb-1">Confirm Password</span>
              <input
                type={showPwd ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-5 text-sm">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={allowPrinting} onChange={(e) => setAllowPrinting(e.target.checked)} className="accent-blue-600" />
              Allow printing
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={allowCopying} onChange={(e) => setAllowCopying(e.target.checked)} className="accent-blue-600" />
              Allow text copying
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={allowModifying} onChange={(e) => setAllowModifying(e.target.checked)} className="accent-blue-600" />
              Allow edits &amp; annotations
            </label>
          </div>

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="button"
            onClick={handleProtect}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            {busy ? 'Encrypting PDF...' : 'Encrypt & Protect PDF'}
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 3. UNLOCK PDF ==================== */
function UnlockPdfTool() {
  const { trackToolUsage, sendFilesToTool } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; mode: 'vector' | 'rendered'; pageCount: number } | null>(null);

  const handleUnlock = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    setProgress(0);
    try {
      const res = await unlockPdfWithPassword(file, password, setProgress);
      setResult(res);
      trackToolUsage({ toolId: 'unlock-pdf', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unlock PDF.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    const outFile = new File([result.blob], `${stripExt(file.name)}_unlocked.pdf`, { type: 'application/pdf' });
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <LockOpen className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
                PDF password removed ({result.pageCount} pages)
              </h3>
              <p className="mt-1 text-sm text-[#475569] dark:text-slate-300">
                {result.mode === 'vector'
                  ? 'Decrypted cleanly while preserving original vector text and formatting.'
                  : 'Decrypted via PDF renderer and rebuilt cleanly without restrictions.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => downloadBlob(result.blob, `${stripExt(file.name)}_unlocked.pdf`)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white"
            >
              <Download className="w-4 h-4" /> Download Unlocked PDF
            </button>
            <button
              type="button"
              onClick={() => { setFile(null); setResult(null); setPassword(''); }}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium"
            >
              <RotateCcw className="w-4 h-4" /> Unlock another PDF
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-4 py-3 text-xs">
          <span className="font-semibold text-[#475569] dark:text-slate-300 mr-1">Continue with result:</span>
          {[
            { label: 'Compress PDF', path: '/pdf/compress-pdf' },
            { label: 'Split PDF', path: '/pdf/split-pdf' },
            { label: 'Merge PDF', path: '/pdf/merge-pdf' },
          ].map((opt) => (
            <button
              key={opt.path}
              type="button"
              onClick={() => sendFilesToTool(opt.path, [outFile])}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium hover:border-blue-400"
            >
              {opt.label}
              <ArrowRight className="w-3 h-3" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="application/pdf,.pdf" label="Upload a protected PDF" hint="Remove open password or printing/copying restrictions you are authorized to unlock" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 px-4 py-3 text-sm">
            <span className="font-medium truncate">{file.name} ({formatBytes(file.size)})</span>
            <button type="button" onClick={() => setFile(null)} className="text-xs text-rose-600 hover:underline">Change</button>
          </div>
          <label className="block max-w-md text-sm">
            <span className="block font-medium mb-1">PDF Password (leave blank if only restricted)</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter PDF password"
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
            />
          </label>
          {busy && (
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-[var(--brand-accent,#2563EB)]" style={{ width: `${progress}%` }} />
            </div>
          )}
          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          <button
            type="button"
            onClick={handleUnlock}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LockOpen className="w-4 h-4" />}
            {busy ? 'Unlocking PDF...' : 'Unlock PDF'}
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 4. PDF TO WORD (.docx) ==================== */
function PdfToWordTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; pageCount: number; wordCount: number; previewText: string } | null>(null);

  const handleConvert = async (f: File) => {
    setFile(f);
    setBusy(true);
    setError('');
    setProgress(0);
    setResult(null);
    try {
      const res = await convertPdfToWordDocx(f, setProgress);
      setResult(res);
      trackToolUsage({ toolId: 'pdf-to-word', category: 'pdf', filesCount: 1, bytesIn: f.size, bytesOut: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to convert PDF to DOCX.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept="application/pdf,.pdf"
        label={file ? `Selected: ${file.name}` : 'Upload a PDF to convert to Word (.docx)'}
        hint="Extracts headings, paragraphs, and page breaks into an editable Microsoft Word file"
        onFiles={([f]) => handleConvert(f)}
      />
      {busy && (
        <div className="space-y-1.5">
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-[var(--brand-accent,#2563EB)]" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-[#64748B]">Extracting structured document content ({progress}%)...</p>
        </div>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {result && file && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
            <div className="text-sm">
              <strong className="text-[#111827] dark:text-white">Word document ready</strong>
              <span className="ml-3 text-xs text-[#475569] dark:text-slate-300 tabular-nums">
                {result.pageCount} page(s) · {result.wordCount} words · {formatBytes(result.blob.size)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => downloadBlob(result.blob, `${stripExt(file.name)}.docx`)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Download className="w-4 h-4" /> Download .DOCX
            </button>
          </div>
          {result.previewText && (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4">
              <span className="block text-xs font-semibold text-[#64748B] mb-2">Extracted text preview</span>
              <pre className="whitespace-pre-wrap text-xs text-[#334155] dark:text-slate-300 max-h-56 overflow-y-auto leading-relaxed">
                {result.previewText}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ==================== 5. WORD (.docx) TO PDF ==================== */
function WordToPdfTool() {
  const { trackToolUsage, sendFilesToTool } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; pageCount: number; previewDataUrl: string } | null>(null);

  const handleConvert = async (f: File) => {
    setFile(f);
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const res = await convertWordToPdf(f);
      setResult(res);
      trackToolUsage({ toolId: 'word-to-pdf', category: 'pdf', filesCount: 1, bytesIn: f.size, bytesOut: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to convert Word document. Ensure it is a valid .docx file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        label={file ? `Selected: ${file.name}` : 'Upload a Word (.docx) document'}
        hint="Converts headings, paragraphs, lists, and tables to paginated A4 PDF locally in your browser"
        onFiles={([f]) => handleConvert(f)}
      />
      {busy && (
        <div className="flex items-center gap-2 text-sm text-[#64748B]">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Rendering Word document to PDF...
        </div>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {result && file && (() => {
        const outFile = new File([result.blob], `${stripExt(file.name)}.pdf`, { type: 'application/pdf' });
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
              <div className="flex items-center gap-2.5 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  <strong>{result.pageCount} PDF page(s) ready</strong> · {formatBytes(result.blob.size)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, `${stripExt(file.name)}.pdf`)}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </div>
            {result.previewDataUrl && (
              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 flex justify-center">
                <img src={result.previewDataUrl} alt="Page 1 preview" className="max-h-[420px] rounded border border-slate-200 shadow-xs" />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-4 py-3 text-xs">
              <span className="font-semibold text-[#475569] dark:text-slate-300 mr-1">Continue with result:</span>
              {[
                { label: 'Compress PDF', path: '/pdf/compress-pdf' },
                { label: 'Add Watermark', path: '/pdf/add-watermark' },
                { label: 'Protect PDF', path: '/pdf/protect-pdf' },
              ].map((opt) => (
                <button
                  key={opt.path}
                  type="button"
                  onClick={() => sendFilesToTool(opt.path, [outFile])}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium hover:border-blue-400"
                >
                  {opt.label}
                  <ArrowRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/* ==================== 6. PDF TO EXCEL (.xlsx) ==================== */
function PdfToExcelTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [combineSheets, setCombineSheets] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; pageCount: number; rowCount: number; previewRows: string[][] } | null>(null);

  const handleRun = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    setProgress(0);
    try {
      const res = await convertPdfToExcel(file, combineSheets, setProgress);
      setResult(res);
      trackToolUsage({ toolId: 'pdf-to-excel', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to extract tables from this PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept="application/pdf,.pdf"
        label={file ? `Selected: ${file.name}` : 'Upload a PDF to extract tables to Excel (.xlsx)'}
        hint="Uses text-coordinate detection to group rows and columns into spreadsheet cells"
        onFiles={([f]) => { setFile(f); setResult(null); }}
      />
      {file && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={combineSheets} onChange={(e) => setCombineSheets(e.target.checked)} className="accent-blue-600" />
            Combine all pages into one worksheet
          </label>
          <button
            type="button"
            onClick={handleRun}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {busy ? `Extracting (${progress}%)...` : 'Convert to Excel (.xlsx)'}
          </button>
        </div>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {result && file && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
            <span className="text-sm">
              <strong>Extracted {result.rowCount} row(s)</strong> across {result.pageCount} page(s) · {formatBytes(result.blob.size)}
            </span>
            <button
              type="button"
              onClick={() => downloadBlob(result.blob, `${stripExt(file.name)}.xlsx`)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Download className="w-4 h-4" /> Download .XLSX
            </button>
          </div>
          {result.previewRows.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {result.previewRows.slice(0, 12).map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx === 0 ? 'bg-[#F8FAFC] dark:bg-slate-800/60 font-semibold' : 'bg-white dark:bg-slate-900'}>
                      {row.slice(0, 8).map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 border-r border-[#E2E8F0] dark:border-slate-800 last:border-r-0 max-w-[200px] truncate">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ==================== 7. EXCEL (.xlsx / .xls / .csv) TO PDF ==================== */
function ExcelToPdfTool() {
  const { trackToolUsage, sendFilesToTool } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [landscape, setLandscape] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; sheetCount: number; pageCount: number; previewDataUrl: string } | null>(null);

  const handleRun = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const res = await convertExcelToPdf(file, landscape);
      setResult(res);
      trackToolUsage({ toolId: 'excel-to-pdf', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse spreadsheet file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
        label={file ? `Selected: ${file.name}` : 'Upload an Excel (.xlsx / .xls) or CSV file'}
        hint="Formats every worksheet into crisp print-ready PDF table pages"
        onFiles={([f]) => { setFile(f); setResult(null); }}
      />
      {file && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm">
            <span className="font-medium">Orientation:</span>
            <select
              value={landscape ? 'landscape' : 'portrait'}
              onChange={(e) => setLandscape(e.target.value === 'landscape')}
              className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
            >
              <option value="landscape">Landscape (Best for wide tables)</option>
              <option value="portrait">Portrait</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleRun}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {busy ? 'Rendering PDF...' : 'Convert Excel to PDF'}
          </button>
        </div>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {result && file && (() => {
        const outFile = new File([result.blob], `${stripExt(file.name)}.pdf`, { type: 'application/pdf' });
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
              <span className="text-sm">
                <strong>Converted {result.sheetCount} sheet(s)</strong> into {result.pageCount} PDF page(s) · {formatBytes(result.blob.size)}
              </span>
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, `${stripExt(file.name)}.pdf`)}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </div>
            {result.previewDataUrl && (
              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 flex justify-center">
                <img src={result.previewDataUrl} alt="Sheet preview" className="max-h-[420px] rounded border border-slate-200 shadow-xs" />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-4 py-3 text-xs">
              <span className="font-semibold text-[#475569] dark:text-slate-300 mr-1">Continue with result:</span>
              {[
                { label: 'Compress PDF', path: '/pdf/compress-pdf' },
                { label: 'Add Watermark', path: '/pdf/add-watermark' },
                { label: 'Protect PDF', path: '/pdf/protect-pdf' },
              ].map((opt) => (
                <button
                  key={opt.path}
                  type="button"
                  onClick={() => sendFilesToTool(opt.path, [outFile])}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium hover:border-blue-400"
                >
                  {opt.label}
                  <ArrowRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/* ==================== 8. PDF TO POWERPOINT (.pptx) ==================== */
function PdfToPowerpointTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; slideCount: number } | null>(null);

  const handleConvert = async (f: File) => {
    setFile(f);
    setBusy(true);
    setError('');
    setProgress(0);
    setResult(null);
    try {
      const res = await convertPdfToPowerpoint(f, setProgress);
      setResult(res);
      trackToolUsage({ toolId: 'pdf-to-powerpoint', category: 'pdf', filesCount: 1, bytesIn: f.size, bytesOut: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to convert PDF to PowerPoint.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept="application/pdf,.pdf"
        label={file ? `Selected: ${file.name}` : 'Upload a PDF to convert to PowerPoint (.pptx)'}
        hint="Converts every PDF page into a crisp high-resolution PowerPoint slide"
        onFiles={([f]) => handleConvert(f)}
      />
      {busy && (
        <div className="space-y-1.5">
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-[var(--brand-accent,#2563EB)]" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-[#64748B]">Building PPTX deck ({progress}%)...</p>
        </div>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {result && file && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
          <span className="text-sm">
            <strong>{result.slideCount} PowerPoint slide(s) ready</strong> · {formatBytes(result.blob.size)}
          </span>
          <button
            type="button"
            onClick={() => downloadBlob(result.blob, `${stripExt(file.name)}.pptx`)}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Download className="w-4 h-4" /> Download .PPTX
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== 9. POWERPOINT (.pptx) TO PDF ==================== */
function PowerpointToPdfTool() {
  const { trackToolUsage, sendFilesToTool } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; slideCount: number; previewDataUrl: string } | null>(null);

  const handleConvert = async (f: File) => {
    setFile(f);
    setBusy(true);
    setError('');
    setProgress(0);
    setResult(null);
    try {
      const res = await convertPowerpointToPdf(f, setProgress);
      setResult(res);
      trackToolUsage({ toolId: 'powerpoint-to-pdf', category: 'pdf', filesCount: 1, bytesIn: f.size, bytesOut: res.blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse .pptx slides.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        label={file ? `Selected: ${file.name}` : 'Upload a PowerPoint (.pptx) presentation'}
        hint="Renders slide text frames, backgrounds, and embedded media into a multi-page PDF"
        onFiles={([f]) => handleConvert(f)}
      />
      {busy && (
        <div className="space-y-1.5">
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-[var(--brand-accent,#2563EB)]" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-[#64748B]">Rendering slides to PDF ({progress}%)...</p>
        </div>
      )}
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {result && file && (() => {
        const outFile = new File([result.blob], `${stripExt(file.name)}.pdf`, { type: 'application/pdf' });
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
              <span className="text-sm">
                <strong>Converted {result.slideCount} slide(s) to PDF</strong> · {formatBytes(result.blob.size)}
              </span>
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, `${stripExt(file.name)}.pdf`)}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </div>
            {result.previewDataUrl && (
              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 flex justify-center">
                <img src={result.previewDataUrl} alt="Slide 1 preview" className="max-h-[420px] rounded border border-slate-200 shadow-xs" />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-4 py-3 text-xs">
              <span className="font-semibold text-[#475569] dark:text-slate-300 mr-1">Continue with result:</span>
              {[
                { label: 'Compress PDF', path: '/pdf/compress-pdf' },
                { label: 'Add Watermark', path: '/pdf/add-watermark' },
                { label: 'Protect PDF', path: '/pdf/protect-pdf' },
              ].map((opt) => (
                <button
                  key={opt.path}
                  type="button"
                  onClick={() => sendFilesToTool(opt.path, [outFile])}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium hover:border-blue-400"
                >
                  {opt.label}
                  <ArrowRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export function OfficeAndSecurityToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'heic-to-jpg':
      return <HeicToJpgTool />;
    case 'protect-pdf':
      return <ProtectPdfTool />;
    case 'unlock-pdf':
      return <UnlockPdfTool />;
    case 'pdf-to-word':
      return <PdfToWordTool />;
    case 'word-to-pdf':
      return <WordToPdfTool />;
    case 'pdf-to-excel':
      return <PdfToExcelTool />;
    case 'excel-to-pdf':
      return <ExcelToPdfTool />;
    case 'pdf-to-powerpoint':
      return <PdfToPowerpointTool />;
    case 'powerpoint-to-pdf':
      return <PowerpointToPdfTool />;
    default:
      return null;
  }
}
