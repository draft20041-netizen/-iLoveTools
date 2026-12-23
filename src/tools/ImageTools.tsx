import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Download,
  FileArchive,
  FlipHorizontal2,
  FlipVertical2,
  Loader2,
  Lock,
  RotateCcw,
  RotateCw,
  Unlock,
} from 'lucide-react';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { FileUploadZone } from '../components/FileUploadZone';
import { PhotoAdjustmentsPanel } from '../components/PhotoAdjustmentsPanel';
import { useApp } from '../context/AppContext';
import { calcReductionPercent, copyText, downloadBlob, formatBytes, stripExt } from '../utils/format';
import {
  buildCanvasFilterString,
  DEFAULT_IMAGE_FILTERS,
  generateFaviconPack,
  hasActiveImageFilters,
  loadImageElement,
  processImage,
  removeBackgroundColor,
  rgbToHex,
  rgbToHsl,
  supportsAvifEncoding,
  zipFiles,
} from '../utils/imageUtils';
import type { ImageFilterOptions, OutputImageFormat, ProcessedImageResult } from '../utils/imageUtils';

// 1. Batch Image Compressor / Converter / Metadata Remover / Screenshot Compressor
function BatchImageTool({
  toolId,
  defaultFormat,
  accept = 'image/*',
  isMetadataStrip = false,
  isScreenshot = false,
  lockedFormat = false,
}: {
  toolId: string;
  defaultFormat?: OutputImageFormat;
  accept?: string;
  isMetadataStrip?: boolean;
  isScreenshot?: boolean;
  lockedFormat?: boolean;
}) {
  const { trackToolUsage, sendFilesToTool } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<OutputImageFormat>(defaultFormat || 'image/webp');
  const [quality, setQuality] = useState(isMetadataStrip ? 92 : isScreenshot ? 76 : 78);
  const [maxWidth, setMaxWidth] = useState<number>(isScreenshot ? 1440 : 0);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [filters, setFilters] = useState<Required<ImageFilterOptions>>({ ...DEFAULT_IMAGE_FILTERS });
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Array<{ file: File; beforeUrl: string; origWidth: number; origHeight: number; out: ProcessedImageResult }>>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [error, setError] = useState('');
  const avifOk = supportsAvifEncoding();

  useEffect(() => {
    return () => {
      results.forEach((r) => {
        URL.revokeObjectURL(r.beforeUrl);
        URL.revokeObjectURL(r.out.dataUrl);
      });
    };
  }, [results]);

  const handleRun = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const processed: Array<{ file: File; beforeUrl: string; origWidth: number; origHeight: number; out: ProcessedImageResult }> = [];
      for (const f of files) {
        const { img, url: beforeUrl } = await loadImageElement(f);
        let width: number | undefined;
        let height: number | undefined;
        if (maxWidth > 0 && img.naturalWidth > maxWidth) {
          width = maxWidth;
          height = Math.round((img.naturalHeight / img.naturalWidth) * maxWidth);
        }
        const chosenFormat = isMetadataStrip
          ? (f.type === 'image/png' ? 'image/png' : f.type === 'image/webp' ? 'image/webp' : 'image/jpeg')
          : format;
        const out = await processImage(f, {
          format: chosenFormat,
          quality: quality / 100,
          width,
          height,
          backgroundColor: chosenFormat === 'image/jpeg' ? bgColor : undefined,
          filters: !isMetadataStrip && hasActiveImageFilters(filters) ? filters : undefined,
        });
        processed.push({ file: f, beforeUrl, origWidth: img.naturalWidth, origHeight: img.naturalHeight, out });
      }
      setResults(processed);
      setSelectedIdx(0);
      const totalIn = processed.reduce((s, x) => s + x.out.originalSize, 0);
      const totalOut = processed.reduce((s, x) => s + x.out.outputSize, 0);
      trackToolUsage({ toolId, category: 'image', filesCount: processed.length, bytesIn: totalIn, bytesOut: totalOut });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image processing failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadAll = async () => {
    const zip = await zipFiles(
      results.map((r) => ({ name: `${stripExt(r.file.name)}.${r.out.ext}`, blob: r.out.blob }))
    );
    downloadBlob(zip, `${toolId}-results.zip`);
  };

  const totalIn = results.reduce((s, r) => s + r.out.originalSize, 0);
  const totalOut = results.reduce((s, r) => s + r.out.outputSize, 0);
  const totalSaved = calcReductionPercent(totalIn, totalOut);

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept={accept}
        multiple
        label={files.length ? 'Add more images' : 'Upload images to process'}
        hint="Supports JPG, PNG, WebP, and browser-supported formats"
        onFiles={(incoming) => {
          setResults([]);
          setFiles((prev) => [...prev, ...incoming]);
        }}
      />

      {files.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {!isMetadataStrip && !lockedFormat && (
              <label className="text-sm">
                <span className="block font-medium mb-1">Output format</span>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as OutputImageFormat)}
                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                >
                  <option value="image/webp">WebP</option>
                  <option value="image/jpeg">JPG</option>
                  <option value="image/png">PNG (lossless)</option>
                  {avifOk && <option value="image/avif">AVIF</option>}
                </select>
              </label>
            )}
            {format !== 'image/png' && (
              <label className="text-sm">
                <span className="block font-medium mb-1">Quality ({quality}%)</span>
                <input type="range" min={20} max={98} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-blue-600 mt-2" />
              </label>
            )}
            {!isMetadataStrip && (
              <label className="text-sm">
                <span className="block font-medium mb-1">Max width (0 = keep original)</span>
                <input type="number" min={0} max={8000} value={maxWidth} onChange={(e) => setMaxWidth(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 tabular-nums" />
              </label>
            )}
            {format === 'image/jpeg' && (
              <label className="text-sm">
                <span className="block font-medium mb-1">JPG background fill</span>
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-10 w-24 rounded border border-[#E2E8F0] dark:border-slate-700 cursor-pointer" />
              </label>
            )}
          </div>

          {!isMetadataStrip && (
            <PhotoAdjustmentsPanel filters={filters} onChange={setFilters} collapsible compact />
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRun}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {busy ? 'Processing...' : isMetadataStrip ? `Strip Metadata (${files.length})` : `Process ${files.length} Image${files.length > 1 ? 's' : ''}`}
            </button>
            <button type="button" onClick={() => { setFiles([]); setResults([]); }} className="text-sm text-slate-500 hover:text-rose-600 px-2">Clear all</button>
          </div>
        </>
      )}

      {error && <p className="text-sm text-rose-600">{error}</p>}

      {results.length > 0 && (() => {
        const activeResult = results[selectedIdx] || results[0];
        const activeSaved = calcReductionPercent(activeResult.out.originalSize, activeResult.out.outputSize);
        const outputFiles = results.map(
          (r) => new File([r.out.blob], `${stripExt(r.file.name)}.${r.out.ext}`, { type: r.out.blob.type || 'image/png' })
        );
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
              <div className="text-sm tabular-nums">
                <strong className="text-[#111827] dark:text-white">{results.length} image(s) ready</strong>
                <span className="ml-3 text-[#475569] dark:text-slate-300">
                  {formatBytes(totalIn)} → {formatBytes(totalOut)}{' '}
                  <strong className={totalSaved >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600'}>
                    ({totalSaved > 0 ? `-${totalSaved}%` : totalSaved < 0 ? `+${Math.abs(totalSaved)}%` : '0%'})
                  </strong>
                </span>
              </div>
              {results.length > 1 && (
                <button type="button" onClick={handleDownloadAll} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white">
                  <FileArchive className="w-4 h-4" /> Download ZIP
                </button>
              )}
            </div>

            {results.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-[#64748B] dark:text-slate-400">Preview comparison:</span>
                {results.map((r, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedIdx(i)}
                    className={`rounded-md px-2.5 py-1 max-w-[180px] truncate transition-colors ${
                      i === selectedIdx
                        ? 'bg-[var(--brand-accent,#2563EB)] text-white font-semibold'
                        : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300'
                    }`}
                  >
                    {r.file.name}
                  </button>
                ))}
              </div>
            )}

            <BeforeAfterSlider
              beforeSrc={activeResult.beforeUrl}
              afterSrc={activeResult.out.dataUrl}
              beforeLabel="Original"
              afterLabel="Processed"
              beforeMeta={`${activeResult.origWidth}×${activeResult.origHeight} · ${formatBytes(activeResult.out.originalSize)}`}
              afterMeta={`${activeResult.out.width}×${activeResult.out.height} · ${formatBytes(activeResult.out.outputSize)}`}
              badgeText={activeSaved > 0 ? `-${activeSaved}% smaller` : activeSaved < 0 ? `+${Math.abs(activeSaved)}%` : 'Same size'}
            />

            <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
              {results.map((r, i) => {
                const saved = calcReductionPercent(r.out.originalSize, r.out.outputSize);
                return (
                  <div key={i} className="flex flex-wrap items-center gap-4 p-3.5 bg-white dark:bg-slate-900">
                    <img src={r.out.dataUrl} alt={r.file.name} loading="lazy" decoding="async" width={48} height={48} className="h-12 w-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#111827] dark:text-white truncate">{stripExt(r.file.name)}.{r.out.ext}</p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                        {r.out.width}×{r.out.height} · {formatBytes(r.out.originalSize)} → {formatBytes(r.out.outputSize)} ({saved > 0 ? `-${saved}%` : saved < 0 ? `+${Math.abs(saved)}%` : '0%'})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBlob(r.out.blob, `${stripExt(r.file.name)}.${r.out.ext}`)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Workflow Chaining */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-4 py-3 text-xs">
              <span className="font-semibold text-[#475569] dark:text-slate-300 mr-1">Continue with result:</span>
              {[
                { label: 'Resize Image', path: '/image/image-resizer' },
                { label: 'Add Watermark', path: '/image/image-watermark' },
                { label: 'Remove Background', path: '/image/background-remover' },
                { label: 'JPG to PDF', path: '/pdf/jpg-to-pdf' },
              ]
                .filter((opt) => !opt.path.endsWith(`/${toolId}`))
                .map((opt) => (
                  <button
                    key={opt.path}
                    type="button"
                    onClick={() => sendFilesToTool(opt.path, outputFiles)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-medium text-[#111827] dark:text-slate-200 hover:border-blue-400 hover:text-[var(--brand-accent,#2563EB)] transition-colors"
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

// 2. Image Resizer (Single & Batch)
interface QueuedImage {
  file: File;
  w: number;
  h: number;
  url: string;
}

function ImageResizerTool() {
  const { trackToolUsage } = useApp();
  const [items, setItems] = useState<QueuedImage[]>([]);
  const [resizeMode, setResizeMode] = useState<'dimensions' | 'percent'>('dimensions');
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [scalePct, setScalePct] = useState(50);
  const [locked, setLocked] = useState(true);
  const [format, setFormat] = useState<OutputImageFormat>('image/png');
  const [quality, setQuality] = useState(88);
  const [filters, setFilters] = useState<Required<ImageFilterOptions>>({ ...DEFAULT_IMAGE_FILTERS });
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<Array<{ file: File; out: ProcessedImageResult }>>([]);

  const itemsRef = useRef<QueuedImage[]>([]);
  const resultsRef = useRef<Array<{ file: File; out: ProcessedImageResult }>>([]);
  itemsRef.current = items;
  resultsRef.current = results;

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url));
      resultsRef.current.forEach((r) => URL.revokeObjectURL(r.out.dataUrl));
    };
  }, []);

  const clearResults = () => {
    setResults((prev) => {
      prev.forEach((r) => URL.revokeObjectURL(r.out.dataUrl));
      return [];
    });
  };

  const clearItems = () => {
    setItems((prev) => {
      prev.forEach((it) => URL.revokeObjectURL(it.url));
      return [];
    });
    clearResults();
  };

  const removeItem = (idx: number) => {
    setItems((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== idx);
    });
    clearResults();
  };

  const onFiles = async (incoming: File[]) => {
    const loaded: QueuedImage[] = [];
    for (const f of incoming) {
      const { img, url } = await loadImageElement(f);
      loaded.push({ file: f, w: img.naturalWidth, h: img.naturalHeight, url });
    }
    clearResults();
    setItems((prev) => {
      const next = [...prev, ...loaded];
      if (prev.length === 0 && loaded[0]) {
        setWidth(loaded[0].w);
        setHeight(loaded[0].h);
      }
      return next;
    });
  };

  const first = items[0] || null;

  const setPct = (pct: number) => {
    setScalePct(pct);
    if (first && resizeMode === 'dimensions') {
      setWidth(Math.max(1, Math.round((first.w * pct) / 100)));
      setHeight(Math.max(1, Math.round((first.h * pct) / 100)));
    }
  };

  const handleRun = async () => {
    if (items.length === 0) return;
    setBusy(true);
    setProgress(0);
    clearResults();
    try {
      const processed: Array<{ file: File; out: ProcessedImageResult }> = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        let targetW = width;
        let targetH = height;
        if (resizeMode === 'percent') {
          targetW = Math.max(1, Math.round((it.w * scalePct) / 100));
          targetH = Math.max(1, Math.round((it.h * scalePct) / 100));
        } else if (items.length > 1 && locked) {
          // Keep each image's own aspect ratio when batch resizing with aspect lock
          targetW = width;
          targetH = Math.max(1, Math.round((width / it.w) * it.h));
        }
        const res = await processImage(it.file, {
          format,
          quality: quality / 100,
          width: targetW,
          height: targetH,
          filters: hasActiveImageFilters(filters) ? filters : undefined,
        });
        processed.push({ file: it.file, out: res });
        setProgress(Math.round(((i + 1) / items.length) * 100));
      }
      setResults(processed);
      const totalIn = processed.reduce((s, r) => s + r.out.originalSize, 0);
      const totalOut = processed.reduce((s, r) => s + r.out.outputSize, 0);
      trackToolUsage({ toolId: 'image-resizer', category: 'image', filesCount: processed.length, bytesIn: totalIn, bytesOut: totalOut });
      if (processed.length === 1) {
        const single = processed[0];
        downloadBlob(single.out.blob, `${stripExt(single.file.name)}_${single.out.width}x${single.out.height}.${single.out.ext}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadAll = async () => {
    const zip = await zipFiles(
      results.map((r) => ({
        name: `${stripExt(r.file.name)}_${r.out.width}x${r.out.height}.${r.out.ext}`,
        blob: r.out.blob,
      }))
    );
    downloadBlob(zip, 'resized-images.zip');
  };

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept="image/*"
        multiple
        label={items.length ? 'Add more images to resize' : 'Upload one or multiple images to resize'}
        hint="Resize individually or process an entire batch at once with ZIP download"
        onFiles={onFiles}
      />

      {items.length > 0 && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-4 space-y-3">
              {items.length === 1 && first ? (
                <div className="flex items-center justify-center min-h-[240px]">
                  <img
                    src={first.url}
                    alt="Preview"
                    style={{ filter: buildCanvasFilterString(filters) }}
                    className="max-h-[280px] rounded object-contain"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{items.length} images queued</span>
                    <button type="button" onClick={clearItems} className="text-slate-500 hover:text-rose-600">Clear all</button>
                  </div>
                  <div className="max-h-[260px] overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-700 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900">
                    {items.map((it, idx) => (
                      <div key={`${it.file.name}-${idx}`} className="flex items-center gap-3 p-2.5 text-xs">
                        <img src={it.url} alt={it.file.name} loading="lazy" decoding="async" width={40} height={40} className="h-10 w-10 rounded object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{it.file.name}</p>
                          <p className="text-[11px] font-mono text-[#64748B]">{it.w} × {it.h} px · {formatBytes(it.file.size)}</p>
                        </div>
                        <button type="button" onClick={() => removeItem(idx)} className="text-slate-400 hover:text-rose-600 px-1.5">×</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex gap-2">
                {(['dimensions', 'percent'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setResizeMode(m)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                      resizeMode === m
                        ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]'
                        : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {m === 'dimensions' ? 'Exact / Width (px)' : 'Scale Percentage (%)'}
                  </button>
                ))}
              </div>

              {resizeMode === 'dimensions' ? (
                <>
                  {items.length > 1 && locked && (
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      With aspect lock on, each image is resized to <strong>{width}px</strong> wide keeping its own proportions.
                    </p>
                  )}
                  <div className="flex items-end gap-3">
                    <label className="flex-1 text-sm">
                      <span className="block font-medium mb-1">Width (px)</span>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={width}
                        onChange={(e) => {
                          const nextW = Math.max(1, Number(e.target.value) || 1);
                          setWidth(nextW);
                          if (locked && first) setHeight(Math.max(1, Math.round((nextW / first.w) * first.h)));
                        }}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 tabular-nums"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setLocked((l) => !l)}
                      className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      aria-label="Toggle aspect ratio lock"
                      title={locked ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
                    >
                      {locked ? <Lock className="w-4 h-4 text-blue-600" /> : <Unlock className="w-4 h-4 text-slate-400" />}
                    </button>
                    <label className="flex-1 text-sm">
                      <span className="block font-medium mb-1">Height (px)</span>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={height}
                        disabled={items.length > 1 && locked}
                        onChange={(e) => {
                          const nextH = Math.max(1, Number(e.target.value) || 1);
                          setHeight(nextH);
                          if (locked && first) setWidth(Math.max(1, Math.round((nextH / first.h) * first.w)));
                        }}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 tabular-nums disabled:opacity-50"
                      />
                    </label>
                  </div>
                </>
              ) : (
                <label className="block text-sm">
                  <span className="block font-medium mb-1">Scale to {scalePct}% of original size</span>
                  <input type="range" min={10} max={250} value={scalePct} onChange={(e) => setScalePct(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
              )}

              <div className="flex flex-wrap gap-2">
                {[25, 50, 75, 100, 150, 200].map((pct) => (
                  <button key={pct} type="button" onClick={() => setPct(pct)} className="rounded-md border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1 text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800">
                    {pct}%
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm">
                  <span className="block font-medium mb-1">Format</span>
                  <select value={format} onChange={(e) => setFormat(e.target.value as OutputImageFormat)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                    <option value="image/png">PNG</option>
                    <option value="image/jpeg">JPG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </label>
                {format !== 'image/png' && (
                  <label className="text-sm">
                    <span className="block font-medium mb-1">Quality ({quality}%)</span>
                    <input type="range" min={30} max={98} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-blue-600 mt-2" />
                  </label>
                )}
              </div>

              <PhotoAdjustmentsPanel filters={filters} onChange={setFilters} collapsible compact />

              {busy && (
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-[var(--brand-accent,#2563EB)]" style={{ width: `${progress}%` }} />
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button type="button" onClick={handleRun} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  {busy ? `Resizing (${progress}%)` : items.length === 1 ? 'Resize & Download' : `Resize ${items.length} Images`}
                </button>
                {results.length > 1 && (
                  <button type="button" onClick={handleDownloadAll} className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold">
                    <FileArchive className="w-4 h-4" /> Download All ZIP
                  </button>
                )}
                {items.length === 1 && (
                  <button type="button" onClick={clearItems} className="text-sm text-slate-500 hover:text-rose-600 px-2">Change</button>
                )}
              </div>
            </div>
          </div>

          {results.length > 0 && items[0] && (
            <BeforeAfterSlider
              beforeSrc={items[0].url}
              afterSrc={results[0].out.dataUrl}
              beforeLabel="Original"
              afterLabel="Resized"
              beforeMeta={`${items[0].w}×${items[0].h} · ${formatBytes(results[0].out.originalSize)}`}
              afterMeta={`${results[0].out.width}×${results[0].out.height} · ${formatBytes(results[0].out.outputSize)}`}
            />
          )}

          {results.length > 1 && (
            <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {results.map((r, idx) => (
                <div key={`${r.file.name}-${idx}`} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{r.file.name}</p>
                    <p className="text-[#64748B] font-mono tabular-nums">
                      {r.out.width} × {r.out.height} px · {formatBytes(r.out.originalSize)} → {formatBytes(r.out.outputSize)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(r.out.blob, `${stripExt(r.file.name)}_${r.out.width}x${r.out.height}.${r.out.ext}`)}
                    className="font-semibold text-[var(--brand-accent,#2563EB)] hover:underline shrink-0"
                  >
                    Save
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// 3. Image Cropper
function ImageCropperTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [orig, setOrig] = useState<{ w: number; h: number; url: string } | null>(null);
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(100);
  const [cropH, setCropH] = useState(100);
  const [format, setFormat] = useState<OutputImageFormat>('image/png');
  const [filters, setFilters] = useState<Required<ImageFilterOptions>>({ ...DEFAULT_IMAGE_FILTERS });

  const onFile = async (f: File) => {
    const { img, url } = await loadImageElement(f);
    setFile(f);
    setOrig({ w: img.naturalWidth, h: img.naturalHeight, url });
    setCropX(0);
    setCropY(0);
    setCropW(img.naturalWidth);
    setCropH(img.naturalHeight);
  };

  const applyRatio = (rw: number, rh: number) => {
    if (!orig) return;
    const maxW = orig.w;
    const maxH = orig.h;
    let w = maxW;
    let h = Math.round((w * rh) / rw);
    if (h > maxH) {
      h = maxH;
      w = Math.round((h * rw) / rh);
    }
    setCropW(w);
    setCropH(h);
    setCropX(Math.round((maxW - w) / 2));
    setCropY(Math.round((maxH - h) / 2));
  };

  const handleCrop = async () => {
    if (!file) return;
    const res = await processImage(file, {
      format,
      crop: { x: cropX, y: cropY, w: cropW, h: cropH },
      filters: hasActiveImageFilters(filters) ? filters : undefined,
    });
    downloadBlob(res.blob, `${stripExt(file.name)}_cropped.${res.ext}`);
    trackToolUsage({ toolId: 'image-cropper', category: 'image', filesCount: 1, bytesIn: file.size, bytesOut: res.outputSize });
  };

  return (
    <div className="space-y-6">
      {!file || !orig ? (
        <FileUploadZone accept="image/*" label="Upload an image to crop" onFiles={([f]) => onFile(f)} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="relative rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-slate-900/5 dark:bg-slate-950 p-3 flex items-center justify-center overflow-hidden">
            <div className="relative inline-block">
              <img src={orig.url} alt="Crop source" style={{ filter: buildCanvasFilterString(filters) }} className="max-h-[360px] w-auto block" />
              <div
                className="pointer-events-none absolute border-2 border-blue-500 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]"
                style={{
                  left: `${(cropX / orig.w) * 100}%`,
                  top: `${(cropY / orig.h) * 100}%`,
                  width: `${(cropW / orig.w) * 100}%`,
                  height: `${(cropH / orig.h) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[[1, 1, '1:1'], [4, 3, '4:3'], [16, 9, '16:9'], [3, 4, '3:4']].map(([rw, rh, label]) => (
                <button key={String(label)} type="button" onClick={() => applyRatio(Number(rw), Number(rh))} className="rounded-md border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800">
                  {label}
                </button>
              ))}
              <button type="button" onClick={() => { setCropX(0); setCropY(0); setCropW(orig.w); setCropH(orig.h); }} className="rounded-md border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-medium">Reset</button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label>
                <span className="block font-medium mb-1">X offset ({cropX}px)</span>
                <input type="range" min={0} max={Math.max(0, orig.w - cropW)} value={cropX} onChange={(e) => setCropX(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
              <label>
                <span className="block font-medium mb-1">Y offset ({cropY}px)</span>
                <input type="range" min={0} max={Math.max(0, orig.h - cropH)} value={cropY} onChange={(e) => setCropY(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
              <label>
                <span className="block font-medium mb-1">Width ({cropW}px)</span>
                <input type="range" min={10} max={orig.w - cropX} value={cropW} onChange={(e) => setCropW(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
              <label>
                <span className="block font-medium mb-1">Height ({cropH}px)</span>
                <input type="range" min={10} max={orig.h - cropY} value={cropH} onChange={(e) => setCropH(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
            </div>

            <label className="block text-sm">
              <span className="block font-medium mb-1">Output format</span>
              <select value={format} onChange={(e) => setFormat(e.target.value as OutputImageFormat)} className="w-40 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </label>

            <PhotoAdjustmentsPanel filters={filters} onChange={setFilters} collapsible compact />

            <div className="flex gap-3 pt-1">
              <button type="button" onClick={handleCrop} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white">
                <Download className="w-4 h-4" /> Crop &amp; Download
              </button>
              <button type="button" onClick={() => { setFile(null); setOrig(null); }} className="text-sm text-slate-500 hover:text-rose-600 px-2">Change</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 4. Rotate & Flip Image (Single & Batch)
function RotateFlipTool({ mode }: { mode: 'rotate' | 'flip' }) {
  const { trackToolUsage } = useApp();
  const [items, setItems] = useState<Array<{ file: File; url: string }>>([]);
  const [deg, setDeg] = useState(mode === 'rotate' ? 90 : 0);
  const [flipH, setFlipH] = useState(mode === 'flip');
  const [flipV, setFlipV] = useState(false);
  const [filters, setFilters] = useState<Required<ImageFilterOptions>>({ ...DEFAULT_IMAGE_FILTERS });
  const [busy, setBusy] = useState(false);

  const itemsRef = useRef<Array<{ file: File; url: string }>>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url));
    };
  }, []);

  const removeItem = (idx: number) => {
    setItems((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const clearItems = () => {
    setItems((prev) => {
      prev.forEach((it) => URL.revokeObjectURL(it.url));
      return [];
    });
  };

  const onFiles = async (incoming: File[]) => {
    const loaded: Array<{ file: File; url: string }> = [];
    for (const f of incoming) {
      const { url } = await loadImageElement(f);
      loaded.push({ file: f, url });
    }
    setItems((prev) => [...prev, ...loaded]);
  };

  const handleDownload = async () => {
    if (items.length === 0) return;
    setBusy(true);
    try {
      const outputs: Array<{ name: string; blob: Blob }> = [];
      let totalIn = 0;
      let totalOut = 0;
      for (const it of items) {
        const res = await processImage(it.file, {
          rotateDeg: deg,
          flipH,
          flipV,
          filters: hasActiveImageFilters(filters) ? filters : undefined,
        });
        outputs.push({ name: `${stripExt(it.file.name)}_${mode}.${res.ext}`, blob: res.blob });
        totalIn += it.file.size;
        totalOut += res.outputSize;
      }
      if (outputs.length === 1) {
        downloadBlob(outputs[0].blob, outputs[0].name);
      } else {
        const zip = await zipFiles(outputs);
        downloadBlob(zip, `${mode}d-images.zip`);
      }
      trackToolUsage({
        toolId: mode === 'rotate' ? 'image-rotator' : 'image-flipper',
        category: 'image',
        filesCount: items.length,
        bytesIn: totalIn,
        bytesOut: totalOut,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept="image/*"
        multiple
        label={items.length ? `Add more images to ${mode}` : `Upload one or multiple images to ${mode}`}
        hint="Apply the exact same rotation or flip to all selected images at once"
        onFiles={onFiles}
      />

      {items.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setDeg((d) => (d - 90 + 360) % 360)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-medium"><RotateCcw className="w-4 h-4" /> -90°</button>
            <button type="button" onClick={() => setDeg((d) => (d + 90) % 360)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-medium"><RotateCw className="w-4 h-4" /> +90°</button>
            <button type="button" onClick={() => setFlipH((v) => !v)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${flipH ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300' : 'border-[#E2E8F0] dark:border-slate-700'}`}><FlipHorizontal2 className="w-4 h-4" /> Flip horizontal</button>
            <button type="button" onClick={() => setFlipV((v) => !v)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${flipV ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300' : 'border-[#E2E8F0] dark:border-slate-700'}`}><FlipVertical2 className="w-4 h-4" /> Flip vertical</button>
          </div>
          {mode === 'rotate' && (
            <label className="block max-w-xs text-sm">
              <span className="block font-medium mb-1">Custom angle ({deg}°)</span>
              <input type="range" min={0} max={359} value={deg} onChange={(e) => setDeg(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-5">
            {items.map((it, idx) => (
              <div key={`${it.file.name}-${idx}`} className="relative rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-2 flex flex-col items-center overflow-hidden">
                <img
                  src={it.url}
                  alt={it.file.name}
                  loading="lazy"
                  decoding="async"
                  style={{
                    transform: `rotate(${deg}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
                    filter: buildCanvasFilterString(filters),
                  }}
                  className="h-32 w-full object-contain transition-transform duration-150"
                />
                <span className="mt-2 w-full truncate text-center text-[11px] text-[#64748B]">{it.file.name}</span>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="absolute right-1.5 top-1.5 rounded bg-white/90 dark:bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-500 hover:text-rose-600"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
          <PhotoAdjustmentsPanel filters={filters} onChange={setFilters} collapsible compact />
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={handleDownload} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : items.length > 1 ? <FileArchive className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              {busy ? 'Processing...' : items.length > 1 ? `Download All ${items.length} as ZIP` : 'Download Image'}
            </button>
            <button type="button" onClick={clearItems} className="text-sm text-slate-500 hover:text-rose-600 px-2">Clear all</button>
          </div>
        </>
      )}
    </div>
  );
}

// 5. Favicon Generator
function FaviconGeneratorTool() {
  const { trackToolUsage } = useApp();
  const [previews, setPreviews] = useState<Array<{ size: number; name: string; dataUrl: string }>>([]);
  const [zipBlob, setZipBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);

  const htmlSnippet = `<link rel="icon" type="image/x-icon" href="/favicon.ico" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />`;

  const onFile = async (f: File) => {
    const out = await generateFaviconPack(f);
    setPreviews(out.previews);
    setZipBlob(out.zipBlob);
    trackToolUsage({ toolId: 'favicon-generator', category: 'image', filesCount: 1, bytesIn: f.size, bytesOut: out.zipBlob.size });
  };

  return (
    <div className="space-y-6">
      <FileUploadZone accept="image/*" label="Upload your logo or square icon" hint="Generates 16, 32, 48, 180, 192, and 512px PNGs + favicon.ico + manifest" onFiles={([f]) => onFile(f)} />
      {previews.length > 0 && zipBlob && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white">Generated icon previews</h3>
            <button type="button" onClick={() => downloadBlob(zipBlob, 'favicon-pack.zip')} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white">
              <Download className="w-4 h-4" /> Download Favicon Pack (.zip)
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
            {previews.map((p) => (
              <div key={p.size} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 p-3 text-center checkerboard">
                <div className="flex h-16 items-center justify-center">
                  <img src={p.dataUrl} alt={p.name} loading="lazy" decoding="async" className="max-h-14 max-w-14 object-contain" />
                </div>
                <span className="mt-2 block text-[11px] font-mono bg-white/90 dark:bg-slate-900/90 rounded px-1 py-0.5 tabular-nums">{p.size}×{p.size}</span>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#475569] dark:text-slate-300">HTML head tags</span>
              <button
                type="button"
                onClick={async () => {
                  if (await copyText(htmlSnippet)) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-accent,#2563EB)]"
              >
                <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied' : 'Copy snippet'}
              </button>
            </div>
            <pre className="text-xs font-mono overflow-x-auto text-[#111827] dark:text-slate-300">{htmlSnippet}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

// 6. Passport Photo Resizer
const PASSPORT_PRESETS = [
  { id: 'us', label: 'US Passport (2 × 2 in)', w: 600, h: 600 },
  { id: 'uk', label: 'UK / EU / Schengen (35 × 45 mm)', w: 413, h: 531 },
  { id: 'ca', label: 'Canada (50 × 70 mm)', w: 591, h: 827 },
  { id: 'in', label: 'India (51 × 51 mm)', w: 602, h: 602 },
];

function PassportPhotoTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [orig, setOrig] = useState<{ w: number; h: number; url: string } | null>(null);
  const [presetId, setPresetId] = useState('us');
  const [yOffset, setYOffset] = useState(20);

  const preset = PASSPORT_PRESETS.find((p) => p.id === presetId) || PASSPORT_PRESETS[0];

  const onFile = async (f: File) => {
    const { img, url } = await loadImageElement(f);
    setFile(f);
    setOrig({ w: img.naturalWidth, h: img.naturalHeight, url });
  };

  const handleDownload = async () => {
    if (!file || !orig) return;
    const targetRatio = preset.w / preset.h;
    const srcRatio = orig.w / orig.h;
    let cw = orig.w;
    let ch = orig.h;
    let cx = 0;
    let cy = 0;
    if (srcRatio > targetRatio) {
      cw = orig.h * targetRatio;
      cx = (orig.w - cw) / 2;
    } else {
      ch = orig.w / targetRatio;
      cy = ((orig.h - ch) * yOffset) / 100;
    }
    const res = await processImage(file, {
      format: 'image/jpeg',
      quality: 0.94,
      width: preset.w,
      height: preset.h,
      crop: { x: cx, y: cy, w: cw, h: ch },
      backgroundColor: '#FFFFFF',
    });
    downloadBlob(res.blob, `passport-${preset.id}-${preset.w}x${preset.h}.jpg`);
    trackToolUsage({ toolId: 'passport-photo-resizer', category: 'image', filesCount: 1, bytesIn: file.size, bytesOut: res.outputSize });
  };

  return (
    <div className="space-y-6">
      {!file || !orig ? (
        <FileUploadZone accept="image/*" label="Upload a front-facing portrait photo" hint="Exports 300 DPI JPEG sized to official standards" onFiles={([f]) => onFile(f)} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="flex flex-col items-center rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-6">
            <div className="overflow-hidden border border-slate-300 bg-white shadow-xs" style={{ aspectRatio: `${preset.w} / ${preset.h}`, width: '210px' }}>
              <img src={orig.url} alt="Passport preview" className="h-full w-full object-cover" style={{ objectPosition: `50% ${yOffset}%` }} />
            </div>
            <span className="mt-3 text-xs font-mono text-[#64748B] tabular-nums">{preset.w} × {preset.h} px (300 DPI)</span>
          </div>
          <div className="space-y-4">
            <label className="block text-sm">
              <span className="block font-medium mb-1">Country specification</span>
              <select value={presetId} onChange={(e) => setPresetId(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                {PASSPORT_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="block font-medium mb-1">Vertical framing ({yOffset}%)</span>
              <input type="range" min={0} max={100} value={yOffset} onChange={(e) => setYOffset(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={handleDownload} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white">
                <Download className="w-4 h-4" /> Download 300 DPI Photo
              </button>
              <button type="button" onClick={() => { setFile(null); setOrig(null); }} className="text-sm text-slate-500 hover:text-rose-600 px-2">Change</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 7. Background Remover (real chroma / edge flood-fill)
function BackgroundRemoverTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [origUrl, setOrigUrl] = useState('');
  const [targetRgb, setTargetRgb] = useState<[number, number, number]>([255, 255, 255]);
  const [tolerance, setTolerance] = useState(18);
  const [edgeSoftness, setEdgeSoftness] = useState(12);
  const [mode, setMode] = useState<'edge' | 'global'>('edge');
  const [previewUrl, setPreviewUrl] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (origUrl) URL.revokeObjectURL(origUrl);
    };
  }, [origUrl]);

  const onFile = async (f: File) => {
    setFile(f);
    // Sample top-left pixel as default background color
    const { img, url } = await loadImageElement(f);
    setOrigUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
      const px = ctx.getImageData(0, 0, 1, 1).data;
      setTargetRgb([px[0], px[1], px[2]]);
    }
  };

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    setBusy(true);
    removeBackgroundColor(file, { targetRgb, tolerance, edgeSoftness, mode })
      .then((res) => {
        if (cancelled) {
          URL.revokeObjectURL(res.dataUrl);
          return;
        }
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return res.dataUrl;
        });
        setOutputBlob(res.blob);
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [file, targetRgb, tolerance, edgeSoftness, mode]);

  const hex = rgbToHex(targetRgb[0], targetRgb[1], targetRgb[2]);

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="image/*" label="Upload an image to remove its background" hint="Works best on logos, signatures, and studio photos with solid backgrounds" onFiles={([f]) => onFile(f)} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <label className="text-sm">
              <span className="block font-medium mb-1">Background color ({hex})</span>
              <input
                type="color"
                value={hex}
                onChange={(e) => {
                  const v = e.target.value;
                  setTargetRgb([parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)]);
                }}
                className="h-10 w-24 rounded border border-[#E2E8F0] dark:border-slate-700 cursor-pointer"
              />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Mode</span>
              <select value={mode} onChange={(e) => setMode(e.target.value as 'edge' | 'global')} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                <option value="edge">Edge flood-fill (safer)</option>
                <option value="global">Global color removal</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Tolerance ({tolerance}%)</span>
              <input type="range" min={2} max={60} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Edge softness ({edgeSoftness}%)</span>
              <input type="range" min={0} max={40} value={edgeSoftness} onChange={(e) => setEdgeSoftness(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
          </div>

          <div className="relative">
            {busy && <Loader2 className="absolute top-12 right-3 z-20 w-5 h-5 animate-spin text-blue-600" />}
            {origUrl && previewUrl ? (
              <BeforeAfterSlider
                beforeSrc={origUrl}
                afterSrc={previewUrl}
                beforeLabel="Original"
                afterLabel="Transparent"
                beforeMeta={formatBytes(file.size)}
                afterMeta={outputBlob ? formatBytes(outputBlob.size) : undefined}
                checkerboard
              />
            ) : (
              <div className="relative rounded-xl border border-[#E2E8F0] dark:border-slate-800 checkerboard p-6 flex items-center justify-center min-h-[280px]">
                {previewUrl && <img src={previewUrl} alt="Cutout preview" className="max-h-[340px] object-contain" />}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              disabled={!outputBlob}
              onClick={() => {
                if (!outputBlob) return;
                downloadBlob(outputBlob, `${stripExt(file.name)}_transparent.png`);
                trackToolUsage({ toolId: 'background-remover', category: 'image', filesCount: 1, bytesIn: file.size, bytesOut: outputBlob.size });
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> Download Transparent PNG
            </button>
            <button type="button" onClick={() => { setFile(null); setOrigUrl(''); setPreviewUrl(''); setOutputBlob(null); }} className="text-sm text-slate-500 hover:text-rose-600 px-2">Change</button>
          </div>
        </>
      )}
    </div>
  );
}

// 8. Image Color Picker
function ImageColorPickerTool() {
  const { trackToolUsage } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [current, setCurrent] = useState<{ hex: string; rgb: string; hsl: string } | null>(null);
  const [swatches, setSwatches] = useState<string[]>([]);

  const onFile = async (f: File) => {
    setFile(f);
    const { img, url } = await loadImageElement(f);
    setTimeout(() => {
      const c = canvasRef.current;
      if (!c) return;
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      ctx?.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      trackToolUsage({ toolId: 'image-color-picker', category: 'image', filesCount: 1, bytesIn: f.size, bytesOut: 0 });
    }, 30);
  };

  const handlePick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * c.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * c.height);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const d = ctx.getImageData(x, y, 1, 1).data;
    const hex = rgbToHex(d[0], d[1], d[2]);
    const [h, s, l] = rgbToHsl(d[0], d[1], d[2]);
    setCurrent({ hex, rgb: `rgb(${d[0]}, ${d[1]}, ${d[2]})`, hsl: `hsl(${h}, ${s}%, ${l}%)` });
    setSwatches((prev) => (prev.includes(hex) ? prev : [hex, ...prev].slice(0, 10)));
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="image/*" label="Upload an image to sample colors" hint="Click any pixel on the image to copy HEX, RGB, or HSL" onFiles={([f]) => onFile(f)} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-6 items-start">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-3 flex items-center justify-center overflow-hidden">
            <canvas ref={canvasRef} onClick={handlePick} className="max-w-full max-h-[420px] cursor-crosshair rounded" />
          </div>
          <div className="space-y-4">
            {current ? (
              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 p-4 space-y-3">
                <div className="h-16 rounded-lg border border-slate-200 dark:border-slate-700" style={{ backgroundColor: current.hex }} />
                {[current.hex, current.rgb, current.hsl].map((val) => (
                  <button key={val} type="button" onClick={() => copyText(val)} className="flex w-full items-center justify-between rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-mono hover:bg-slate-50 dark:hover:bg-slate-800">
                    <span>{val}</span>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#64748B] dark:text-slate-400">Click anywhere on the image to inspect its color.</p>
            )}
            {swatches.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[#64748B] mb-2">Picked palette</p>
                <div className="flex flex-wrap gap-2">
                  {swatches.map((hex) => (
                    <button key={hex} type="button" onClick={() => copyText(hex)} title={`Copy ${hex}`} className="h-8 w-8 rounded-md border border-slate-300 dark:border-slate-600" style={{ backgroundColor: hex }} />
                  ))}
                </div>
              </div>
            )}
            <button type="button" onClick={() => { setFile(null); setCurrent(null); setSwatches([]); }} className="text-xs font-medium text-slate-500 hover:text-rose-600">Upload another image</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ImageToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'image-compressor':
      return <BatchImageTool toolId="image-compressor" defaultFormat="image/webp" />;
    case 'image-converter':
      return <BatchImageTool toolId="image-converter" defaultFormat="image/png" />;
    case 'jpg-to-png':
      return <BatchImageTool toolId="jpg-to-png" defaultFormat="image/png" accept="image/jpeg,.jpg,.jpeg" lockedFormat />;
    case 'png-to-jpg':
      return <BatchImageTool toolId="png-to-jpg" defaultFormat="image/jpeg" accept="image/png,.png" lockedFormat />;
    case 'webp-to-jpg':
      return <BatchImageTool toolId="webp-to-jpg" defaultFormat="image/jpeg" accept="image/webp,.webp" lockedFormat />;
    case 'jpg-to-webp':
      return <BatchImageTool toolId="jpg-to-webp" defaultFormat="image/webp" accept="image/jpeg,.jpg,.jpeg" lockedFormat />;
    case 'png-to-webp':
      return <BatchImageTool toolId="png-to-webp" defaultFormat="image/webp" accept="image/png,.png" lockedFormat />;
    case 'image-metadata-remover':
      return <BatchImageTool toolId="image-metadata-remover" isMetadataStrip />;
    case 'screenshot-compressor':
      return <BatchImageTool toolId="screenshot-compressor" defaultFormat="image/webp" isScreenshot />;
    case 'image-resizer':
      return <ImageResizerTool />;
    case 'image-cropper':
      return <ImageCropperTool />;
    case 'image-rotator':
      return <RotateFlipTool mode="rotate" />;
    case 'image-flipper':
      return <RotateFlipTool mode="flip" />;
    case 'favicon-generator':
      return <FaviconGeneratorTool />;
    case 'passport-photo-resizer':
      return <PassportPhotoTool />;
    case 'background-remover':
      return <BackgroundRemoverTool />;
    case 'image-color-picker':
      return <ImageColorPickerTool />;
    default:
      return null;
  }
}
