import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Grid2x2,
  Move,
  RotateCcw,
  RotateCw,
  ScanFace,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FileUploadZone } from '../components/FileUploadZone';
import { useApp } from '../context/AppContext';
import { downloadBlob, formatBytes } from '../utils/format';
import { loadImageElement } from '../utils/imageUtils';

export const ID_PHOTO_TOOL_IDS = new Set([
  'passport-photo-resizer',
  'stamp-photo-maker',
  'id-photo-sheet-maker',
]);

type Unit = 'mm' | 'in' | 'px';

interface PhotoPreset {
  id: string;
  group: 'Stamp & Common' | 'Americas' | 'Europe & UK' | 'Asia & Middle East' | 'Custom';
  label: string;
  sublabel: string;
  w: number;
  h: number;
  unit: Unit;
  dpi?: number;
}

export const PHOTO_SIZE_PRESETS: PhotoPreset[] = [
  // Stamp & Common
  { id: 'stamp-20x25', group: 'Stamp & Common', label: 'Stamp Size (20 × 25 mm)', sublabel: 'Standard / BD / IN', w: 20, h: 25, unit: 'mm' },
  { id: 'stamp-25x30', group: 'Stamp & Common', label: 'Large Stamp (25 × 30 mm)', sublabel: 'Forms / ID cards', w: 25, h: 30, unit: 'mm' },
  { id: 'bd-passport', group: 'Stamp & Common', label: 'Bangladesh Passport (45 × 55 mm)', sublabel: 'e-Passport / Visa', w: 45, h: 55, unit: 'mm' },
  { id: 'in-passport', group: 'Stamp & Common', label: 'India Passport / OCI (51 × 51 mm)', sublabel: '2 × 2 in square', w: 51, h: 51, unit: 'mm' },
  { id: 'in-visa', group: 'Stamp & Common', label: 'India / Pakistan / Nepal Visa (35 × 45 mm)', sublabel: 'South Asia', w: 35, h: 45, unit: 'mm' },
  { id: 'pk-cnic', group: 'Stamp & Common', label: 'Pakistan Passport / CNIC (35 × 45 mm)', sublabel: 'Standard ID', w: 35, h: 45, unit: 'mm' },
  { id: 'sl-passport', group: 'Stamp & Common', label: 'Sri Lanka Passport (35 × 45 mm)', sublabel: 'Standard ID', w: 35, h: 45, unit: 'mm' },
  // Americas
  { id: 'us-passport', group: 'Americas', label: 'United States Passport / Visa (2 × 2 in)', sublabel: '600 × 600 px @ 300 DPI', w: 2, h: 2, unit: 'in' },
  { id: 'ca-passport', group: 'Americas', label: 'Canada Passport (50 × 70 mm)', sublabel: 'Official size', w: 50, h: 70, unit: 'mm' },
  { id: 'br-passport', group: 'Americas', label: 'Brazil Passport (50 × 70 mm)', sublabel: 'Official size', w: 50, h: 70, unit: 'mm' },
  { id: 'mx-passport', group: 'Americas', label: 'Mexico Passport (35 × 45 mm)', sublabel: 'Standard ID', w: 35, h: 45, unit: 'mm' },
  // Europe & UK
  { id: 'uk-eu', group: 'Europe & UK', label: 'UK / EU / Schengen (35 × 45 mm)', sublabel: 'Most European visas', w: 35, h: 45, unit: 'mm' },
  { id: 'de-passport', group: 'Europe & UK', label: 'Germany Biometric (35 × 45 mm)', sublabel: 'ePass / ID', w: 35, h: 45, unit: 'mm' },
  { id: 'fr-passport', group: 'Europe & UK', label: 'France Passport / ID (35 × 45 mm)', sublabel: 'Official size', w: 35, h: 45, unit: 'mm' },
  { id: 'ru-passport', group: 'Europe & UK', label: 'Russia Passport (35 × 45 mm)', sublabel: 'Standard ID', w: 35, h: 45, unit: 'mm' },
  // Asia & Middle East
  { id: 'au-passport', group: 'Asia & Middle East', label: 'Australia Passport (35 × 45 mm)', sublabel: 'Official size', w: 35, h: 45, unit: 'mm' },
  { id: 'cn-passport', group: 'Asia & Middle East', label: 'China Passport / Visa (33 × 48 mm)', sublabel: 'Official size', w: 33, h: 48, unit: 'mm' },
  { id: 'jp-passport', group: 'Asia & Middle East', label: 'Japan Passport / MyNumber (35 × 45 mm)', sublabel: 'Official size', w: 35, h: 45, unit: 'mm' },
  { id: 'kr-passport', group: 'Asia & Middle East', label: 'South Korea Passport (35 × 45 mm)', sublabel: 'Official size', w: 35, h: 45, unit: 'mm' },
  { id: 'my-passport', group: 'Asia & Middle East', label: 'Malaysia Passport (35 × 50 mm)', sublabel: 'Official size', w: 35, h: 50, unit: 'mm' },
  { id: 'sg-passport', group: 'Asia & Middle East', label: 'Singapore Passport (35 × 45 mm)', sublabel: 'ICA digital/print', w: 35, h: 45, unit: 'mm' },
  { id: 'ph-passport', group: 'Asia & Middle East', label: 'Philippines Passport (35 × 45 mm)', sublabel: 'DFA standard', w: 35, h: 45, unit: 'mm' },
  { id: 'ae-sa-visa', group: 'Asia & Middle East', label: 'UAE / Saudi Arabia Visa (40 × 60 mm)', sublabel: 'Middle East', w: 40, h: 60, unit: 'mm' },
  { id: 'tr-passport', group: 'Asia & Middle East', label: 'Turkey Biometric (50 × 60 mm)', sublabel: 'Official size', w: 50, h: 60, unit: 'mm' },
  // Custom
  { id: 'custom', group: 'Custom', label: 'Custom Size (mm / in / px)', sublabel: 'Enter any dimensions', w: 35, h: 45, unit: 'mm' },
];

