import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  FileArchive,
  FileText,
  Loader2,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { FileUploadZone } from '../components/FileUploadZone';
import { useApp } from '../context/AppContext';
import { calcReductionPercent, copyText, downloadBlob, formatBytes, parsePageRange, stripExt } from '../utils/format';
import {
  addPageNumbersToPdf,
  addWatermarkToPdf,
  compressPdf,
  createZipFromImages,
  cropPdf,
  extractPdfPages,
  extractPdfText,
  getPdfPageCount,
  imagesToPdf,
  mergePdfs,
  organizePdf,
  readPdfMetadata,
  renderPdfThumbnails,
  renderPdfToImages,
  repairPdf,
  splitPdfToZip,
  updatePdfMetadata,
} from '../utils/pdfUtils';
import type { PdfMetadataInfo, PdfThumbnail, RenderedPdfImage } from '../utils/pdfUtils';

function ResultBox({
  title,
  originalSize,
  outputSize,
  note,
  onDownload,
  downloadLabel,
  onReset,
}: {
  title: string;
  originalSize?: number;
  outputSize?: number;
  note?: string;
  onDownload: () => void;
  downloadLabel: string;
  onReset: () => void;
}) {
  const reduction =
    typeof originalSize === 'number' && typeof outputSize === 'number' && originalSize > 0
      ? calcReductionPercent(originalSize, outputSize)
      : null;

  return (
    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-6">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-lg font-semibold text-[#111827] dark:text-white">{title}</h3>
          {note && <p className="mt-1 text-sm text-[#475569] dark:text-slate-300">{note}</p>}
          {(typeof originalSize === 'number' || typeof outputSize === 'number') && (
            <div className="mt-4 flex flex-wrap gap-6 text-sm tabular-nums">
              {typeof originalSize === 'number' && (
                <div>
                  <span className="block text-xs text-[#64748B] dark:text-slate-400">Original size</span>
                  <span className="font-mono font-semibold text-[#111827] dark:text-white">{formatBytes(originalSize)}</span>
                </div>
              )}
              {typeof outputSize === 'number' && (
                <div>
                  <span className="block text-xs text-[#64748B] dark:text-slate-400">Output size</span>
                  <span className="font-mono font-semibold text-[#111827] dark:text-white">{formatBytes(outputSize)}</span>
                </div>
              )}
              {reduction !== null && (
                <div>
                  <span className="block text-xs text-[#64748B] dark:text-slate-400">Size change</span>
                  <span
                    className={`font-mono font-semibold ${
                      reduction > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-[#475569] dark:text-slate-300'
                    }`}
                  >
                    {reduction > 0 ? `-${reduction}% saved` : reduction < 0 ? `+${Math.abs(reduction)}% larger` : 'No change'}
                  </span>
                </div>
              )}
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
            >
              <Download className="w-4 h-4" />
              {downloadLabel}
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-[#334155] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Process another file
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// 1. Merge PDF
function MergePdfTool() {
  const { trackToolUsage } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; totalIn: number } | null>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= files.length) return;
    setFiles((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setError('Please upload at least 2 PDF files to merge.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const totalIn = files.reduce((s, f) => s + f.size, 0);
      const blob = await mergePdfs(files);
      setResult({ blob, totalIn });
      trackToolUsage({ toolId: 'merge-pdf', category: 'pdf', filesCount: files.length, bytesIn: totalIn, bytesOut: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDF files.');
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <ResultBox
        title={`Merged ${files.length} PDF files successfully`}
        originalSize={result.totalIn}
        outputSize={result.blob.size}
        downloadLabel="Download Merged PDF"
        onDownload={() => downloadBlob(result.blob, 'merged.pdf')}
        onReset={() => {
          setFiles([]);
          setResult(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept="application/pdf,.pdf"
        multiple
        label={files.length ? 'Add more PDF files' : 'Upload PDF files to merge'}
        hint="Drag rows below to control the final page order"
        onFiles={(incoming) => {
          setError('');
          setFiles((prev) => [...prev, ...incoming.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))]);
        }}
      />

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748B] dark:text-slate-400 px-1">
            <span>{files.length} file(s) selected · {formatBytes(files.reduce((s, f) => s + f.size, 0))}</span>
            <button type="button" onClick={() => setFiles([])} className="hover:text-rose-600">Clear all</button>
          </div>
          <ul className="divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
            {files.map((file, idx) => (
              <li
                key={`${file.name}-${idx}`}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null && dragIdx !== idx) move(dragIdx, idx);
                  setDragIdx(null);
                }}
                className="flex items-center gap-3 bg-white dark:bg-slate-900 px-4 py-3 cursor-move hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50"
              >
                <span className="font-mono text-xs text-[#94A3B8] w-5 tabular-nums">{idx + 1}.</span>
                <FileText className="w-5 h-5 text-rose-500 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#111827] dark:text-white truncate">{file.name}</p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">{formatBytes(file.size)}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => move(idx, idx - 1)} disabled={idx === 0} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30" aria-label="Move up"><ArrowUp className="w-4 h-4" /></button>
                  <button type="button" onClick={() => move(idx, idx + 1)} disabled={idx === files.length - 1} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30" aria-label="Move down"><ArrowDown className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setFiles((p) => p.filter((_, i) => i !== idx))} className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40" aria-label="Remove"><Trash2 className="w-4 h-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      {files.length > 0 && (
        <button
          type="button"
          onClick={handleMerge}
          disabled={busy || files.length < 2}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50 transition-opacity"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {busy ? 'Merging PDFs...' : `Merge ${files.length} PDFs`}
        </button>
      )}
    </div>
  );
}

// 2. Compress PDF
function CompressPdfTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<'low' | 'recommended' | 'high'>('recommended');
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; method: string; originalSize: number; outputSize: number } | null>(null);

  const handleCompress = async () => {
    if (!file) return;
    setBusy(true);
    setProgress(0);
    setError('');
    try {
      const res = await compressPdf(file, level, setProgress);
      setResult(res);
      trackToolUsage({
        toolId: 'compress-pdf',
        category: 'pdf',
        filesCount: 1,
        bytesIn: res.originalSize,
        bytesOut: res.outputSize,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compress PDF.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    return (
      <ResultBox
        title="PDF compression complete"
        note={result.method}
        originalSize={result.originalSize}
        outputSize={result.outputSize}
        downloadLabel="Download Compressed PDF"
        onDownload={() => downloadBlob(result.blob, `${stripExt(file.name)}_compressed.pdf`)}
        onReset={() => {
          setFile(null);
          setResult(null);
          setProgress(0);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone
          accept="application/pdf,.pdf"
          label="Upload a PDF to compress"
          hint="Displays exact original and compressed file sizes before you download"
          onFiles={([f]) => {
            setFile(f);
            setError('');
          }}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/50 p-4">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-6 h-6 text-rose-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#111827] dark:text-white truncate">{file.name}</p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">Original size: {formatBytes(file.size)}</p>
              </div>
            </div>
            <button type="button" onClick={() => setFile(null)} className="text-xs font-medium text-slate-500 hover:text-rose-600">Change</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'low' as const, title: 'Low compression', desc: 'Lossless object-stream cleanup. Keeps selectable text & crisp vectors.' },
              { id: 'recommended' as const, title: 'Recommended', desc: 'Balanced 1.35× raster optimization with 68% JPEG quality.' },
              { id: 'high' as const, title: 'High compression', desc: 'Smallest output size (0.95× scale, 44% JPEG). Best for image-heavy scans.' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLevel(opt.id)}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  level === opt.id
                    ? 'border-[var(--brand-accent,#2563EB)] bg-blue-50/70 dark:bg-blue-950/40'
                    : 'border-[#E2E8F0] dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <p className="text-sm font-semibold text-[#111827] dark:text-white">{opt.title}</p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">{opt.desc}</p>
              </button>
            ))}
          </div>

          {busy && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                <span>Optimizing pages...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-[var(--brand-accent,#2563EB)] transition-all duration-150" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="button"
            onClick={handleCompress}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {busy ? 'Compressing...' : 'Compress PDF'}
          </button>
        </>
      )}
    </div>
  );
}

// 3. Split / Extract / Delete PDF Pages
function SplitExtractDeleteTool({ mode }: { mode: 'split' | 'extract' | 'delete' }) {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [thumbs, setThumbs] = useState<PdfThumbnail[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [rangeInput, setRangeInput] = useState('');
  const [splitMode, setSplitMode] = useState<'range' | 'individual'>('range');
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; filename: string; note: string } | null>(null);

  const onFile = async (f: File) => {
    setFile(f);
    setResult(null);
    setError('');
    setSelected([]);
    setRangeInput('');
    setLoadingThumbs(true);
    try {
      const count = await getPdfPageCount(f);
      setPageCount(count);
      const rendered = await renderPdfThumbnails(f, 36, 160);
      setThumbs(rendered);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF.');
    } finally {
      setLoadingThumbs(false);
    }
  };

  const togglePage = (num: number) => {
    setSelected((prev) => {
      const next = prev.includes(num) ? prev.filter((p) => p !== num) : [...prev, num].sort((a, b) => a - b);
      setRangeInput(next.join(', '));
      return next;
    });
  };

  const handleRun = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    setProgress(0);
    try {
      const parsed = rangeInput.trim() ? parsePageRange(rangeInput, pageCount) : selected;
      const base = stripExt(file.name);

      if (mode === 'split' && splitMode === 'individual') {
        const zip = await splitPdfToZip(file, base, parsed.length ? parsed : undefined, setProgress);
        setResult({ blob: zip, filename: `${base}_split_pages.zip`, note: `Packaged ${parsed.length || pageCount} individual PDF files into a ZIP.` });
        trackToolUsage({ toolId: 'split-pdf', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: zip.size });
      } else if (mode === 'delete') {
        if (parsed.length === 0) throw new Error('Select at least one page to remove.');
        const keep = Array.from({ length: pageCount }, (_, i) => i + 1).filter((n) => !parsed.includes(n));
        if (keep.length === 0) throw new Error('You cannot delete every page of the PDF.');
        const out = await extractPdfPages(file, keep);
        setResult({ blob: out, filename: `${base}_trimmed.pdf`, note: `Removed ${parsed.length} page(s). ${keep.length} page(s) remaining.` });
        trackToolUsage({ toolId: 'delete-pdf-pages', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: out.size });
      } else {
        if (parsed.length === 0) throw new Error('Select pages or enter a page range (e.g., 1-3, 5).');
        const out = await extractPdfPages(file, parsed);
        setResult({
          blob: out,
          filename: `${base}_${mode === 'split' ? 'split' : 'extracted'}.pdf`,
          note: `Extracted ${parsed.length} page(s) into a new PDF.`,
        });
        trackToolUsage({
          toolId: mode === 'split' ? 'split-pdf' : 'extract-pdf-pages',
          category: 'pdf',
          filesCount: 1,
          bytesIn: file.size,
          bytesOut: out.size,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    return (
      <ResultBox
        title="Ready to download"
        note={result.note}
        originalSize={file.size}
        outputSize={result.blob.size}
        downloadLabel={result.filename.endsWith('.zip') ? 'Download ZIP Archive' : 'Download PDF'}
        onDownload={() => downloadBlob(result.blob, result.filename)}
        onReset={() => {
          setFile(null);
          setThumbs([]);
          setResult(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone
          accept="application/pdf,.pdf"
          label={`Upload a PDF to ${mode === 'delete' ? 'remove pages from' : mode === 'extract' ? 'extract pages from' : 'split'}`}
          hint="Live thumbnails let you pick exact pages visually"
          onFiles={([f]) => onFile(f)}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/50 p-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827] dark:text-white truncate">{file.name}</p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">{pageCount} pages · {formatBytes(file.size)}</p>
            </div>
            <button type="button" onClick={() => setFile(null)} className="text-xs font-medium text-slate-500 hover:text-rose-600">Change file</button>
          </div>

          {mode === 'split' && (
            <div className="flex gap-2 p-1 rounded-lg bg-[#F1F5F9] dark:bg-slate-800 w-fit">
              <button
                type="button"
                onClick={() => setSplitMode('range')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${splitMode === 'range' ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs' : 'text-[#64748B] dark:text-slate-400'}`}
              >
                Extract range to single PDF
              </button>
              <button
                type="button"
                onClick={() => setSplitMode('individual')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${splitMode === 'individual' ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs' : 'text-[#64748B] dark:text-slate-400'}`}
              >
                Split into individual PDFs (ZIP)
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#111827] dark:text-slate-200 mb-1.5">
              {mode === 'delete'
                ? 'Pages to delete (click thumbnails or type e.g. 2, 4-6)'
                : splitMode === 'individual' && mode === 'split'
                  ? 'Optional page subset (leave blank to split every page)'
                  : 'Pages to extract (click thumbnails or type e.g. 1-3, 5)'}
            </label>
            <input
              type="text"
              value={rangeInput}
              onChange={(e) => {
                setRangeInput(e.target.value);
                setSelected(parsePageRange(e.target.value, pageCount));
              }}
              placeholder={`e.g. 1-${Math.min(3, pageCount || 3)}`}
              className="w-full max-w-md rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-mono text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {loadingThumbs ? (
            <div className="flex items-center gap-2 text-sm text-[#64748B] dark:text-slate-400 py-6">
              <Loader2 className="w-4 h-4 animate-spin" /> Generating page thumbnails...
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-[420px] overflow-y-auto p-1">
              {thumbs.map((t) => {
                const isSel = selected.includes(t.pageNumber);
                return (
                  <button
                    key={t.pageNumber}
                    type="button"
                    onClick={() => togglePage(t.pageNumber)}
                    className={`rounded-lg border p-1.5 text-center transition-colors ${
                      isSel
                        ? mode === 'delete'
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40'
                          : 'border-[var(--brand-accent,#2563EB)] bg-blue-50 dark:bg-blue-950/40'
                        : 'border-[#E2E8F0] dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <img src={t.dataUrl} alt={`Page ${t.pageNumber}`} className="w-full rounded border border-slate-100 dark:border-slate-800" />
                    <span className={`mt-1 block text-xs font-mono tabular-nums ${isSel ? 'font-semibold text-[#111827] dark:text-white' : 'text-[#64748B] dark:text-slate-400'}`}>
                      Page {t.pageNumber}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {busy && progress > 0 && (
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-[var(--brand-accent,#2563EB)]" style={{ width: `${progress}%` }} />
            </div>
          )}

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="button"
            onClick={handleRun}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'delete'
              ? 'Remove Selected Pages'
              : mode === 'split' && splitMode === 'individual'
                ? 'Split & Download ZIP'
                : 'Extract Selected Pages'}
          </button>
        </>
      )}
    </div>
  );
}

// 4. Organize & Rotate PDF
function OrganizeRotateTool({ toolId }: { toolId: 'organize-pdf' | 'rotate-pdf' }) {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [items, setItems] = useState<Array<PdfThumbnail & { rotation: number }>>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Blob | null>(null);

  const onFile = async (f: File) => {
    setFile(f);
    setResult(null);
    setError('');
    setLoading(true);
    try {
      const thumbs = await renderPdfThumbnails(f, 50, 170);
      setItems(thumbs.map((t) => ({ ...t, rotation: 0 })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PDF.');
    } finally {
      setLoading(false);
    }
  };

  const rotateAll = (delta: number) => {
    setItems((prev) => prev.map((it) => ({ ...it, rotation: (it.rotation + delta + 360) % 360 })));
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const handleSave = async () => {
    if (!file || items.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const blob = await organizePdf(
        file,
        items.map((i) => ({ pageNumber: i.pageNumber, extraRotation: i.rotation }))
      );
      setResult(blob);
      trackToolUsage({ toolId, category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    return (
      <ResultBox
        title="PDF updated successfully"
        originalSize={file.size}
        outputSize={result.size}
        note={`${items.length} page(s) saved in your updated order and orientation.`}
        downloadLabel="Download Updated PDF"
        onDownload={() => downloadBlob(result, `${stripExt(file.name)}_${toolId === 'rotate-pdf' ? 'rotated' : 'organized'}.pdf`)}
        onReset={() => {
          setFile(null);
          setItems([]);
          setResult(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone
          accept="application/pdf,.pdf"
          label={toolId === 'rotate-pdf' ? 'Upload a PDF to rotate' : 'Upload a PDF to organize'}
          hint="Drag thumbnails to reorder, rotate pages individually or all at once"
          onFiles={([f]) => onFile(f)}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => rotateAll(-90)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800">
                <RotateCcw className="w-3.5 h-3.5" /> Rotate all left 90°
              </button>
              <button type="button" onClick={() => rotateAll(90)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800">
                <RotateCw className="w-3.5 h-3.5" /> Rotate all right 90°
              </button>
              <button type="button" onClick={() => rotateAll(180)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800">
                180°
              </button>
            </div>
            <button type="button" onClick={() => setFile(null)} className="text-xs font-medium text-slate-500 hover:text-rose-600">Change PDF</button>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 text-sm text-[#64748B] py-8"><Loader2 className="w-4 h-4 animate-spin" /> Rendering thumbnails...</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 max-h-[500px] overflow-y-auto p-1">
              {items.map((item, idx) => (
                <div
                  key={`${item.pageNumber}-${idx}`}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) move(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/40 p-2 cursor-move"
                >
                  <div className="aspect-[3/4] flex items-center justify-center overflow-hidden rounded bg-white dark:bg-slate-900">
                    <img
                      src={item.dataUrl}
                      alt={`Page ${item.pageNumber}`}
                      style={{ transform: `rotate(${item.rotation}deg)` }}
                      className="max-h-full max-w-full object-contain transition-transform duration-150"
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="font-mono text-[#64748B] dark:text-slate-400 tabular-nums">P.{item.pageNumber}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setItems((p) => p.map((x, i) => (i === idx ? { ...x, rotation: (x.rotation + 90) % 360 } : x)))}
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        aria-label="Rotate page 90 degrees"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                      {toolId === 'organize-pdf' && items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setItems((p) => p.filter((_, i) => i !== idx))}
                          className="p-1 rounded text-slate-400 hover:text-rose-600"
                          aria-label="Delete page"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="button"
            onClick={handleSave}
            disabled={busy || items.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {toolId === 'rotate-pdf' ? 'Save Rotated PDF' : 'Save Organized PDF'}
          </button>
        </>
      )}
    </div>
  );
}

// 5. Add Page Numbers
function AddPageNumbersTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right'>('bottom-center');
  const [format, setFormat] = useState<'number' | 'page-x' | 'x-of-y'>('x-of-y');
  const [startNumber, setStartNumber] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [margin, setMargin] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Blob | null>(null);

  const handleRun = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const blob = await addPageNumbersToPdf(file, { position, format, startNumber, fontSize, margin });
      setResult(blob);
      trackToolUsage({ toolId: 'add-page-numbers', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to stamp page numbers.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    return (
      <ResultBox
        title="Page numbers added"
        originalSize={file.size}
        outputSize={result.size}
        downloadLabel="Download Numbered PDF"
        onDownload={() => downloadBlob(result, `${stripExt(file.name)}_numbered.pdf`)}
        onReset={() => { setFile(null); setResult(null); }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="application/pdf,.pdf" label="Upload a PDF to add page numbers" onFiles={([f]) => setFile(f)} />
      ) : (
        <>
          <div className="flex items-center justify-between text-sm rounded-xl border border-[#E2E8F0] dark:border-slate-800 p-4 bg-[#F8FAFC] dark:bg-slate-800/40">
            <span className="font-medium text-[#111827] dark:text-white truncate">{file.name}</span>
            <button type="button" onClick={() => setFile(null)} className="text-xs text-slate-500 hover:text-rose-600">Change</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="text-sm">
              <span className="block font-medium mb-1">Position</span>
              <select value={position} onChange={(e) => setPosition(e.target.value as typeof position)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                <option value="bottom-center">Bottom center</option>
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
                <option value="top-center">Top center</option>
                <option value="top-right">Top right</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Format</span>
              <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                <option value="x-of-y">Page 1 of N</option>
                <option value="page-x">Page 1</option>
                <option value="number">1</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Start number</span>
              <input type="number" min={1} value={startNumber} onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 tabular-nums" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Font size ({fontSize} pt)</span>
              <input type="range" min={8} max={22} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Edge margin ({margin} pt)</span>
              <input type="range" min={10} max={60} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="button" onClick={handleRun} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Apply Page Numbers
          </button>
        </>
      )}
    </div>
  );
}

// 6. Add Watermark
function AddWatermarkTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('CONFIDENTIAL');
  const [fontSize, setFontSize] = useState(44);
  const [opacity, setOpacity] = useState(0.22);
  const [angle, setAngle] = useState(45);
  const [color, setColor] = useState('#2563EB');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Blob | null>(null);

  const handleRun = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const blob = await addWatermarkToPdf(file, { text, fontSize, opacity, angle, color });
      setResult(blob);
      trackToolUsage({ toolId: 'add-watermark', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply watermark.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    return (
      <ResultBox
        title="Watermark applied to all pages"
        originalSize={file.size}
        outputSize={result.size}
        downloadLabel="Download Watermarked PDF"
        onDownload={() => downloadBlob(result, `${stripExt(file.name)}_watermarked.pdf`)}
        onReset={() => { setFile(null); setResult(null); }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="application/pdf,.pdf" label="Upload a PDF to watermark" onFiles={([f]) => setFile(f)} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-sm sm:col-span-2">
              <span className="block font-medium mb-1">Watermark text</span>
              <input type="text" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Font size ({fontSize} pt)</span>
              <input type="range" min={18} max={96} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Opacity ({Math.round(opacity * 100)}%)</span>
              <input type="range" min={5} max={85} value={Math.round(opacity * 100)} onChange={(e) => setOpacity(Number(e.target.value) / 100)} className="w-full accent-blue-600" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Angle ({angle}°)</span>
              <input type="range" min={-60} max={60} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Color</span>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-24 rounded border border-[#E2E8F0] dark:border-slate-700 cursor-pointer" />
            </label>
          </div>
          <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/40 overflow-hidden">
            <span
              className="font-display font-bold select-none"
              style={{ color, opacity, transform: `rotate(${-angle}deg)`, fontSize: `${Math.min(44, Math.max(18, fontSize * 0.7))}px` }}
            >
              {text || 'WATERMARK'}
            </span>
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="button" onClick={handleRun} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Apply Watermark
          </button>
        </>
      )}
    </div>
  );
}

// 7. Crop PDF
function CropPdfTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [margins, setMargins] = useState({ top: 24, right: 24, bottom: 24, left: 24 });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState('');

  const handleRun = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const blob = await cropPdf(file, margins);
      setResult(blob);
      trackToolUsage({ toolId: 'crop-pdf', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Crop failed.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    return (
      <ResultBox
        title="PDF margins cropped"
        originalSize={file.size}
        outputSize={result.size}
        downloadLabel="Download Cropped PDF"
        onDownload={() => downloadBlob(result, `${stripExt(file.name)}_cropped.pdf`)}
        onReset={() => { setFile(null); setResult(null); }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="application/pdf,.pdf" label="Upload a PDF to crop margins" onFiles={([f]) => setFile(f)} />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
              <label key={side} className="text-sm">
                <span className="block font-medium capitalize mb-1">{side} trim (pt)</span>
                <input
                  type="number"
                  min={0}
                  max={250}
                  value={margins[side]}
                  onChange={(e) => setMargins((m) => ({ ...m, [side]: Math.max(0, Number(e.target.value) || 0) }))}
                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 tabular-nums"
                />
              </label>
            ))}
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="button" onClick={handleRun} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Crop PDF Margins
          </button>
        </>
      )}
    </div>
  );
}

// 8. Repair PDF
function RepairPdfTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState('');

  const handleRepair = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const blob = await repairPdf(file);
      setResult(blob);
      trackToolUsage({ toolId: 'repair-pdf', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to recover PDF structure.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    return (
      <ResultBox
        title="PDF structure rebuilt"
        note="Cross-reference table and page tree re-serialized cleanly."
        originalSize={file.size}
        outputSize={result.size}
        downloadLabel="Download Repaired PDF"
        onDownload={() => downloadBlob(result, `${stripExt(file.name)}_repaired.pdf`)}
        onReset={() => { setFile(null); setResult(null); }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="application/pdf,.pdf" label="Upload a PDF to repair" onFiles={([f]) => setFile(f)} />
      ) : (
        <>
          <p className="text-sm text-[#475569] dark:text-slate-300">Ready to rebuild <strong>{file.name}</strong> ({formatBytes(file.size)}).</p>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button type="button" onClick={handleRepair} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Repair PDF
          </button>
        </>
      )}
    </div>
  );
}

// 9. PDF Metadata Editor
function PdfMetadataTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMetadataInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState('');

  const onFile = async (f: File) => {
    setFile(f);
    setResult(null);
    setError('');
    try {
      setMeta(await readPdfMetadata(f));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF metadata.');
    }
  };

  const handleSave = async () => {
    if (!file || !meta) return;
    setBusy(true);
    try {
      const blob = await updatePdfMetadata(file, meta);
      setResult(blob);
      trackToolUsage({ toolId: 'pdf-metadata-editor', category: 'pdf', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save metadata.');
    } finally {
      setBusy(false);
    }
  };

  if (result && file) {
    return (
      <ResultBox
        title="PDF metadata updated"
        originalSize={file.size}
        outputSize={result.size}
        downloadLabel="Download Updated PDF"
        onDownload={() => downloadBlob(result, `${stripExt(file.name)}_meta.pdf`)}
        onReset={() => { setFile(null); setMeta(null); setResult(null); }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="application/pdf,.pdf" label="Upload a PDF to inspect & edit metadata" onFiles={([f]) => onFile(f)} />
      ) : meta ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(['title', 'author', 'subject', 'keywords', 'creator', 'producer'] as const).map((field) => (
              <label key={field} className="text-sm">
                <span className="block font-medium capitalize mb-1">{field}</span>
                <input
                  type="text"
                  value={meta[field]}
                  onChange={(e) => setMeta((prev) => (prev ? { ...prev, [field]: e.target.value } : prev))}
                  placeholder={field === 'keywords' ? 'comma, separated, tags' : ''}
                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                />
              </label>
            ))}
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={handleSave} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Save Metadata
            </button>
            <button
              type="button"
              onClick={() => setMeta({ ...meta, title: '', author: '', subject: '', keywords: '', creator: '', producer: '' })}
              className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-3 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Clear all fields
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

// 10. PDF to JPG / PNG
function PdfToImageTool({ format }: { format: 'jpeg' | 'png' }) {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [range, setRange] = useState('');
  const [scale, setScale] = useState(1.8);
  const [quality, setQuality] = useState(0.88);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState<RenderedPdfImage[]>([]);
  const [error, setError] = useState('');

  const onFile = async (f: File) => {
    setFile(f);
    setImages([]);
    setError('');
    try {
      setPageCount(await getPdfPageCount(f));
    } catch {
      setError('Could not read page count.');
    }
  };

  const handleConvert = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    setProgress(0);
    try {
      const pages = range.trim() ? parsePageRange(range, pageCount) : undefined;
      const out = await renderPdfToImages(file, stripExt(file.name), { format, quality, scale, pageNumbers: pages }, setProgress);
      setImages(out);
      const bytesOut = out.reduce((s, i) => s + i.size, 0);
      trackToolUsage({
        toolId: format === 'png' ? 'pdf-to-png' : 'pdf-to-jpg',
        category: 'pdf',
        filesCount: out.length,
        bytesIn: file.size,
        bytesOut,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  const downloadZip = async () => {
    if (!file || images.length === 0) return;
    const zip = await createZipFromImages(images);
    downloadBlob(zip, `${stripExt(file.name)}_${format === 'png' ? 'png' : 'jpg'}.zip`);
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone
          accept="application/pdf,.pdf"
          label={`Upload a PDF to convert to ${format.toUpperCase()}`}
          onFiles={([f]) => onFile(f)}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-4">
            <div>
              <p className="text-sm font-semibold text-[#111827] dark:text-white">{file.name}</p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">{pageCount} pages · {formatBytes(file.size)}</p>
            </div>
            <button type="button" onClick={() => { setFile(null); setImages([]); }} className="text-xs font-medium text-slate-500 hover:text-rose-600">Change PDF</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="text-sm">
              <span className="block font-medium mb-1">Pages (optional)</span>
              <input type="text" value={range} onChange={(e) => setRange(e.target.value)} placeholder={`All (1-${pageCount || 1})`} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Resolution scale ({scale}×)</span>
              <select value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                <option value={1}>Standard (1×)</option>
                <option value={1.8}>High (1.8×)</option>
                <option value={2.5}>Print (2.5×)</option>
              </select>
            </label>
            {format === 'jpeg' && (
              <label className="text-sm">
                <span className="block font-medium mb-1">JPG quality ({Math.round(quality * 100)}%)</span>
                <input type="range" min={40} max={98} value={Math.round(quality * 100)} onChange={(e) => setQuality(Number(e.target.value) / 100)} className="w-full accent-blue-600 mt-2" />
              </label>
            )}
          </div>

          {busy && (
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-[var(--brand-accent,#2563EB)]" style={{ width: `${progress}%` }} />
            </div>
          )}

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={handleConvert} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {busy ? `Converting (${progress}%)` : `Convert to ${format === 'png' ? 'PNG' : 'JPG'}`}
            </button>
            {images.length > 0 && (
              <button type="button" onClick={downloadZip} className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-3 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700">
                <FileArchive className="w-4 h-4" /> Download All as ZIP ({images.length})
              </button>
            )}
          </div>

          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pt-2">
              {images.map((img) => (
                <div key={img.pageNumber} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-2">
                  <img src={img.dataUrl} alt={img.filename} className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white" />
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#64748B] tabular-nums">P.{img.pageNumber} · {formatBytes(img.size, 0)}</span>
                    <button type="button" onClick={() => downloadBlob(img.blob, img.filename)} className="font-semibold text-[var(--brand-accent,#2563EB)] hover:underline">Save</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// 11. Images to PDF (JPG / PNG / WebP)
function ImagesToPdfTool({ toolId, accept }: { toolId: string; accept: string }) {
  const { trackToolUsage } = useApp();
  const [files, setFiles] = useState<Array<{ file: File; preview: string }>>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [margin, setMargin] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Blob | null>(null);

  useEffect(() => {
    return () => {
      files.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, [files]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= files.length) return;
    setFiles((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const handleBuild = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const rawFiles = files.map((f) => f.file);
      const blob = await imagesToPdf(rawFiles, { pageSize, orientation, margin });
      setResult(blob);
      const bytesIn = rawFiles.reduce((s, f) => s + f.size, 0);
      trackToolUsage({ toolId, category: 'pdf', filesCount: rawFiles.length, bytesIn, bytesOut: blob.size });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <ResultBox
        title={`Converted ${files.length} image(s) to PDF`}
        originalSize={files.reduce((s, f) => s + f.file.size, 0)}
        outputSize={result.size}
        downloadLabel="Download PDF"
        onDownload={() => downloadBlob(result, 'images.pdf')}
        onReset={() => {
          setFiles([]);
          setResult(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept={accept}
        multiple
        label={files.length ? 'Add more images' : 'Upload images to convert to PDF'}
        hint="Reorder images, adjust page size, orientation, and margins"
        onFiles={(incoming) => {
          setFiles((prev) => [...prev, ...incoming.map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
        }}
      />

      {files.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="text-sm">
              <span className="block font-medium mb-1">Page size</span>
              <select value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter</option>
                <option value="fit">Fit to image size</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Orientation</span>
              <select value={orientation} onChange={(e) => setOrientation(e.target.value as typeof orientation)} disabled={pageSize === 'fit'} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 disabled:opacity-50">
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Margin ({margin} pt)</span>
              <input type="range" min={0} max={72} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full accent-blue-600 mt-2" />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {files.map((item, idx) => (
              <div key={`${item.file.name}-${idx}`} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 p-2 bg-[#F8FAFC] dark:bg-slate-800/40">
                <div className="aspect-square overflow-hidden rounded bg-white dark:bg-slate-900 flex items-center justify-center">
                  <img src={item.preview} alt={item.file.name} className="max-h-full max-w-full object-contain" />
                </div>
                <p className="mt-1.5 text-[11px] truncate text-[#334155] dark:text-slate-300">{item.file.name}</p>
                <div className="mt-1 flex items-center justify-between">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(idx, idx - 1)} disabled={idx === 0} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30" aria-label="Move left"><ArrowUp className="w-3 h-3 -rotate-90" /></button>
                    <button type="button" onClick={() => move(idx, idx + 1)} disabled={idx === files.length - 1} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30" aria-label="Move right"><ArrowDown className="w-3 h-3 -rotate-90" /></button>
                  </div>
                  <button type="button" onClick={() => setFiles((p) => p.filter((_, i) => i !== idx))} className="p-1 text-slate-400 hover:text-rose-600" aria-label="Remove"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <button type="button" onClick={handleBuild} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} Convert to PDF
          </button>
        </>
      )}
    </div>
  );
}

// 12. PDF to Text
function PdfToTextTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (f: File) => {
    setFile(f);
    setBusy(true);
    setError('');
    try {
      const out = await extractPdfText(f);
      setText(out.fullText);
      trackToolUsage({ toolId: 'pdf-to-text', category: 'pdf', filesCount: 1, bytesIn: f.size, bytesOut: out.fullText.length });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to extract text.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {!file ? (
        <FileUploadZone accept="application/pdf,.pdf" label="Upload a PDF to extract plain text" onFiles={([f]) => handleFile(f)} />
      ) : busy ? (
        <div className="flex items-center gap-2 py-8 text-sm text-[#64748B]"><Loader2 className="w-4 h-4 animate-spin" /> Extracting text from PDF...</div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-[#111827] dark:text-white">{file.name}</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (await copyText(text)) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied' : 'Copy text'}
              </button>
              <button
                type="button"
                onClick={() => downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${stripExt(file.name)}.txt`)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-3 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                <Download className="w-3.5 h-3.5" /> Download .txt
              </button>
              <button type="button" onClick={() => { setFile(null); setText(''); }} className="text-xs font-medium text-slate-500 hover:text-rose-600 px-2">New file</button>
            </div>
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <textarea
            readOnly
            value={text || 'No selectable embedded text was found (this PDF may be a scanned image).'}
            rows={14}
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-4 font-mono text-xs leading-relaxed text-[#111827] dark:text-slate-200 focus:outline-none"
          />
        </>
      )}
    </div>
  );
}

export function PdfToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'merge-pdf':
      return <MergePdfTool />;
    case 'compress-pdf':
      return <CompressPdfTool />;
    case 'split-pdf':
      return <SplitExtractDeleteTool mode="split" />;
    case 'extract-pdf-pages':
      return <SplitExtractDeleteTool mode="extract" />;
    case 'delete-pdf-pages':
      return <SplitExtractDeleteTool mode="delete" />;
    case 'organize-pdf':
      return <OrganizeRotateTool toolId="organize-pdf" />;
    case 'rotate-pdf':
      return <OrganizeRotateTool toolId="rotate-pdf" />;
    case 'add-page-numbers':
      return <AddPageNumbersTool />;
    case 'add-watermark':
      return <AddWatermarkTool />;
    case 'crop-pdf':
      return <CropPdfTool />;
    case 'repair-pdf':
      return <RepairPdfTool />;
    case 'pdf-metadata-editor':
      return <PdfMetadataTool />;
    case 'pdf-to-jpg':
      return <PdfToImageTool format="jpeg" />;
    case 'pdf-to-png':
      return <PdfToImageTool format="png" />;
    case 'jpg-to-pdf':
      return <ImagesToPdfTool toolId="jpg-to-pdf" accept="image/jpeg,.jpg,.jpeg" />;
    case 'png-to-pdf':
      return <ImagesToPdfTool toolId="png-to-pdf" accept="image/png,.png" />;
    case 'webp-to-pdf':
      return <ImagesToPdfTool toolId="webp-to-pdf" accept="image/webp,.webp" />;
    case 'pdf-to-text':
      return <PdfToTextTool />;
    default:
      return null;
  }
}
