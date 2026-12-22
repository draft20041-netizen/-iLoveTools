import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileArchive,
  FileText,
  Grid3X3,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Trash2,
  Type,
} from 'lucide-react';
import { FileUploadZone } from '../components/FileUploadZone';
import { useApp } from '../context/AppContext';
import { downloadBlob, formatBytes, parsePageRange, stripExt } from '../utils/format';
import { zipFiles } from '../utils/imageUtils';
import {
  applyBatchWatermarkToPdf,
  getPdfPageCount,
  prepareWatermarkImage,
  renderPdfThumbnails,
} from '../utils/pdfUtils';
import type {
  PreparedWatermarkImage,
  WatermarkFontKey,
  WatermarkPageScope,
  WatermarkPosition,
} from '../utils/pdfUtils';

interface QueuedPdf {
  id: string;
  file: File;
  pageCount: number;
}

interface WatermarkedResultItem {
  id: string;
  file: File;
  outName: string;
  blob?: Blob;
  stampedPages?: number;
  totalPages?: number;
  outputSize?: number;
  error?: string;
}

const POSITION_GRID: Array<{ id: Exclude<WatermarkPosition, 'tile'>; label: string }> = [
  { id: 'top-left', label: 'TL' },
  { id: 'top-center', label: 'TC' },
  { id: 'top-right', label: 'TR' },
  { id: 'middle-left', label: 'ML' },
  { id: 'center', label: 'C' },
  { id: 'middle-right', label: 'MR' },
  { id: 'bottom-left', label: 'BL' },
  { id: 'bottom-center', label: 'BC' },
  { id: 'bottom-right', label: 'BR' },
];

const TEXT_PRESETS = ['CONFIDENTIAL', 'DRAFT', 'SAMPLE', 'DO NOT COPY', 'PAID', 'VOID'];
const COLOR_SWATCHES = ['#2563EB', '#DC2626', '#0F172A', '#059669', '#D97706', '#64748B'];

const FONT_CSS_MAP: Record<WatermarkFontKey, { family: string; weight: number }> = {
  'helvetica-bold': { family: 'Helvetica, Arial, sans-serif', weight: 700 },
  helvetica: { family: 'Helvetica, Arial, sans-serif', weight: 400 },
  'times-bold': { family: '"Times New Roman", Times, serif', weight: 700 },
  'courier-bold': { family: '"Courier New", Courier, monospace', weight: 700 },
};

function getFlexAlignment(position: Exclude<WatermarkPosition, 'tile'>): string {
  const horiz = position.includes('left')
    ? 'justify-start'
    : position.includes('right')
      ? 'justify-end'
      : 'justify-center';
  const vert = position.includes('top')
    ? 'items-start'
    : position.includes('bottom')
      ? 'items-end'
      : 'items-center';
  return `${horiz} ${vert}`;
}