const SHEET_PAPER_SIZES = [
  { id: '4x6', label: '4 × 6 in (Photo Paper)', wIn: 6, hIn: 4 },
  { id: '5x7', label: '5 × 7 in (Photo Paper)', wIn: 7, hIn: 5 },
  { id: 'a4', label: 'A4 (210 × 297 mm)', wIn: 210 / 25.4, hIn: 297 / 25.4 },
  { id: 'letter', label: 'US Letter (8.5 × 11 in)', wIn: 8.5, hIn: 11 },
];

const BG_PRESETS = [
  { label: 'White', hex: '#FFFFFF' },
  { label: 'Soft Blue', hex: '#DCEBFF' },
  { label: 'Studio Blue', hex: '#2563EB' },
  { label: 'Light Gray', hex: '#F1F5F9' },
  { label: 'Red', hex: '#DC2626' },
];

function toPixels(val: number, unit: Unit, dpi: number): number {
  const safe = Math.max(1, Number.isFinite(val) ? val : 1);
  if (unit === 'px') return Math.round(Math.min(4000, safe));
  if (unit === 'in') return Math.round(Math.min(4000, safe * dpi));
  return Math.round(Math.min(4000, (safe / 25.4) * dpi));
}

function renderCroppedCanvas(
  img: HTMLImageElement,
  outW: number,
  outH: number,
  zoom: number,
  panX: number,
  panY: number,
  rotateDeg: number,
  bgColor: string,
  addBorder: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, outW, outH);

  // Base cover scale so zoom=1 fills the target frame nicely
  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;
  const baseScale = Math.max(outW / imgW, outH / imgH);
  const drawScale = baseScale * zoom;

  ctx.save();
  ctx.translate(outW / 2 + panX * outW, outH / 2 + panY * outH);
  ctx.rotate((rotateDeg * Math.PI) / 180);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (-imgW * drawScale) / 2, (-imgH * drawScale) / 2, imgW * drawScale, imgH * drawScale);
  ctx.restore();

  if (addBorder) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = Math.max(1, Math.round(Math.min(outW, outH) * 0.004));
    ctx.strokeRect(0, 0, outW, outH);
  }
  return canvas;
}

