import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, FileArchive, Loader2, Pause, Play, RotateCcw } from 'lucide-react';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { FileUploadZone } from '../components/FileUploadZone';
import { PhotoAdjustmentsPanel } from '../components/PhotoAdjustmentsPanel';
import { useApp } from '../context/AppContext';
import { copyText, downloadBlob, formatBytes, stripExt } from '../utils/format';
import {
  applyVignetteOverlay,
  buildCanvasFilterString,
  DEFAULT_IMAGE_FILTERS,
  loadImageElement,
  processImage,
  zipFiles,
  type ImageFilterOptions,
  type OutputImageFormat,
} from '../utils/imageUtils';

export const EXTRA_TOOL_IDS = new Set([
  'image-watermark',
  'image-filters',
  'markdown-to-html',
  'text-diff-checker',
  'sort-lines',
  'csv-to-json',
  'json-to-csv',
  'regex-tester',
  'jwt-decoder',
  'number-base-converter',
  'loan-calculator',
  'bmi-calculator',
  'tip-calculator',
  'stopwatch-timer',
]);

/* ---------- 1. IMAGE WATERMARK ---------- */
function ImageWatermarkTool() {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [text, setText] = useState('© iLoveTools');
  const [fontSize, setFontSize] = useState(42);
  const [opacity, setOpacity] = useState(0.5);
  const [color, setColor] = useState('#ffffff');
  const [angle, setAngle] = useState(-20);
  const [position, setPosition] = useState<'center' | 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'tile'>('bottom-right');
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [origUrl, setOrigUrl] = useState('');
  const [afterUrl, setAfterUrl] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) {
      setImgEl(null);
      setOrigUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return '';
      });
      setAfterUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setOrigUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    const img = new Image();
    img.onload = () => setImgEl(img);
    img.src = url;
  }, [file]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imgEl, 0, 0);

    if (text.trim()) {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      const pad = Math.max(24, fontSize * 0.8);

      const drawAt = (x: number, y: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((angle * Math.PI) / 180);
        ctx.fillText(text, 0, 0);
        ctx.restore();
      };

      if (position === 'tile') {
        const stepX = Math.max(180, ctx.measureText(text).width + 120);
        const stepY = Math.max(120, fontSize * 3.5);
        for (let y = stepY / 2; y < canvas.height + stepY; y += stepY) {
          for (let x = stepX / 2; x < canvas.width + stepX; x += stepX) {
            drawAt(x, y);
          }
        }
      } else if (position === 'center') {
        drawAt(canvas.width / 2, canvas.height / 2);
      } else if (position === 'top-left') {
        ctx.textAlign = 'left';
        drawAt(pad, pad);
      } else if (position === 'top-right') {
        ctx.textAlign = 'right';
        drawAt(canvas.width - pad, pad);
      } else if (position === 'bottom-left') {
        ctx.textAlign = 'left';
        drawAt(pad, canvas.height - pad);
      } else {
        ctx.textAlign = 'right';
        drawAt(canvas.width - pad, canvas.height - pad);
      }
      ctx.restore();
    }
    setAfterUrl(canvas.toDataURL('image/png'));
  }, [imgEl, text, fontSize, opacity, color, angle, position]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !file) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png';
        const base = file.name.replace(/\.[^.]+$/, '');
        downloadBlob(blob, `${base}-watermarked.${ext}`);
        trackToolUsage({ toolId: 'image-watermark', category: 'image', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
      },
      format,
      0.92
    );
  };

  return (
    <div className="space-y-6">
      <FileUploadZone accept="image/*" onFiles={(files) => setFile(files[0] || null)} label="Upload an image to watermark" />
      <canvas ref={canvasRef} className="hidden" />
      {imgEl && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <label className="sm:col-span-2 lg:col-span-1">
              <span className="block font-medium mb-1">Watermark Text</span>
              <input type="text" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" />
            </label>
            <label>
              <span className="block font-medium mb-1">Position</span>
              <select value={position} onChange={(e) => setPosition(e.target.value as typeof position)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-right">Top Right</option>
                <option value="top-left">Top Left</option>
                <option value="center">Center</option>
                <option value="tile">Tiled Pattern</option>
              </select>
            </label>
            <label>
              <span className="block font-medium mb-1">Output Format</span>
              <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </label>
            <label>
              <span className="block font-medium mb-1">Font Size ({fontSize}px)</span>
              <input type="range" min={14} max={180} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
            <label>
              <span className="block font-medium mb-1">Opacity ({Math.round(opacity * 100)}%)</span>
              <input type="range" min={0.1} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-blue-600" />
            </label>
            <div className="flex gap-3 items-end">
              <label className="flex-1">
                <span className="block font-medium mb-1">Angle ({angle}°)</span>
                <input type="range" min={-90} max={90} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-blue-600" />
              </label>
              <label className="shrink-0">
                <span className="block font-medium mb-1">Color</span>
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-12 rounded border border-[#E2E8F0] dark:border-slate-700 cursor-pointer" />
              </label>
            </div>
          </div>

          {origUrl && afterUrl && (
            <BeforeAfterSlider
              beforeSrc={origUrl}
              afterSrc={afterUrl}
              beforeLabel="Original"
              afterLabel="Watermarked"
              beforeMeta={`${imgEl.naturalWidth}×${imgEl.naturalHeight}`}
            />
          )}

          <button type="button" onClick={handleDownload} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white">
            <Download className="w-4 h-4" /> Download Watermarked Image
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- 2. IMAGE FILTERS & BLUR ---------- */
function ImageFiltersTool() {
  const { trackToolUsage } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [filters, setFilters] = useState<Required<ImageFilterOptions>>({ ...DEFAULT_IMAGE_FILTERS });
  const [format, setFormat] = useState<OutputImageFormat>('image/png');
  const [quality, setQuality] = useState(90);
  const [origUrl, setOrigUrl] = useState('');
  const [filteredUrl, setFilteredUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const activeFile = files[activeIndex] || files[0] || null;

  useEffect(() => {
    if (!activeFile) {
      setImgEl(null);
      setOrigUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return '';
      });
      setFilteredUrl('');
      return;
    }
    let cancelled = false;
    loadImageElement(activeFile)
      .then(({ img, url }) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        setImgEl(img);
        setOrigUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .catch(() => setImgEl(null));
    return () => {
      cancelled = true;
    };
  }, [activeFile]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = buildCanvasFilterString(filters);
    ctx.drawImage(imgEl, 0, 0);
    ctx.filter = 'none';
    if (filters.vignette > 0) {
      applyVignetteOverlay(ctx, canvas.width, canvas.height, filters.vignette);
    }
    setFilteredUrl(canvas.toDataURL('image/png'));
  }, [imgEl, filters]);

  const handleDownload = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const outputs: Array<{ name: string; blob: Blob; sizeIn: number; sizeOut: number }> = [];
      for (const f of files) {
        const res = await processImage(f, {
          format,
          quality: quality / 100,
          filters,
        });
        outputs.push({
          name: `${stripExt(f.name)}-filtered.${res.ext}`,
          blob: res.blob,
          sizeIn: f.size,
          sizeOut: res.outputSize,
        });
      }
      if (outputs.length === 1) {
        downloadBlob(outputs[0].blob, outputs[0].name);
      } else {
        const zip = await zipFiles(outputs.map((o) => ({ name: o.name, blob: o.blob })));
        downloadBlob(zip, 'filtered-images.zip');
      }
      trackToolUsage({
        toolId: 'image-filters',
        category: 'image',
        filesCount: outputs.length,
        bytesIn: outputs.reduce((s, o) => s + o.sizeIn, 0),
        bytesOut: outputs.reduce((s, o) => s + o.sizeOut, 0),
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
        onFiles={(incoming) => {
          setFiles((prev) => [...prev, ...incoming]);
        }}
        label={files.length ? 'Add more images to apply these adjustments' : 'Upload one or multiple images to edit'}
        hint="Adjust brightness, contrast, saturation, blur, hue, sepia, grayscale, or vignette"
      />
      {files.length > 0 && imgEl && (
        <div className="space-y-5">
          {files.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#111827] dark:text-white">Previewing:</span>
                {files.map((f, idx) => (
                  <button
                    key={`${f.name}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`rounded px-2 py-1 truncate max-w-[160px] ${
                      idx === activeIndex
                        ? 'bg-[var(--brand-accent,#2563EB)] text-white font-semibold'
                        : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800'
                    }`}
                  >
                    {f.name} ({formatBytes(f.size)})
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => { setFiles([]); setActiveIndex(0); }} className="text-rose-600 hover:underline font-medium">
                Clear all
              </button>
            </div>
          )}

          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-4">
            <PhotoAdjustmentsPanel filters={filters} onChange={setFilters} />
          </div>

          <canvas ref={canvasRef} className="hidden" />
          {origUrl && filteredUrl && (
            <BeforeAfterSlider
              beforeSrc={origUrl}
              afterSrc={filteredUrl}
              beforeLabel="Original"
              afterLabel="Filtered"
              beforeMeta={`${imgEl.naturalWidth}×${imgEl.naturalHeight}`}
            />
          )}

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label>
                <span className="block font-medium mb-1">Output Format</span>
                <select value={format} onChange={(e) => setFormat(e.target.value as OutputImageFormat)} className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </label>
              {format !== 'image/png' && (
                <label className="w-40">
                  <span className="block font-medium mb-1">Quality ({quality}%)</span>
                  <input type="range" min={30} max={98} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-blue-600 mt-2" />
                </label>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDownload}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : files.length > 1 ? <FileArchive className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                {busy ? 'Applying...' : files.length > 1 ? `Download All ${files.length} (ZIP)` : 'Download Filtered Image'}
              </button>
              <button
                type="button"
                onClick={() => setFilters({ ...DEFAULT_IMAGE_FILTERS })}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-2.5 text-sm font-semibold"
              >
                <RotateCcw className="w-4 h-4" /> Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- 3. MARKDOWN TO HTML ---------- */
function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function simpleMarkdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inList = false;
  let inCode = false;

  const formatInline = (s: string) =>
    escapeHtml(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      if (!inCode) {
        out.push('<pre><code>');
        inCode = true;
      } else {
        out.push('</code></pre>');
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      out.push(escapeHtml(line));
      continue;
    }
    if (!line.trim()) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }
    const hMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (hMatch) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      const lvl = hMatch[1].length;
      out.push(`<h${lvl}>${formatInline(hMatch[2])}</h${lvl}>`);
      continue;
    }
    const liMatch = line.match(/^[-*]\s+(.*)$/);
    if (liMatch) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`  <li>${formatInline(liMatch[1])}</li>`);
      continue;
    }
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
    if (line.startsWith('> ')) {
      out.push(`<blockquote>${formatInline(line.slice(2))}</blockquote>`);
    } else if (/^---+$/.test(line.trim())) {
      out.push('<hr />');
    } else {
      out.push(`<p>${formatInline(line)}</p>`);
    }
  }
  if (inList) out.push('</ul>');
  if (inCode) out.push('</code></pre>');
  return out.join('\n');
}

function MarkdownToHtmlTool() {
  const { trackToolUsage } = useApp();
  const [md, setMd] = useState('# Hello World\n\nWrite **bold**, *italic*, `code`, or a [link](https://example.com).\n\n- Fast browser conversion\n- Clean semantic HTML');
  const [copied, setCopied] = useState(false);
  const html = useMemo(() => simpleMarkdownToHtml(md), [md]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <label className="text-sm">
          <span className="block font-medium mb-1">Markdown Input</span>
          <textarea rows={12} value={md} onChange={(e) => setMd(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs leading-relaxed" />
        </label>
        <label className="text-sm">
          <span className="block font-medium mb-1">Generated HTML Output</span>
          <textarea readOnly rows={12} value={html} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-xs leading-relaxed" />
        </label>
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={async () => {
            if (await copyText(html)) {
              setCopied(true);
              trackToolUsage({ toolId: 'markdown-to-html', category: 'text', bytesIn: md.length, bytesOut: html.length });
              setTimeout(() => setCopied(false), 1800);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-sm font-semibold text-white"
        >
          <Copy className="w-4 h-4" /> {copied ? 'Copied HTML!' : 'Copy HTML'}
        </button>
        <button
          type="button"
          onClick={() => {
            downloadBlob(new Blob([html], { type: 'text/html' }), 'converted.html');
            trackToolUsage({ toolId: 'markdown-to-html', category: 'text', filesCount: 1, bytesIn: md.length, bytesOut: html.length });
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-2 text-sm font-semibold"
        >
          <Download className="w-4 h-4" /> Download .html
        </button>
      </div>
    </div>
  );
}

/* ---------- 4. TEXT DIFF CHECKER ---------- */
function TextDiffCheckerTool() {
  const [left, setLeft] = useState('Line one\nLine two original\nLine three\nRemoved line');
  const [right, setRight] = useState('Line one\nLine two updated\nLine three\nAdded line');

  const diff = useMemo(() => {
    const a = left.replace(/\r\n/g, '\n').split('\n');
    const b = right.replace(/\r\n/g, '\n').split('\n');
    const maxLen = Math.max(a.length, b.length);
    const rows: Array<{ line: number; type: 'same' | 'removed' | 'added'; leftText: string; rightText: string }> = [];
    let added = 0;
    let removed = 0;
    for (let i = 0; i < maxLen; i += 1) {
      const l = a[i] ?? '';
      const r = b[i] ?? '';
      if (l === r) {
        rows.push({ line: i + 1, type: 'same', leftText: l, rightText: r });
      } else {
        if (i < a.length) {
          removed += 1;
          rows.push({ line: i + 1, type: 'removed', leftText: l, rightText: '' });
        }
        if (i < b.length) {
          added += 1;
          rows.push({ line: i + 1, type: 'added', leftText: '', rightText: r });
        }
      }
    }
    return { rows, added, removed };
  }, [left, right]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <label>
          <span className="block font-medium mb-1">Original Text</span>
          <textarea rows={7} value={left} onChange={(e) => setLeft(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs" />
        </label>
        <label>
          <span className="block font-medium mb-1">Modified Text</span>
          <textarea rows={7} value={right} onChange={(e) => setRight(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs" />
        </label>
      </div>
      <div className="flex gap-4 text-xs font-semibold tabular-nums">
        <span className="text-emerald-700 dark:text-emerald-400">+{diff.added} added / modified</span>
        <span className="text-rose-700 dark:text-rose-400">−{diff.removed} removed / modified</span>
      </div>
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden font-mono text-xs">
        {diff.rows.map((row, idx) => (
          <div
            key={idx}
            className={`flex gap-3 px-3 py-1.5 border-b last:border-b-0 border-[#E2E8F0] dark:border-slate-800 ${
              row.type === 'added'
                ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                : row.type === 'removed'
                  ? 'bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
                  : 'bg-white text-[#334155] dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <span className="w-8 shrink-0 text-right opacity-50 select-none">{row.line}</span>
            <span className="w-3 shrink-0 font-bold select-none">{row.type === 'added' ? '+' : row.type === 'removed' ? '−' : ' '}</span>
            <span className="whitespace-pre-wrap break-all">{row.type === 'added' ? row.rightText : row.leftText}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- 5. SORT LINES ---------- */
function SortLinesTool() {
  const { trackToolUsage } = useApp();
  const [input, setInput] = useState('Banana\napple\nCherry\nDate\napple\n');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [dedupe, setDedupe] = useState(false);
  const [copied, setCopied] = useState(false);

  const runSort = (mode: 'asc' | 'desc' | 'len' | 'rev' | 'shuffle') => {
    let lines = input.replace(/\r\n/g, '\n').split('\n');
    if (removeEmpty) lines = lines.filter((l) => l.trim().length > 0);
    if (dedupe) {
      const seen = new Set<string>();
      lines = lines.filter((l) => {
        const key = caseSensitive ? l : l.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    const cmp = (a: string, b: string) =>
      caseSensitive ? a.localeCompare(b) : a.toLowerCase().localeCompare(b.toLowerCase());
    if (mode === 'asc') lines.sort(cmp);
    else if (mode === 'desc') lines.sort((a, b) => cmp(b, a));
    else if (mode === 'len') lines.sort((a, b) => a.length - b.length);
    else if (mode === 'rev') lines.reverse();
    else {
      for (let i = lines.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [lines[i], lines[j]] = [lines[j], lines[i]];
      }
    }
    setInput(lines.join('\n'));
    trackToolUsage({ toolId: 'sort-lines', category: 'text', bytesIn: input.length, bytesOut: lines.join('\n').length });
  };

  return (
    <div className="space-y-4">
      <textarea rows={9} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste one item per line..." className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-sm" />
      <div className="flex flex-wrap gap-5 text-sm">
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={removeEmpty} onChange={(e) => setRemoveEmpty(e.target.checked)} className="accent-blue-600" /> Remove empty lines</label>
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} className="accent-blue-600" /> Remove duplicates</label>
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} className="accent-blue-600" /> Case sensitive</label>
      </div>
      <div className="flex flex-wrap gap-2">
        {[
          ['asc', 'Sort A → Z'],
          ['desc', 'Sort Z → A'],
          ['len', 'Sort by length'],
          ['rev', 'Reverse order'],
          ['shuffle', 'Shuffle randomly'],
        ].map(([mode, label]) => (
          <button key={mode} type="button" onClick={() => runSort(mode as 'asc')} className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={async () => {
            if (await copyText(input)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
        >
          <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied' : 'Copy result'}
        </button>
      </div>
    </div>
  );
}

/* ---------- 6. CSV TO JSON ---------- */
function parseCsvRow(row: string, delimiter: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < row.length; i += 1) {
    const ch = row[i];
    if (ch === '"') {
      if (inQuotes && row[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

function CsvToJsonTool() {
  const { trackToolUsage } = useApp();
  const [csv, setCsv] = useState('name,role,city\nAmina,Designer,Dhaka\nLiam,Engineer,London\n"Mia, Jr.",Writer,Toronto');
  const [delimiter, setDelimiter] = useState(',');
  const [copied, setCopied] = useState(false);

  const { output, error } = useMemo(() => {
    try {
      const lines = csv.replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim().length > 0);
      if (lines.length < 2) return { output: '[]', error: '' };
      const headers = parseCsvRow(lines[0], delimiter).map((h) => h.trim());
      const rows = lines.slice(1).map((line) => {
        const vals = parseCsvRow(line, delimiter);
        const obj: Record<string, string> = {};
        headers.forEach((h, i) => {
          obj[h || `col_${i + 1}`] = vals[i]?.trim() ?? '';
        });
        return obj;
      });
      return { output: JSON.stringify(rows, null, 2), error: '' };
    } catch {
      return { output: '', error: 'Could not parse CSV input.' };
    }
  }, [csv, delimiter]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-sm">
        <span className="font-medium">Delimiter:</span>
        <select value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm">
          <option value=",">Comma (,)</option>
          <option value=";">Semicolon (;)</option>
          <option value={'\t'}>Tab</option>
        </select>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
        <label>
          <span className="block font-medium mb-1">CSV Input</span>
          <textarea rows={10} value={csv} onChange={(e) => setCsv(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs" />
        </label>
        <label>
          <span className="block font-medium mb-1">JSON Output</span>
          <textarea readOnly rows={10} value={output} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-xs" />
        </label>
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={async () => {
            if (await copyText(output)) {
              setCopied(true);
              trackToolUsage({ toolId: 'csv-to-json', category: 'dev', bytesIn: csv.length, bytesOut: output.length });
              setTimeout(() => setCopied(false), 1600);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-sm font-semibold text-white"
        >
          <Copy className="w-4 h-4" /> {copied ? 'Copied JSON' : 'Copy JSON'}
        </button>
        <button type="button" onClick={() => downloadBlob(new Blob([output], { type: 'application/json' }), 'converted.json')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-2 text-sm font-semibold">
          <Download className="w-4 h-4" /> Download .json
        </button>
      </div>
    </div>
  );
}

/* ---------- 7. JSON TO CSV ---------- */
function JsonToCsvTool() {
  const { trackToolUsage } = useApp();
  const [jsonText, setJsonText] = useState('[\n  { "name": "Amina", "role": "Designer", "city": "Dhaka" },\n  { "name": "Liam", "role": "Engineer", "city": "London" }\n]');
  const [copied, setCopied] = useState(false);

  const { output, error } = useMemo(() => {
    try {
      const parsed = JSON.parse(jsonText);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      if (!arr.length) return { output: '', error: '' };
      const headers = Array.from(new Set(arr.flatMap((row) => (row && typeof row === 'object' ? Object.keys(row) : []))));
      const esc = (v: unknown) => {
        const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const lines = [
        headers.map(esc).join(','),
        ...arr.map((row) => headers.map((h) => esc((row as Record<string, unknown>)?.[h])).join(',')),
      ];
      return { output: lines.join('\n'), error: '' };
    } catch {
      return { output: '', error: 'Please enter a valid JSON array of objects.' };
    }
  }, [jsonText]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
        <label>
          <span className="block font-medium mb-1">JSON Input</span>
          <textarea rows={10} value={jsonText} onChange={(e) => setJsonText(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs" />
        </label>
        <label>
          <span className="block font-medium mb-1">CSV Output</span>
          <textarea readOnly rows={10} value={output} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-xs" />
        </label>
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={async () => {
            if (output && (await copyText(output))) {
              setCopied(true);
              trackToolUsage({ toolId: 'json-to-csv', category: 'dev', bytesIn: jsonText.length, bytesOut: output.length });
              setTimeout(() => setCopied(false), 1600);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-sm font-semibold text-white"
        >
          <Copy className="w-4 h-4" /> {copied ? 'Copied CSV' : 'Copy CSV'}
        </button>
        <button type="button" disabled={!output} onClick={() => downloadBlob(new Blob([output], { type: 'text/csv' }), 'converted.csv')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-2 text-sm font-semibold disabled:opacity-50">
          <Download className="w-4 h-4" /> Download .csv
        </button>
      </div>
    </div>
  );
}

/* ---------- 8. REGEX TESTER ---------- */
function RegexTesterTool() {
  const [pattern, setPattern] = useState('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}');
  const [flags, setFlags] = useState('gi');
  const [sample, setSample] = useState('Contact us at hello@thardstudio.com or support@ilovetools.thardstudio.com anytime.');

  const result = useMemo(() => {
    if (!pattern) return { parts: [{ text: sample, match: false }], matches: [] as string[], error: '' };
    if (sample.length > 50_000) return { parts: [], matches: [], error: 'Sample text is limited to 50,000 characters.' };
    try {
      const safeFlags = flags.replace(/[^gimsuy]/g, '');
      const rx = new RegExp(pattern, safeFlags.includes('g') ? safeFlags : `${safeFlags}g`);
      const parts: Array<{ text: string; match: boolean }> = [];
      const matches: string[] = [];
      let lastIndex = 0;
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = rx.exec(sample)) !== null && guard < 500) {
        guard += 1;
        if (m.index > lastIndex) parts.push({ text: sample.slice(lastIndex, m.index), match: false });
        parts.push({ text: m[0], match: true });
        matches.push(m[0]);
        lastIndex = m.index + m[0].length;
        if (m[0].length === 0) rx.lastIndex += 1;
      }
      if (lastIndex < sample.length) parts.push({ text: sample.slice(lastIndex), match: false });
      return { parts, matches, error: '' };
    } catch (err) {
      return { parts: [], matches: [], error: err instanceof Error ? err.message : 'Invalid regular expression.' };
    }
  }, [pattern, flags, sample]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-3 text-sm">
        <label>
          <span className="block font-medium mb-1">Regular Expression Pattern</span>
          <input type="text" value={pattern} onChange={(e) => setPattern(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm" />
        </label>
        <label>
          <span className="block font-medium mb-1">Flags</span>
          <input type="text" value={flags} onChange={(e) => setFlags(e.target.value)} placeholder="gi" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm" />
        </label>
      </div>
      <label className="block text-sm">
        <span className="block font-medium mb-1">Test String</span>
        <textarea rows={5} value={sample} onChange={(e) => setSample(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs" />
      </label>
      {result.error ? (
        <p className="text-sm text-rose-600">{result.error}</p>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#64748B] tabular-nums">{result.matches.length} match(es) found</p>
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 font-mono text-xs whitespace-pre-wrap break-words leading-relaxed">
            {result.parts.map((p, i) =>
              p.match ? (
                <mark key={i} className="rounded bg-blue-200 text-blue-950 dark:bg-blue-800 dark:text-blue-50 px-0.5">
                  {p.text}
                </mark>
              ) : (
                <span key={i}>{p.text}</span>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- 9. JWT DECODER ---------- */
function decodeBase64Url(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return decodeURIComponent(
    Array.from(atob(padded), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join('')
  );
}

function JwtDecoderTool() {
  const [token, setToken] = useState(
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlRoYXJkIFN0dWRpbyBVc2VyIiwiaWF0IjoxNzM1Njg5NjAwfQ.demo-signature'
  );

  const decoded = useMemo(() => {
    const parts = token.trim().split('.');
    if (parts.length < 2) return { error: 'Enter a valid JWT containing at least header and payload segments.' };
    try {
      const header = JSON.parse(decodeBase64Url(parts[0]));
      const payload = JSON.parse(decodeBase64Url(parts[1]));
      const exp = typeof payload.exp === 'number' ? new Date(payload.exp * 1000) : null;
      return { header, payload, exp, isExpired: exp ? exp.getTime() < Date.now() : null, error: '' };
    } catch {
      return { error: 'Could not decode JWT Base64URL segments.' };
    }
  }, [token]);

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#64748B] dark:text-slate-400">
        Decoded entirely inside your browser. Your token is never sent to any server.
      </p>
      <textarea rows={4} value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste JWT token here..." className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs break-all" />
      {decoded.error ? (
        <p className="text-sm text-rose-600">{decoded.error}</p>
      ) : (
        <div className="space-y-4">
          {decoded.exp && (
            <p className={`text-xs font-semibold ${decoded.isExpired ? 'text-rose-600' : 'text-emerald-600'}`}>
              {decoded.isExpired ? 'Expired on ' : 'Expires on '}
              {decoded.exp.toLocaleString()}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4">
              <p className="font-semibold text-[#111827] dark:text-white mb-2">Header</p>
              <pre className="font-mono overflow-auto">{JSON.stringify(decoded.header, null, 2)}</pre>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4">
              <p className="font-semibold text-[#111827] dark:text-white mb-2">Payload</p>
              <pre className="font-mono overflow-auto">{JSON.stringify(decoded.payload, null, 2)}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- 10. NUMBER BASE CONVERTER ---------- */
function NumberBaseConverterTool() {
  const [dec, setDec] = useState('2026');
  const [base, setBase] = useState<2 | 8 | 10 | 16>(10);

  const parsed = useMemo(() => {
    const clean = dec.trim();
    if (!clean) return null;
    const n = parseInt(clean, base);
    if (!Number.isFinite(n) || Number.isNaN(n)) return null;
    return n;
  }, [dec, base]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-3 text-sm">
        <label>
          <span className="block font-medium mb-1">Input Base</span>
          <select value={base} onChange={(e) => setBase(Number(e.target.value) as 2 | 8 | 10 | 16)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
            <option value={10}>Decimal (Base 10)</option>
            <option value={2}>Binary (Base 2)</option>
            <option value={8}>Octal (Base 8)</option>
            <option value={16}>Hexadecimal (Base 16)</option>
          </select>
        </label>
        <label>
          <span className="block font-medium mb-1">Value</span>
          <input type="text" value={dec} onChange={(e) => setDec(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" />
        </label>
      </div>
      {parsed === null ? (
        <p className="text-sm text-rose-600">Enter a valid integer for base {base}.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 tabular-nums">
          {[
            ['Binary (Base 2)', parsed.toString(2)],
            ['Octal (Base 8)', parsed.toString(8)],
            ['Decimal (Base 10)', parsed.toString(10)],
            ['Hexadecimal (Base 16)', parsed.toString(16).toUpperCase()],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-[#64748B]">{label}</p>
                <p className="mt-1 font-mono text-base font-semibold break-all text-[#111827] dark:text-white">{val}</p>
              </div>
              <button type="button" onClick={() => copyText(val)} className="shrink-0 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={`Copy ${label}`}>
                <Copy className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- 11. LOAN / EMI CALCULATOR ---------- */
function LoanCalculatorTool() {
  const [principal, setPrincipal] = useState(25000);
  const [rate, setRate] = useState(7.5);
  const [years, setYears] = useState(5);

  const stats = useMemo(() => {
    const months = Math.max(1, Math.round(years * 12));
    const r = rate / 100 / 12;
    const emi = r === 0 ? principal / months : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
    const totalPayment = emi * months;
    const totalInterest = totalPayment - principal;
    return { emi, totalPayment, totalInterest, months };
  }, [principal, rate, years]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <label>
          <span className="block font-medium mb-1">Loan Amount ($)</span>
          <input type="number" min={100} value={principal} onChange={(e) => setPrincipal(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" />
        </label>
        <label>
          <span className="block font-medium mb-1">Annual Interest Rate (%)</span>
          <input type="number" min={0} max={60} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" />
        </label>
        <label>
          <span className="block font-medium mb-1">Term (Years)</span>
          <input type="number" min={1} max={40} step={0.5} value={years} onChange={(e) => setYears(Number(e.target.value) || 1)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" />
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
        {[
          ['Monthly Payment (EMI)', `$${stats.emi.toLocaleString(undefined, { maximumFractionDigits: 2 })}`],
          ['Total Interest', `$${stats.totalInterest.toLocaleString(undefined, { maximumFractionDigits: 2 })}`],
          ['Total Payment', `$${stats.totalPayment.toLocaleString(undefined, { maximumFractionDigits: 2 })}`],
        ].map(([label, val]) => (
          <div key={label} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-[#64748B]">{label}</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#111827] dark:text-white">{val}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- 12. BMI CALCULATOR ---------- */
function BmiCalculatorTool() {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [heightCm, setHeightCm] = useState(172);
  const [weightKg, setWeightKg] = useState(70);
  const [heightIn, setHeightIn] = useState(68);
  const [weightLb, setWeightLb] = useState(154);

  const bmi = useMemo(() => {
    if (unit === 'metric') {
      const m = heightCm / 100;
      return m > 0 ? weightKg / (m * m) : 0;
    }
    return heightIn > 0 ? (703 * weightLb) / (heightIn * heightIn) : 0;
  }, [unit, heightCm, weightKg, heightIn, weightLb]);

  const category =
    bmi < 18.5 ? { label: 'Underweight', color: 'text-blue-600' } : bmi < 25 ? { label: 'Normal weight', color: 'text-emerald-600' } : bmi < 30 ? { label: 'Overweight', color: 'text-amber-600' } : { label: 'Obese', color: 'text-rose-600' };

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <button type="button" onClick={() => setUnit('metric')} className={`rounded-lg px-4 py-2 text-xs font-semibold border ${unit === 'metric' ? 'bg-[var(--brand-accent,#2563EB)] text-white border-transparent' : 'border-[#E2E8F0] dark:border-slate-700'}`}>Metric (cm / kg)</button>
        <button type="button" onClick={() => setUnit('imperial')} className={`rounded-lg px-4 py-2 text-xs font-semibold border ${unit === 'imperial' ? 'bg-[var(--brand-accent,#2563EB)] text-white border-transparent' : 'border-[#E2E8F0] dark:border-slate-700'}`}>Imperial (in / lb)</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        {unit === 'metric' ? (
          <>
            <label><span className="block font-medium mb-1">Height (cm)</span><input type="number" min={50} max={260} value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
            <label><span className="block font-medium mb-1">Weight (kg)</span><input type="number" min={10} max={350} value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
          </>
        ) : (
          <>
            <label><span className="block font-medium mb-1">Height (inches)</span><input type="number" min={20} max={100} value={heightIn} onChange={(e) => setHeightIn(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
            <label><span className="block font-medium mb-1">Weight (lbs)</span><input type="number" min={30} max={750} value={weightLb} onChange={(e) => setWeightLb(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
          </>
        )}
      </div>
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 tabular-nums">
        <p className="text-xs text-[#64748B]">Your Body Mass Index (BMI)</p>
        <p className="mt-1 font-mono text-4xl font-bold text-[#111827] dark:text-white">{bmi.toFixed(1)}</p>
        <p className={`mt-1 text-sm font-semibold ${category.color}`}>{category.label}</p>
      </div>
    </div>
  );
}

/* ---------- 13. TIP & BILL SPLITTER ---------- */
function TipCalculatorTool() {
  const [bill, setBill] = useState(120);
  const [tipPct, setTipPct] = useState(15);
  const [people, setPeople] = useState(3);

  const tipAmount = (bill * tipPct) / 100;
  const total = bill + tipAmount;
  const perPerson = people > 0 ? total / people : total;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <label><span className="block font-medium mb-1">Bill Subtotal ($)</span><input type="number" min={0} step={0.5} value={bill} onChange={(e) => setBill(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
        <label><span className="block font-medium mb-1">Tip (%)</span><input type="number" min={0} max={100} value={tipPct} onChange={(e) => setTipPct(Number(e.target.value) || 0)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
        <label><span className="block font-medium mb-1">Split Between</span><input type="number" min={1} max={100} value={people} onChange={(e) => setPeople(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono" /></label>
      </div>
      <div className="flex flex-wrap gap-2">
        {[10, 12, 15, 18, 20, 25].map((pct) => (
          <button key={pct} type="button" onClick={() => setTipPct(pct)} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${tipPct === pct ? 'bg-[var(--brand-accent,#2563EB)] text-white border-transparent' : 'border-[#E2E8F0] dark:border-slate-700'}`}>
            {pct}%
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><p className="text-xs text-[#64748B]">Tip Amount</p><p className="mt-1 font-mono text-2xl font-bold">${tipAmount.toFixed(2)}</p></div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><p className="text-xs text-[#64748B]">Total Bill</p><p className="mt-1 font-mono text-2xl font-bold">${total.toFixed(2)}</p></div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><p className="text-xs text-[#64748B]">Per Person</p><p className="mt-1 font-mono text-2xl font-bold text-[var(--brand-accent,#2563EB)]">${perPerson.toFixed(2)}</p></div>
      </div>
    </div>
  );
}

/* ---------- 14. STOPWATCH & COUNTDOWN TIMER ---------- */
function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((ms % 1000) / 100);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function StopwatchTimerTool() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const startRef = useRef<number>(0);

  useEffect(() => {
    if (!running) return;
    startRef.current = Date.now() - elapsed;
    const id = window.setInterval(() => setElapsed(Date.now() - startRef.current), 100);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <p className="font-mono text-4xl sm:text-5xl font-bold tabular-nums text-[#111827] dark:text-white">
          {formatElapsed(elapsed)}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => setRunning((r) => !r)} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white">
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : elapsed > 0 ? 'Resume' : 'Start'}
          </button>
          <button type="button" disabled={elapsed === 0} onClick={() => setLaps((prev) => [elapsed, ...prev])} className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-2.5 text-sm font-semibold disabled:opacity-40">
            Lap
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setElapsed(0);
              setLaps([]);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-2.5 text-sm font-semibold"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>
      </div>
      {laps.length > 0 && (
        <ul className="divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm tabular-nums">
          {laps.map((lap, idx) => (
            <li key={idx} className="flex justify-between px-4 py-2.5 font-mono">
              <span className="text-[#64748B]">Lap {laps.length - idx}</span>
              <span className="font-semibold">{formatElapsed(lap)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ExtraToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'image-watermark':
      return <ImageWatermarkTool />;
    case 'image-filters':
      return <ImageFiltersTool />;
    case 'markdown-to-html':
      return <MarkdownToHtmlTool />;
    case 'text-diff-checker':
      return <TextDiffCheckerTool />;
    case 'sort-lines':
      return <SortLinesTool />;
    case 'csv-to-json':
      return <CsvToJsonTool />;
    case 'json-to-csv':
      return <JsonToCsvTool />;
    case 'regex-tester':
      return <RegexTesterTool />;
    case 'jwt-decoder':
      return <JwtDecoderTool />;
    case 'number-base-converter':
      return <NumberBaseConverterTool />;
    case 'loan-calculator':
      return <LoanCalculatorTool />;
    case 'bmi-calculator':
      return <BmiCalculatorTool />;
    case 'tip-calculator':
      return <TipCalculatorTool />;
    case 'stopwatch-timer':
      return <StopwatchTimerTool />;
    default:
      return null;
  }
}