export function BatchWatermarkPdfTool() {
  const { trackToolUsage } = useApp();

  // Queue state
  const [files, setFiles] = useState<QueuedPdf[]>([]);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [previewPage, setPreviewPage] = useState<{ dataUrl: string; width: number; height: number } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Watermark settings
  const [mode, setMode] = useState<'text' | 'image'>('text');
  const [text, setText] = useState('CONFIDENTIAL');
  const [font, setFont] = useState<WatermarkFontKey>('helvetica-bold');
  const [fontSize, setFontSize] = useState(46);
  const [color, setColor] = useState('#2563EB');

  // Image watermark state
  const [wmImageFile, setWmImageFile] = useState<File | null>(null);
  const [wmImageUrl, setWmImageUrl] = useState('');
  const [wmImageScalePct, setWmImageScalePct] = useState(28);
  const wmImageUrlRef = useRef('');
  wmImageUrlRef.current = wmImageUrl;

  // Common placement & page targeting
  const [opacity, setOpacity] = useState(0.28);
  const [angle, setAngle] = useState(35);
  const [position, setPosition] = useState<WatermarkPosition>('center');
  const [margin, setMargin] = useState(36);
  const [tileSpacing, setTileSpacing] = useState(110);
  const [pageScope, setPageScope] = useState<WatermarkPageScope>('all');
  const [pageRange, setPageRange] = useState('');

  // Run state
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLabel, setCurrentLabel] = useState('');
  const [error, setError] = useState('');
  const [results, setResults] = useState<WatermarkedResultItem[]>([]);
  const idCounterRef = useRef(0);

  // Clean up watermark image object URL on unmount only
  useEffect(() => {
    return () => {
      if (wmImageUrlRef.current) URL.revokeObjectURL(wmImageUrlRef.current);
    };
  }, []);

  // Load real page-1 preview thumbnail whenever active preview PDF changes
  const activePreviewFile = files[previewIdx]?.file || files[0]?.file || null;
  useEffect(() => {
    if (!activePreviewFile) {
      setPreviewPage(null);
      return;
    }
    let cancelled = false;
    setLoadingPreview(true);
    renderPdfThumbnails(activePreviewFile, 1, 420)
      .then((thumbs) => {
        if (cancelled) return;
        if (thumbs[0]) {
          setPreviewPage({
            dataUrl: thumbs[0].dataUrl,
            width: thumbs[0].width || 595,
            height: thumbs[0].height || 842,
          });
        } else {
          setPreviewPage(null);
        }
      })
      .catch(() => {
        if (!cancelled) setPreviewPage(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activePreviewFile]);

  const addPdfFiles = async (incoming: File[]) => {
    setError('');
    setResults([]);
    const valid = incoming.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (valid.length === 0) {
      setError('Please select valid PDF files.');
      return;
    }
    const added: QueuedPdf[] = [];
    for (const f of valid) {
      let count = 0;
      try {
        count = await getPdfPageCount(f);
      } catch {
        count = 0;
      }
      idCounterRef.current += 1;
      added.push({ id: `pdf-${idCounterRef.current}`, file: f, pageCount: count });
    }
    setFiles((prev) => [...prev, ...added]);
  };

  const removePdf = (id: string) => {
    setFiles((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (previewIdx >= next.length) {
        setPreviewIdx(Math.max(0, next.length - 1));
      }
      return next;
    });
    setResults([]);
  };

  const handleClearPdfs = () => {
    setFiles([]);
    setPreviewIdx(0);
    setResults([]);
    setProgress(0);
    setError('');
  };

  const handleWatermarkImage = (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setError('Please upload a valid PNG, JPG, WebP, or SVG image for the watermark.');
      return;
    }
    setError('');
    setWmImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(f);
    });
    setWmImageFile(f);
  };

  const clearWatermarkImage = () => {
    setWmImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    setWmImageFile(null);
  };

  const totalQueuedPages = useMemo(() => files.reduce((sum, f) => sum + f.pageCount, 0), [files]);
  const totalQueuedBytes = useMemo(() => files.reduce((sum, f) => sum + f.file.size, 0), [files]);

  const handleRun = async () => {
    if (files.length === 0) {
      setError('Upload at least one PDF file first.');
      return;
    }
    if (mode === 'text' && !text.trim()) {
      setError('Enter watermark text before stamping.');
      return;
    }
    if (mode === 'image' && !wmImageFile) {
      setError('Upload a watermark image or logo first.');
      return;
    }

    setBusy(true);
    setError('');
    setProgress(0);
    setResults([]);

    try {
      let preparedImg: PreparedWatermarkImage | null = null;
      if (mode === 'image' && wmImageFile) {
        setCurrentLabel('Preparing watermark image...');
        preparedImg = await prepareWatermarkImage(wmImageFile);
      }

      const out: WatermarkedResultItem[] = [];
      const usedNames = new Map<string, number>();
      let totalIn = 0;
      let totalOut = 0;
      let totalStampedPages = 0;

      for (let i = 0; i < files.length; i += 1) {
        const entry = files[i];
        setCurrentLabel(`${i + 1}/${files.length}: ${entry.file.name}`);

        const baseName = `${stripExt(entry.file.name)}_watermarked`;
        const seen = usedNames.get(baseName) || 0;
        usedNames.set(baseName, seen + 1);
        const outName = seen === 0 ? `${baseName}.pdf` : `${baseName}_${seen + 1}.pdf`;

        try {
          const customPages =
            pageScope === 'range' && pageRange.trim() && entry.pageCount > 0
              ? parsePageRange(pageRange, entry.pageCount)
              : undefined;

          if (pageScope === 'range' && pageRange.trim() && (!customPages || customPages.length === 0)) {
            throw new Error(`No matching pages for range "${pageRange}" (${entry.pageCount} total).`);
          }

          const res = await applyBatchWatermarkToPdf(
            entry.file,
            {
              mode,
              text: text.trim() || 'CONFIDENTIAL',
              font,
              fontSize,
              color,
              image: preparedImg,
              imageScalePct: wmImageScalePct,
              opacity,
              angle,
              position,
              margin,
              tileSpacing,
              pageScope,
              customPages,
            },
            (pct) => {
              const overall = Math.round(((i + pct / 100) / files.length) * 100);
              setProgress(overall);
            }
          );

          out.push({
            id: entry.id,
            file: entry.file,
            outName,
            blob: res.blob,
            stampedPages: res.stampedPages,
            totalPages: res.totalPages,
            outputSize: res.blob.size,
          });
          totalIn += entry.file.size;
          totalOut += res.blob.size;
          totalStampedPages += res.stampedPages;
        } catch (err) {
          out.push({
            id: entry.id,
            file: entry.file,
            outName,
            error: err instanceof Error ? err.message : 'Watermarking failed.',
          });
        }
        setResults([...out]);
      }

      const succeeded = out.filter((item) => Boolean(item.blob)).length;
      if (succeeded > 0) {
        trackToolUsage({
          toolId: 'batch-watermark-pdf',
          category: 'pdf',
          filesCount: succeeded,
          bytesIn: totalIn,
          bytesOut: totalOut,
        });
      }
      if (succeeded === 0 && totalStampedPages === 0 && out.length > 0) {
        setError('None of the queued PDFs could be watermarked. Check the errors below.');
      }
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch watermarking failed.');
    } finally {
      setBusy(false);
      setCurrentLabel('');
    }
  };

  const completed = results.filter((r) => Boolean(r.blob));
  const totalPagesStamped = completed.reduce((s, r) => s + (r.stampedPages || 0), 0);
  const totalOutBytes = completed.reduce((s, r) => s + (r.outputSize || 0), 0);
  const totalInCompleted = completed.reduce((s, r) => s + r.file.size, 0);

  const handleDownloadAllZip = async () => {
    if (completed.length === 0) return;
    if (completed.length === 1 && completed[0].blob) {
      downloadBlob(completed[0].blob, completed[0].outName);
      return;
    }
    const zip = await zipFiles(
      completed.map((item) => ({
        name: item.outName,
        blob: item.blob!,
      }))
    );
    downloadBlob(zip, 'watermarked-pdfs.zip');
  };

  // Preview sizing math (maps PDF points roughly onto the 320px preview sheet width)
  const previewPageW = previewPage?.width || 595;
  const previewPageH = previewPage?.height || 842;
  const previewWidthPx = 300;
  const ptToPreviewPx = previewWidthPx / previewPageW;
  const previewFontPx = Math.max(7, fontSize * ptToPreviewPx);
  const previewMarginPx = Math.max(4, margin * ptToPreviewPx);
  const fontSpec = FONT_CSS_MAP[font];

  const renderPreviewStamp = (key?: string | number) => {
    if (mode === 'image') {
      if (!wmImageUrl) {
        return (
          <span
            key={key}
            className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 border border-dashed border-slate-300 px-2 py-1 rounded"
            style={{ opacity: Math.max(0.35, opacity), transform: `rotate(${-angle}deg)` }}
          >
            Logo Preview
          </span>
        );
      }
      return (
        <img
          key={key}
          src={wmImageUrl}
          alt="Watermark preview"
          className="block max-w-none select-none pointer-events-none"
          style={{
            width: `${wmImageScalePct}%`,
            opacity,
            transform: `rotate(${-angle}deg)`,
          }}
        />
      );
    }

    return (
      <span
        key={key}
        className="whitespace-nowrap select-none pointer-events-none leading-none"
        style={{
          color,
          opacity,
          fontSize: `${previewFontPx}px`,
          fontFamily: fontSpec.family,
          fontWeight: fontSpec.weight,
          transform: `rotate(${-angle}deg)`,
        }}
      >
        {text.trim() || 'CONFIDENTIAL'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Step 1: Upload PDFs */}
      <FileUploadZone
        accept="application/pdf,.pdf"
        multiple
        label={files.length ? 'Add more PDFs to batch watermark' : 'Upload one or multiple PDFs to watermark'}
        hint="Stamp custom text or logo images across multiple PDFs and pages right in your browser"
        onFiles={addPdfFiles}
      />

      {/* Queued PDFs */}
      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#475569] dark:text-slate-300 tabular-nums">
              Queued PDFs ({files.length}) · {totalQueuedPages} pages · {formatBytes(totalQueuedBytes)}
            </span>
            <button
              type="button"
              onClick={handleClearPdfs}
              className="font-medium text-slate-500 hover:text-rose-600"
            >
              Clear all
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40">
            {files.map((entry, idx) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                  idx === previewIdx ? 'bg-blue-50/70 dark:bg-blue-950/30' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setPreviewIdx(idx)}
                  className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                >
                  <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                  <span className="font-medium text-[#111827] dark:text-white truncate">{entry.file.name}</span>
                  <span className="text-[11px] text-[#64748B] shrink-0 tabular-nums">
                    {entry.pageCount || '?'}p · {formatBytes(entry.file.size)}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => removePdf(entry.id)}
                  className="text-slate-400 hover:text-rose-600 disabled:opacity-40"
                  aria-label={`Remove ${entry.file.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Editor + Live Preview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Mode Tabs */}
          <div className="inline-flex rounded-xl bg-[#F1F5F9] dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                mode === 'text'
                  ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <Type className="w-3.5 h-3.5" /> Text Watermark
            </button>
            <button
              type="button"
              onClick={() => setMode('image')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                mode === 'image'
                  ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" /> Image / Logo Watermark
            </button>
          </div>

          {mode === 'text' ? (
            <div className="space-y-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4">
              <label className="block text-sm">
                <span className="block font-medium mb-1">Watermark text</span>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="CONFIDENTIAL"
                  maxLength={80}
                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm"
                />
              </label>

              <div className="flex flex-wrap gap-1.5">
                {TEXT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setText(preset)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      text === preset
                        ? 'border-[var(--brand-accent,#2563EB)] bg-blue-50 dark:bg-blue-950/40 text-[var(--brand-accent,#2563EB)]'
                        : 'border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-sm">
                  <span className="block font-medium mb-1">Font style</span>
                  <select
                    value={font}
                    onChange={(e) => setFont(e.target.value as WatermarkFontKey)}
                    className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                  >
                    <option value="helvetica-bold">Helvetica Bold (Sans)</option>
                    <option value="helvetica">Helvetica Regular (Sans)</option>
                    <option value="times-bold">Times Bold (Serif)</option>
                    <option value="courier-bold">Courier Bold (Mono)</option>
                  </select>
                </label>

                <label className="text-sm">
                  <span className="block font-medium mb-1 tabular-nums">Font size ({fontSize} pt)</span>
                  <input
                    type="range"
                    min={12}
                    max={120}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-full accent-blue-600 mt-2.5"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium">Color</span>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-8 w-12 rounded border border-[#E2E8F0] dark:border-slate-700 cursor-pointer"
                />
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setColor(swatch)}
                      aria-label={`Set color ${swatch}`}
                      className={`h-6 w-6 rounded-full border ${
                        color.toUpperCase() === swatch
                          ? 'ring-2 ring-offset-1 ring-blue-500 border-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                      style={{ backgroundColor: swatch }}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4">
              {!wmImageFile ? (
                <FileUploadZone
                  accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
                  label="Upload watermark image or logo"
                  hint="Transparent PNG works best for logos, seals, and signatures"
                  onFiles={handleWatermarkImage}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/40 p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-12 w-12 rounded border border-slate-200 dark:border-slate-700 checkerboard flex items-center justify-center overflow-hidden shrink-0">
                      <img src={wmImageUrl} alt={wmImageFile.name} className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">{wmImageFile.name}</p>
                      <p className="text-[11px] text-[#64748B] tabular-nums">{formatBytes(wmImageFile.size)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearWatermarkImage}
                    className="text-xs font-medium text-slate-500 hover:text-rose-600"
                  >
                    Change image
                  </button>
                </div>
              )}

              <label className="block text-sm">
                <span className="block font-medium mb-1 tabular-nums">
                  Image width ({wmImageScalePct}% of page width)
                </span>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={wmImageScalePct}
                  onChange={(e) => setWmImageScalePct(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </label>
            </div>
          )}

          {/* Placement, Opacity, Rotation & Pages */}
          <div className="space-y-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-sm">
                <span className="block font-medium mb-1 tabular-nums">Opacity ({Math.round(opacity * 100)}%)</span>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={Math.round(opacity * 100)}
                  onChange={(e) => setOpacity(Number(e.target.value) / 100)}
                  className="w-full accent-blue-600"
                />
              </label>

              <div className="text-sm space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium tabular-nums">Rotation ({angle}°)</span>
                  <div className="flex gap-1">
                    {[-45, 0, 45].map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAngle(a)}
                        className="rounded border border-[#E2E8F0] dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-mono hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {a}°
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="range"
                  min={-90}
                  max={90}
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start pt-1">
              <div>
                <span className="block text-sm font-medium mb-2">Position</span>
                <div className="flex items-start gap-2.5">
                  <div className="grid grid-cols-3 gap-1 w-32 shrink-0">
                    {POSITION_GRID.map((cell) => {
                      const active = position === cell.id;
                      return (
                        <button
                          key={cell.id}
                          type="button"
                          onClick={() => setPosition(cell.id)}
                          aria-label={`Position ${cell.id}`}
                          className={`h-8 rounded-md border text-[10px] font-mono font-semibold transition-colors ${
                            active
                              ? 'border-[var(--brand-accent,#2563EB)] bg-[var(--brand-accent,#2563EB)] text-white'
                              : 'border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/50 text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {cell.label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPosition('tile')}
                    className={`flex-1 inline-flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-3 text-[11px] font-semibold transition-colors ${
                      position === 'tile'
                        ? 'border-[var(--brand-accent,#2563EB)] bg-[var(--brand-accent,#2563EB)] text-white'
                        : 'border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/50 text-[#475569] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Grid3X3 className="w-4 h-4" />
                    Tile Repeat
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {position === 'tile' ? (
                  <label className="block text-sm">
                    <span className="block font-medium mb-1 tabular-nums">Tile spacing ({tileSpacing} pt)</span>
                    <input
                      type="range"
                      min={30}
                      max={260}
                      value={tileSpacing}
                      onChange={(e) => setTileSpacing(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </label>
                ) : (
                  <label className="block text-sm">
                    <span className="block font-medium mb-1 tabular-nums">Edge margin ({margin} pt)</span>
                    <input
                      type="range"
                      min={0}
                      max={120}
                      value={margin}
                      onChange={(e) => setMargin(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </label>
                )}

                <label className="block text-sm">
                  <span className="block font-medium mb-1">Apply to pages</span>
                  <select
                    value={pageScope}
                    onChange={(e) => setPageScope(e.target.value as WatermarkPageScope)}
                    className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                  >
                    <option value="all">All pages</option>
                    <option value="first">First page only</option>
                    <option value="last">Last page only</option>
                    <option value="odd">Odd pages (1, 3, 5...)</option>
                    <option value="even">Even pages (2, 4, 6...)</option>
                    <option value="range">Custom page range</option>
                  </select>
                </label>

                {pageScope === 'range' && (
                  <input
                    type="text"
                    value={pageRange}
                    onChange={(e) => setPageRange(e.target.value)}
                    placeholder="e.g. 1-3, 5, 8"
                    className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono text-xs"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview Column */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
            <span className="font-semibold text-[#111827] dark:text-white">Live Page Preview</span>
            <span>
              {activePreviewFile
                ? `Page 1 of ${activePreviewFile.name}`
                : 'Sample A4 page'}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F1F5F9] dark:bg-slate-900/70 p-5">
            <div
              className="relative w-full max-w-[300px] overflow-hidden rounded border border-slate-300 dark:border-slate-700 bg-white shadow-sm"
              style={{ aspectRatio: `${previewPageW} / ${previewPageH}` }}
            >
              {loadingPreview ? (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading preview...
                </div>
              ) : previewPage ? (
                <img
                  src={previewPage.dataUrl}
                  alt="PDF page 1 preview"
                  className="absolute inset-0 h-full w-full object-contain bg-white"
                />
              ) : (
                <div className="absolute inset-0 p-6 flex flex-col gap-2.5 bg-white">
                  <div className="h-3 w-2/3 rounded bg-slate-200" />
                  <div className="h-2 w-full rounded bg-slate-100 mt-2" />
                  <div className="h-2 w-5/6 rounded bg-slate-100" />
                  <div className="h-2 w-full rounded bg-slate-100" />
                  <div className="h-2 w-3/4 rounded bg-slate-100" />
                  <div className="h-2 w-full rounded bg-slate-100 mt-3" />
                  <div className="h-2 w-4/5 rounded bg-slate-100" />
                  <div className="h-2 w-full rounded bg-slate-100" />
                </div>
              )}

              {/* Watermark Overlay */}
              {position === 'tile' ? (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  <div className="grid grid-cols-3 grid-rows-4 h-[130%] w-[130%] -ml-[15%] -mt-[15%] items-center justify-items-center">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <div key={i} className={`flex items-center justify-center ${Math.floor(i / 3) % 2 === 1 ? 'translate-x-5' : ''}`}>
                        {renderPreviewStamp(i)}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div
                  className={`pointer-events-none absolute inset-0 flex overflow-hidden ${getFlexAlignment(position)}`}
                  style={{ padding: `${previewMarginPx}px` }}
                >
                  {renderPreviewStamp('single')}
                </div>
              )}
            </div>

            {files.length > 1 && (
              <div className="mt-3 flex items-center gap-2 text-xs">
                <span className="text-[#64748B]">Preview file:</span>
                <select
                  value={previewIdx}
                  onChange={(e) => setPreviewIdx(Number(e.target.value))}
                  className="max-w-[200px] truncate rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
                >
                  {files.map((f, idx) => (
                    <option key={f.id} value={idx}>
                      {idx + 1}. {f.file.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress */}
      {busy && (
        <div className="space-y-1.5">
          <div className="flex justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
            <span className="truncate">Stamping {currentLabel || 'PDFs...'}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-[var(--brand-accent,#2563EB)] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleRun}
          disabled={busy || files.length === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {busy
            ? `Watermarking (${progress}%)...`
            : files.length <= 1
              ? 'Apply Watermark to PDF'
              : `Apply Watermark to ${files.length} PDFs`}
        </button>

        {completed.length > 1 && !busy && (
          <button
            type="button"
            onClick={handleDownloadAllZip}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-3 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <FileArchive className="w-4 h-4" /> Download All as ZIP
          </button>
        )}
      </div>

      {/* Results Summary & Per-file Downloads */}
      {results.length > 0 && !busy && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-base font-bold text-[#111827] dark:text-white">
                  Watermarked {completed.length} of {results.length} PDF{results.length === 1 ? '' : 's'}
                </h3>
                <p className="text-xs text-[#475569] dark:text-slate-300 tabular-nums mt-0.5">
                  {totalPagesStamped} page{totalPagesStamped === 1 ? '' : 's'} stamped · {formatBytes(totalInCompleted)} → {formatBytes(totalOutBytes)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {completed.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadAllZip}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95"
                >
                  {completed.length > 1 ? <FileArchive className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                  {completed.length > 1 ? 'Download All as ZIP' : 'Download PDF'}
                </button>
              )}
              <button
                type="button"
                onClick={handleClearPdfs}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Start Over
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {results.map((item) => (
              <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#111827] dark:text-white truncate">{item.outName}</p>
                  {item.error ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400 mt-0.5">{item.error}</p>
                  ) : (
                    <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums mt-0.5">
                      {item.stampedPages}/{item.totalPages} pages stamped · {formatBytes(item.file.size)} → {formatBytes(item.outputSize || 0)}
                    </p>
                  )}
                </div>
                {item.blob && (
                  <button
                    type="button"
                    onClick={() => downloadBlob(item.blob!, item.outName)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" /> Save
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