export function IdPhotoStudioTool({
  toolId,
  initialPresetId = 'us-passport',
  initialMode = 'single',
}: {
  toolId: string;
  initialPresetId?: string;
  initialMode?: 'single' | 'sheet';
}) {
  const { trackToolUsage } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [imgUrl, setImgUrl] = useState('');

  const [mode, setMode] = useState<'single' | 'sheet'>(initialMode);
  const [presetId, setPresetId] = useState(initialPresetId);
  const [customW, setCustomW] = useState(35);
  const [customH, setCustomH] = useState(45);
  const [customUnit, setCustomUnit] = useState<Unit>('mm');
  const [dpi, setDpi] = useState(300);

  // Free zoom, pan (normalized relative to output frame width/height), rotation
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [rotateDeg, setRotateDeg] = useState(0);

  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [showGuide, setShowGuide] = useState(true);
  const [addBorder, setAddBorder] = useState(false);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState(0.95);

  // Print sheet settings
  const [paperId, setPaperId] = useState('4x6');
  const [sheetGapMm, setSheetGapMm] = useState(3);
  const [sheetMaxCopies, setSheetMaxCopies] = useState(0); // 0 = auto fill
  const [showCutLines, setShowCutLines] = useState(true);
  const [exportInfo, setExportInfo] = useState('');

  const previewRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origPanX: number; origPanY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const preset = useMemo(
    () => PHOTO_SIZE_PRESETS.find((p) => p.id === presetId) || PHOTO_SIZE_PRESETS[0],
    [presetId]
  );

  const targetDims = useMemo(() => {
    const w = preset.id === 'custom' ? customW : preset.w;
    const h = preset.id === 'custom' ? customH : preset.h;
    const unit = preset.id === 'custom' ? customUnit : preset.unit;
    const pxW = toPixels(w, unit, dpi);
    const pxH = toPixels(h, unit, dpi);
    return { w, h, unit, pxW, pxH };
  }, [preset, customW, customH, customUnit, dpi]);

  const paper = useMemo(
    () => SHEET_PAPER_SIZES.find((p) => p.id === paperId) || SHEET_PAPER_SIZES[0],
    [paperId]
  );

  const sheetLayout = useMemo(() => {
    const paperPxW = Math.round(paper.wIn * dpi);
    const paperPxH = Math.round(paper.hIn * dpi);
    const gapPx = Math.round((sheetGapMm / 25.4) * dpi);
    const marginPx = Math.round((4 / 25.4) * dpi);
    const cols = Math.max(1, Math.floor((paperPxW - marginPx * 2 + gapPx) / (targetDims.pxW + gapPx)));
    const rows = Math.max(1, Math.floor((paperPxH - marginPx * 2 + gapPx) / (targetDims.pxH + gapPx)));
    const maxFit = cols * rows;
    const count = sheetMaxCopies > 0 ? Math.min(maxFit, sheetMaxCopies) : maxFit;
    return { paperPxW, paperPxH, gapPx, cols, rows, maxFit, count };
  }, [paper, dpi, sheetGapMm, targetDims.pxW, targetDims.pxH, sheetMaxCopies]);

  const onFile = async (f: File) => {
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    const { img, url } = await loadImageElement(f);
    setFile(f);
    setImgEl(img);
    setImgUrl(url);
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setRotateDeg(0);
    setExportInfo('');
  };

  useEffect(() => {
    return () => {
      if (imgUrl) URL.revokeObjectURL(imgUrl);
    };
  }, [imgUrl]);

  // Draw crisp live preview canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    const maxPreview = 420;
    const ratio = targetDims.pxW / Math.max(1, targetDims.pxH);
    let pw = maxPreview;
    let ph = Math.round(maxPreview / ratio);
    if (ph > maxPreview) {
      ph = maxPreview;
      pw = Math.round(maxPreview * ratio);
    }
    canvas.width = pw;
    canvas.height = ph;
    const ctx = canvas.getContext('2d')!;
    const rendered = renderCroppedCanvas(imgEl, pw, ph, zoom, panX, panY, rotateDeg, bgColor, addBorder);
    ctx.clearRect(0, 0, pw, ph);
    ctx.drawImage(rendered, 0, 0);

    if (showGuide && mode === 'single') {
      // Subtle oval head + eye level alignment overlay (preview only, never exported)
      ctx.save();
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(pw / 2, ph * 0.44, pw * 0.28, ph * 0.31, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Eye line
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
      ctx.beginPath();
      ctx.moveTo(pw * 0.12, ph * 0.40);
      ctx.lineTo(pw * 0.88, ph * 0.40);
      ctx.stroke();

      // Center vertical guide
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
      ctx.beginPath();
      ctx.moveTo(pw / 2, ph * 0.06);
      ctx.lineTo(pw / 2, ph * 0.94);
      ctx.stroke();
      ctx.restore();
    }
  }, [imgEl, targetDims.pxW, targetDims.pxH, zoom, panX, panY, rotateDeg, bgColor, addBorder, showGuide, mode]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!imgEl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: panX,
      origPanY: panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !previewRef.current) return;
    const rect = previewRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragRef.current.startX) / Math.max(1, rect.width);
    const dy = (e.clientY - dragRef.current.startY) / Math.max(1, rect.height);
    setPanX(Math.max(-2, Math.min(2, dragRef.current.origPanX + dx)));
    setPanY(Math.max(-2, Math.min(2, dragRef.current.origPanY + dy)));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!imgEl) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((z) => Number(Math.max(0.2, Math.min(5, z + delta)).toFixed(2)));
  };

  const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';

  const exportSingle = async () => {
    if (!imgEl || !file) return;
    const canvas = renderCroppedCanvas(imgEl, targetDims.pxW, targetDims.pxH, zoom, panX, panY, rotateDeg, bgColor, addBorder);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format, quality));
    if (!blob) return;
    downloadBlob(blob, `${preset.id}-${targetDims.pxW}x${targetDims.pxH}px-${dpi}dpi.${ext}`);
    setExportInfo(`Saved ${targetDims.pxW} × ${targetDims.pxH} px (${formatBytes(blob.size)})`);
    trackToolUsage({ toolId, category: 'image', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
  };

  const exportSheet = async () => {
    if (!imgEl || !file) return;
    const single = renderCroppedCanvas(imgEl, targetDims.pxW, targetDims.pxH, zoom, panX, panY, rotateDeg, bgColor, true);
    const sheet = document.createElement('canvas');
    sheet.width = sheetLayout.paperPxW;
    sheet.height = sheetLayout.paperPxH;
    const ctx = sheet.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sheet.width, sheet.height);

    const totalGridW = sheetLayout.cols * targetDims.pxW + (sheetLayout.cols - 1) * sheetLayout.gapPx;
    const usedRows = Math.ceil(sheetLayout.count / sheetLayout.cols);
    const totalGridH = usedRows * targetDims.pxH + (usedRows - 1) * sheetLayout.gapPx;
    const startX = Math.floor((sheet.width - totalGridW) / 2);
    const startY = Math.floor((sheet.height - totalGridH) / 2);

    for (let i = 0; i < sheetLayout.count; i++) {
      const col = i % sheetLayout.cols;
      const row = Math.floor(i / sheetLayout.cols);
      const x = startX + col * (targetDims.pxW + sheetLayout.gapPx);
      const y = startY + row * (targetDims.pxH + sheetLayout.gapPx);
      ctx.drawImage(single, x, y);
      if (showCutLines) {
        ctx.save();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
        ctx.lineWidth = Math.max(1, Math.round(dpi / 220));
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(x - 1, y - 1, targetDims.pxW + 2, targetDims.pxH + 2);
        ctx.restore();
      }
    }

    const blob = await new Promise<Blob | null>((resolve) => sheet.toBlob(resolve, format, quality));
    if (!blob) return;
    downloadBlob(blob, `${preset.id}-sheet-${paper.id}-${sheetLayout.count}copies.${ext}`);
    setExportInfo(`Saved ${sheetLayout.count}-photo sheet on ${paper.label} (${formatBytes(blob.size)})`);
    trackToolUsage({ toolId, category: 'image', filesCount: 1, bytesIn: file.size, bytesOut: blob.size });
  };

  const resetFraming = () => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setRotateDeg(0);
  };

  const groups = Array.from(new Set(PHOTO_SIZE_PRESETS.map((p) => p.group)));

  return (
    <div className="space-y-6">
      {!file || !imgEl ? (
        <FileUploadZone
          accept="image/*"
          label="Upload a portrait or ID photo"
          hint="Supports Passport, Stamp, Visa, and Custom sizes for 20+ countries. Zoom, drag, and crop freely in your browser."
          onFiles={([f]) => onFile(f)}
        />
      ) : (
        <div className="space-y-5">
          {/* Top Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-[#F1F5F9] dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'single'
                    ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400'
                }`}
              >
                <ScanFace className="w-3.5 h-3.5" /> Single Photo Crop
              </button>
              <button
                type="button"
                onClick={() => setMode('sheet')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'sheet'
                    ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400'
                }`}
              >
                <Grid2x2 className="w-3.5 h-3.5" /> Print Sheet ({sheetLayout.count} copies)
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setFile(null);
                setImgEl(null);
                setExportInfo('');
              }}
              className="text-xs font-medium text-[#64748B] hover:text-rose-600"
            >
              Upload another photo
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Crop Canvas */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-5 flex flex-col items-center">
                <div
                  ref={previewRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onWheel={handleWheel}
                  className="relative overflow-hidden rounded-lg border-2 border-[#CBD5E1] dark:border-slate-600 shadow-sm cursor-grab active:cursor-grabbing select-none touch-none"
                  style={{ maxWidth: '340px', width: '100%', aspectRatio: `${targetDims.pxW} / ${targetDims.pxH}` }}
                  title="Drag to move photo, scroll wheel to zoom in/out"
                >
                  <canvas ref={canvasRef} className="w-full h-full block pointer-events-none" />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#64748B] dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 font-sans">
                    <Move className="w-3 h-3" /> Drag to pan · Scroll to zoom
                  </span>
                  <span>
                    {targetDims.w} × {targetDims.h} {targetDims.unit} ({targetDims.pxW} × {targetDims.pxH} px @ {dpi} DPI)
                  </span>
                </div>

                {/* Zoom & Rotate controls directly under canvas */}
                <div className="mt-4 w-full max-w-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Number(Math.max(0.2, z - 0.1).toFixed(2)))}
                      aria-label="Zoom out"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F1F5F9] dark:hover:bg-slate-700"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <input
                      type="range"
                      min={0.2}
                      max={4}
                      step={0.02}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="flex-1 accent-blue-600"
                      aria-label="Zoom level"
                    />
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Number(Math.min(4, z + 0.1).toFixed(2)))}
                      aria-label="Zoom in"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F1F5F9] dark:hover:bg-slate-700"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <span className="w-12 text-right font-mono text-xs font-semibold tabular-nums">
                      {Math.round(zoom * 100)}%
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRotateDeg((r) => ((r - 90 + 360) % 360))}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> -90°
                      </button>
                      <button
                        type="button"
                        onClick={() => setRotateDeg((r) => (r + 90) % 360)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium"
                      >
                        <RotateCw className="w-3.5 h-3.5" /> +90°
                      </button>
                    </div>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#475569] dark:text-slate-300">
                      <input type="checkbox" checked={showGuide} onChange={(e) => setShowGuide(e.target.checked)} className="rounded" />
                      Face guide
                    </label>
                    <button
                      type="button"
                      onClick={resetFraming}
                      className="text-xs font-semibold text-[var(--brand-accent,#2563EB)] hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Size Presets, Custom Dimensions, Sheet & Export */}
            <div className="lg:col-span-6 space-y-4 text-sm">
              <label className="block">
                <span className="block text-xs font-semibold text-[#475569] dark:text-slate-300 mb-1.5">
                  Photo format / country preset
                </span>
                <select
                  value={presetId}
                  onChange={(e) => setPresetId(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
                >
                  {groups.map((group) => (
                    <optgroup key={group} label={group}>
                      {PHOTO_SIZE_PRESETS.filter((p) => p.group === group).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label} — {p.sublabel}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              {presetId === 'custom' && (
                <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-3.5 text-xs">
                  <label className="block">
                    <span className="block font-medium mb-1">Width</span>
                    <input
                      type="number"
                      min={1}
                      max={4000}
                      value={customW}
                      onChange={(e) => setCustomW(Number(e.target.value) || 1)}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="block font-medium mb-1">Height</span>
                    <input
                      type="number"
                      min={1}
                      max={4000}
                      value={customH}
                      onChange={(e) => setCustomH(Number(e.target.value) || 1)}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="block font-medium mb-1">Unit</span>
                    <select
                      value={customUnit}
                      onChange={(e) => setCustomUnit(e.target.value as Unit)}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                    >
                      <option value="mm">mm</option>
                      <option value="in">in</option>
                      <option value="px">px</option>
                    </select>
                  </label>
                </div>
              )}

              {/* Quick chips for the most common formats */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['stamp-20x25', 'Stamp'],
                  ['bd-passport', 'Bangladesh'],
                  ['us-passport', 'US 2×2 in'],
                  ['uk-eu', 'UK / EU'],
                  ['in-passport', 'India'],
                  ['ca-passport', 'Canada'],
                  ['ae-sa-visa', 'UAE / Saudi'],
                  ['custom', 'Custom'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPresetId(id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      presetId === id
                        ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]'
                        : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Background fill & fine rotation */}
              <div className="space-y-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs">
                <div>
                  <span className="block font-semibold text-[#475569] dark:text-slate-300 mb-2">
                    Background fill (visible when zoomed out or on transparent photos)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {BG_PRESETS.map((bg) => (
                      <button
                        key={bg.hex}
                        type="button"
                        onClick={() => setBgColor(bg.hex)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium ${
                          bgColor.toLowerCase() === bg.hex.toLowerCase()
                            ? 'border-[var(--brand-accent,#2563EB)] ring-1 ring-blue-500/30'
                            : 'border-[#E2E8F0] dark:border-slate-700'
                        }`}
                      >
                        <span className="h-3.5 w-3.5 rounded-full border border-slate-300" style={{ backgroundColor: bg.hex }} />
                        {bg.label}
                      </button>
                    ))}
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-7 w-9 rounded cursor-pointer border border-[#E2E8F0] dark:border-slate-700"
                      title="Custom background color"
                    />
                  </div>
                </div>

                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span className="font-medium">Fine straighten / rotate</span>
                    <span className="font-mono">{rotateDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={0.5}
                    value={rotateDeg > 180 ? rotateDeg - 360 : rotateDeg <= 15 && rotateDeg >= -15 ? rotateDeg : 0}
                    onChange={(e) => setRotateDeg(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </label>
              </div>

              {/* Print Sheet Options (shown when sheet mode is selected) */}
              {mode === 'sheet' && (
                <div className="space-y-3 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="block">
                      <span className="block font-medium mb-1">Paper size</span>
                      <select
                        value={paperId}
                        onChange={(e) => setPaperId(e.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
                      >
                        {SHEET_PAPER_SIZES.map((p) => (
                          <option key={p.id} value={p.id}>{p.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="block font-medium mb-1">Gap (mm)</span>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={sheetGapMm}
                        onChange={(e) => setSheetGapMm(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="block font-medium mb-1">Copies (0 = auto {sheetLayout.maxFit})</span>
                      <input
                        type="number"
                        min={0}
                        max={sheetLayout.maxFit}
                        value={sheetMaxCopies}
                        onChange={(e) => setSheetMaxCopies(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono"
                      />
                    </label>
                  </div>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={showCutLines} onChange={(e) => setShowCutLines(e.target.checked)} className="rounded" />
                    Draw dashed scissor cut guidelines
                  </label>
                  <p className="text-[11px] text-[#475569] dark:text-slate-300">
                    Layout: <strong>{sheetLayout.cols} × {Math.ceil(sheetLayout.count / sheetLayout.cols)}</strong> = <strong>{sheetLayout.count} photos</strong> on {paper.label} ({sheetLayout.paperPxW} × {sheetLayout.paperPxH} px @ {dpi} DPI)
                  </p>
                </div>
              )}

              {/* Export format / DPI / Quality */}
              <div className="grid grid-cols-3 gap-3 text-xs">
                <label className="block">
                  <span className="block font-medium mb-1">Format</span>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as typeof format)}
                    className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2"
                  >
                    <option value="image/jpeg">JPG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block font-medium mb-1">Resolution (DPI)</span>
                  <select
                    value={dpi}
                    onChange={(e) => setDpi(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 font-mono"
                  >
                    <option value={300}>300 DPI (Print)</option>
                    <option value={200}>200 DPI</option>
                    <option value={150}>150 DPI</option>
                    <option value={96}>96 DPI (Web)</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block font-medium mb-1">Quality ({Math.round(quality * 100)}%)</span>
                  <input
                    type="range"
                    min={0.5}
                    max={1}
                    step={0.01}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full mt-2 accent-blue-600"
                    disabled={format === 'image/png'}
                  />
                </label>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="checkbox" checked={addBorder} onChange={(e) => setAddBorder(e.target.checked)} className="rounded" />
                Add subtle border outline around photo
              </label>

              {/* Download CTAs */}
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={exportSingle}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
                >
                  <Download className="w-4 h-4" /> Download Single Photo
                </button>
                <button
                  type="button"
                  onClick={exportSheet}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-2.5 text-sm font-semibold text-[#111827] dark:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                >
                  <Grid2x2 className="w-4 h-4" /> Download {sheetLayout.count}-Copy Sheet
                </button>
              </div>
              {exportInfo && (
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{exportInfo}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function IdPhotoToolRouter({ toolId }: { toolId: string }) {
  if (toolId === 'stamp-photo-maker') {
    return <IdPhotoStudioTool toolId={toolId} initialPresetId="stamp-20x25" initialMode="single" />;
  }
  if (toolId === 'id-photo-sheet-maker') {
    return <IdPhotoStudioTool toolId={toolId} initialPresetId="bd-passport" initialMode="sheet" />;
  }
  return <IdPhotoStudioTool toolId="passport-photo-resizer" initialPresetId="us-passport" initialMode="single" />;
}
