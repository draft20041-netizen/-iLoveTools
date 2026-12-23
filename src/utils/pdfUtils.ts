import JSZip from 'jszip';
import { PDFDocument, PDFHexString, PDFName, PDFString, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfThumbnail {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export interface PdfMetadataInfo {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  pageCount: number;
}

async function readPdfBytes(file: File): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  return new Uint8Array(buf);
}

function bytesToPdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}

export async function getPdfPageCount(file: File): Promise<number> {
  const bytes = await readPdfBytes(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function renderPdfThumbnails(
  file: File,
  maxPages = 60,
  targetWidth = 220
): Promise<PdfThumbnail[]> {
  const bytes = await readPdfBytes(file);
  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const pdf = await loadingTask.promise;
  const count = Math.min(pdf.numPages, maxPages);
  const thumbs: PdfThumbnail[] = [];

  for (let i = 1; i <= count; i += 1) {
    const page = await pdf.getPage(i);
    const vp1 = page.getViewport({ scale: 1 });
    const scale = targetWidth / vp1.width;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    }
    thumbs.push({
      pageNumber: i,
      dataUrl: canvas.toDataURL('image/jpeg', 0.72),
      width: Math.round(vp1.width),
      height: Math.round(vp1.height),
    });
  }

  return thumbs;
}

export async function renderPdfPagePreview(
  source: Blob,
  pageNumber = 1,
  targetWidth = 760
): Promise<PdfThumbnail | null> {
  try {
    const buf = await source.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
    const pdf = await loadingTask.promise;
    const safePage = Math.max(1, Math.min(pageNumber, pdf.numPages));
    const page = await pdf.getPage(safePage);
    const vp1 = page.getViewport({ scale: 1 });
    const scale = Math.max(0.5, Math.min(2.5, targetWidth / Math.max(1, vp1.width)));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    return {
      pageNumber: safePage,
      dataUrl: canvas.toDataURL('image/jpeg', 0.85),
      width: Math.round(vp1.width),
      height: Math.round(vp1.height),
    };
  } catch {
    return null;
  }
}

export async function mergePdfs(files: File[]): Promise<Blob> {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const bytes = await readPdfBytes(file);
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await merged.copyPages(doc, doc.getPageIndices());
    for (const page of copied) {
      merged.addPage(page);
    }
  }
  const out = await merged.save({ useObjectStreams: true });
  return bytesToPdfBlob(out);
}

export async function extractPdfPages(file: File, pageNumbers: number[]): Promise<Blob> {
  const bytes = await readPdfBytes(file);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const outDoc = await PDFDocument.create();
  const validIndices = pageNumbers
    .map((n) => n - 1)
    .filter((i) => i >= 0 && i < src.getPageCount());
  const copied = await outDoc.copyPages(src, validIndices);
  for (const p of copied) outDoc.addPage(p);
  const out = await outDoc.save({ useObjectStreams: true });
  return bytesToPdfBlob(out);
}

export async function splitPdfToZip(
  file: File,
  baseName: string,
  pageNumbers?: number[],
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const bytes = await readPdfBytes(file);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const targets =
    pageNumbers && pageNumbers.length > 0
      ? pageNumbers.filter((n) => n >= 1 && n <= src.getPageCount())
      : Array.from({ length: src.getPageCount() }, (_, i) => i + 1);

  const zip = new JSZip();
  for (let idx = 0; idx < targets.length; idx += 1) {
    const pageNum = targets[idx];
    const single = await PDFDocument.create();
    const [copied] = await single.copyPages(src, [pageNum - 1]);
    single.addPage(copied);
    const singleBytes = await single.save({ useObjectStreams: true });
    zip.file(`${baseName}_page_${String(pageNum).padStart(3, '0')}.pdf`, singleBytes);
    onProgress?.(Math.round(((idx + 1) / targets.length) * 100));
  }
  return zip.generateAsync({ type: 'blob' });
}

export async function organizePdf(
  file: File,
  items: Array<{ pageNumber: number; extraRotation: number }>
): Promise<Blob> {
  const bytes = await readPdfBytes(file);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const outDoc = await PDFDocument.create();
  const indices = items.map((i) => i.pageNumber - 1);
  const copied = await outDoc.copyPages(src, indices);
  copied.forEach((page, idx) => {
    const currentAngle = page.getRotation().angle;
    const extra = items[idx]?.extraRotation || 0;
    if (extra !== 0) {
      page.setRotation(degrees((currentAngle + extra + 360) % 360));
    }
    outDoc.addPage(page);
  });
  const out = await outDoc.save({ useObjectStreams: true });
  return bytesToPdfBlob(out);
}

export async function compressPdf(
  file: File,
  level: 'low' | 'recommended' | 'high',
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; method: string; originalSize: number; outputSize: number }> {
  const originalSize = file.size;
  const bytes = await readPdfBytes(file);

  // Low = lossless structural re-serialization with object streams
  if (level === 'low') {
    onProgress?.(35);
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const out = await doc.save({ useObjectStreams: true, addDefaultPage: false });
    onProgress?.(100);
    return {
      blob: bytesToPdfBlob(out),
      method: 'Lossless object-stream optimization',
      originalSize,
      outputSize: out.byteLength,
    };
  }

  // Recommended / High = raster downsample via pdf.js into compressed JPEG PDF
  const scale = level === 'recommended' ? 1.35 : 0.95;
  const quality = level === 'recommended' ? 0.68 : 0.44;
  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const pdf = await loadingTask.promise;
  const outDoc = await PDFDocument.create();

  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const baseVp = page.getViewport({ scale: 1 });
    const renderVp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(renderVp.width));
    canvas.height = Math.max(1, Math.floor(renderVp.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: renderVp, canvas }).promise;
    }
    const jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
    const jpgResp = await fetch(jpegDataUrl);
    const jpgBytes = new Uint8Array(await jpgResp.arrayBuffer());
    const img = await outDoc.embedJpg(jpgBytes);
    const newPage = outDoc.addPage([baseVp.width, baseVp.height]);
    newPage.drawImage(img, {
      x: 0,
      y: 0,
      width: baseVp.width,
      height: baseVp.height,
    });
    onProgress?.(Math.round((i / pdf.numPages) * 100));
  }

  const out = await outDoc.save({ useObjectStreams: true });
  return {
    blob: bytesToPdfBlob(out),
    method:
      level === 'recommended'
        ? 'Balanced page image optimization (1.35× scale, 68% JPEG)'
        : 'Strong compression (0.95× scale, 44% JPEG)',
    originalSize,
    outputSize: out.byteLength,
  };
}

export async function addPageNumbersToPdf(
  file: File,
  options: {
    position: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right';
    format: 'number' | 'page-x' | 'x-of-y';
    startNumber: number;
    fontSize: number;
    margin: number;
  }
): Promise<Blob> {
  const bytes = await readPdfBytes(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();
    const num = options.startNumber + idx;
    const text =
      options.format === 'page-x'
        ? `Page ${num}`
        : options.format === 'x-of-y'
          ? `Page ${num} of ${options.startNumber + total - 1}`
          : String(num);
    const textWidth = font.widthOfTextAtSize(text, options.fontSize);

    let x = (width - textWidth) / 2;
    let y = options.margin;
    if (options.position === 'bottom-right') x = width - textWidth - options.margin;
    if (options.position === 'bottom-left') x = options.margin;
    if (options.position === 'top-center') {
      x = (width - textWidth) / 2;
      y = height - options.margin - options.fontSize;
    }
    if (options.position === 'top-right') {
      x = width - textWidth - options.margin;
      y = height - options.margin - options.fontSize;
    }

    page.drawText(text, {
      x,
      y,
      size: options.fontSize,
      font,
      color: rgb(0.2, 0.25, 0.33),
    });
  });

  const out = await doc.save({ useObjectStreams: true });
  return bytesToPdfBlob(out);
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.4, 0.4, 0.4];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

export async function addWatermarkToPdf(
  file: File,
  options: {
    text: string;
    fontSize: number;
    opacity: number;
    angle: number;
    color: string;
  }
): Promise<Blob> {
  const bytes = await readPdfBytes(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const [r, g, b] = hexToRgb01(options.color);
  const text = options.text.trim() || 'CONFIDENTIAL';

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const tw = font.widthOfTextAtSize(text, options.fontSize);
    page.drawText(text, {
      x: width / 2 - tw / 2.4,
      y: height / 2 - options.fontSize / 2,
      size: options.fontSize,
      font,
      color: rgb(r, g, b),
      opacity: options.opacity,
      rotate: degrees(options.angle),
    });
  }
  const out = await doc.save({ useObjectStreams: true });
  return bytesToPdfBlob(out);
}

export type WatermarkPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'tile';

export type WatermarkFontKey = 'helvetica-bold' | 'helvetica' | 'times-bold' | 'courier-bold';

export type WatermarkPageScope = 'all' | 'first' | 'last' | 'odd' | 'even' | 'range';

export interface PreparedWatermarkImage {
  bytes: Uint8Array;
  kind: 'png' | 'jpg';
  width: number;
  height: number;
}

export interface BatchWatermarkOptions {
  mode: 'text' | 'image';
  // Text options
  text: string;
  font: WatermarkFontKey;
  fontSize: number;
  color: string;
  // Image options
  image?: PreparedWatermarkImage | null;
  imageScalePct: number; // % of page width (5 - 100)
  // Common options
  opacity: number; // 0.05 - 1
  angle: number; // -90 to 90 degrees (CCW, matching pdf-lib)
  position: WatermarkPosition;
  margin: number; // points from edge
  tileSpacing: number; // multiplier gap in points between repeated tiles
  pageScope: WatermarkPageScope;
  customPages?: number[]; // 1-based page numbers when pageScope === 'range'
}

export async function prepareWatermarkImage(file: File): Promise<PreparedWatermarkImage> {
  const isJpeg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
  const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);

  // Decode dimensions reliably via HTMLImageElement
  const url = URL.createObjectURL(file);
  try {
    const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to decode watermark image: ${file.name}`));
      el.src = url;
    });

    if (isPng || isJpeg) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      return {
        bytes,
        kind: isPng ? 'png' : 'jpg',
        width: imgEl.naturalWidth || 1,
        height: imgEl.naturalHeight || 1,
      };
    }

    // Normalize WebP, GIF, SVG, etc. to PNG via canvas
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, imgEl.naturalWidth || 512);
    canvas.height = Math.max(1, imgEl.naturalHeight || 512);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable for image normalization.');
    ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG conversion failed.'))), 'image/png');
    });
    return {
      bytes: new Uint8Array(await pngBlob.arrayBuffer()),
      kind: 'png',
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function getRotatedOrigin(
  cx: number,
  cy: number,
  boxW: number,
  boxH: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = (boxW / 2) * cos - (boxH / 2) * sin;
  const dy = (boxW / 2) * sin + (boxH / 2) * cos;
  return { x: cx - dx, y: cy - dy };
}

function getAnchorCenter(
  pageW: number,
  pageH: number,
  boxW: number,
  boxH: number,
  position: Exclude<WatermarkPosition, 'tile'>,
  margin: number
): { cx: number; cy: number } {
  const halfW = boxW / 2;
  const halfH = boxH / 2;
  let cx = pageW / 2;
  let cy = pageH / 2;

  if (position.includes('left')) cx = Math.min(pageW / 2, margin + halfW);
  if (position.includes('right')) cx = Math.max(pageW / 2, pageW - margin - halfW);
  if (position.includes('top')) cy = Math.max(pageH / 2, pageH - margin - halfH);
  if (position.includes('bottom')) cy = Math.min(pageH / 2, margin + halfH);

  return { cx, cy };
}

function shouldStampPage(
  pageNumber: number,
  totalPages: number,
  scope: WatermarkPageScope,
  customSet: Set<number> | null
): boolean {
  switch (scope) {
    case 'first':
      return pageNumber === 1;
    case 'last':
      return pageNumber === totalPages;
    case 'odd':
      return pageNumber % 2 === 1;
    case 'even':
      return pageNumber % 2 === 0;
    case 'range':
      return customSet ? customSet.has(pageNumber) : true;
    case 'all':
    default:
      return true;
  }
}

export async function applyBatchWatermarkToPdf(
  file: File,
  options: BatchWatermarkOptions,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; stampedPages: number; totalPages: number }> {
  const bytes = await readPdfBytes(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  const totalPages = pages.length;

  const fontMap: Record<WatermarkFontKey, StandardFonts> = {
    'helvetica-bold': StandardFonts.HelveticaBold,
    helvetica: StandardFonts.Helvetica,
    'times-bold': StandardFonts.TimesRomanBold,
    'courier-bold': StandardFonts.CourierBold,
  };

  let embeddedFont = null;
  let embeddedImg = null;
  const [r, g, b] = hexToRgb01(options.color);
  const textContent = options.text.trim() || 'CONFIDENTIAL';

  if (options.mode === 'text') {
    embeddedFont = await doc.embedFont(fontMap[options.font] || StandardFonts.HelveticaBold);
  } else if (options.image) {
    embeddedImg =
      options.image.kind === 'png'
        ? await doc.embedPng(options.image.bytes)
        : await doc.embedJpg(options.image.bytes);
  } else {
    throw new Error('Please upload a watermark image first.');
  }

  const customSet =
    options.pageScope === 'range' && options.customPages && options.customPages.length > 0
      ? new Set(options.customPages)
      : null;

  let stampedPages = 0;

  for (let i = 0; i < totalPages; i += 1) {
    const pageNumber = i + 1;
    if (shouldStampPage(pageNumber, totalPages, options.pageScope, customSet)) {
      const page = pages[i];
      const { width: pageW, height: pageH } = page.getSize();
      const rot = degrees(options.angle);

      if (options.mode === 'text' && embeddedFont) {
        const boxW = embeddedFont.widthOfTextAtSize(textContent, options.fontSize);
        const boxH = embeddedFont.heightAtSize(options.fontSize, { descender: false });
        const textOpts = {
          size: options.fontSize,
          font: embeddedFont,
          color: rgb(r, g, b),
          opacity: options.opacity,
          rotate: rot,
        };

        if (options.position === 'tile') {
          const stepX = Math.max(boxW + options.tileSpacing, 120);
          const stepY = Math.max(boxH + options.tileSpacing, 90);
          let rowIdx = 0;
          for (let cy = stepY * 0.4; cy < pageH + stepY * 0.5; cy += stepY) {
            const offset = rowIdx % 2 === 1 ? stepX / 2 : 0;
            for (let cx = -stepX * 0.5 + offset; cx < pageW + stepX * 0.5; cx += stepX) {
              const { x, y } = getRotatedOrigin(cx, cy, boxW, boxH, options.angle);
              page.drawText(textContent, { ...textOpts, x, y });
            }
            rowIdx += 1;
          }
        } else {
          const { cx, cy } = getAnchorCenter(pageW, pageH, boxW, boxH, options.position, options.margin);
          const { x, y } = getRotatedOrigin(cx, cy, boxW, boxH, options.angle);
          page.drawText(textContent, { ...textOpts, x, y });
        }
      } else if (options.mode === 'image' && embeddedImg) {
        const targetW = Math.max(12, (pageW * options.imageScalePct) / 100);
        const aspect = embeddedImg.height / Math.max(1, embeddedImg.width);
        const targetH = Math.max(12, targetW * aspect);

        if (options.position === 'tile') {
          const stepX = Math.max(targetW + options.tileSpacing, 110);
          const stepY = Math.max(targetH + options.tileSpacing, 110);
          let rowIdx = 0;
          for (let cy = stepY * 0.45; cy < pageH + stepY * 0.5; cy += stepY) {
            const offset = rowIdx % 2 === 1 ? stepX / 2 : 0;
            for (let cx = -stepX * 0.5 + offset; cx < pageW + stepX * 0.5; cx += stepX) {
              const { x, y } = getRotatedOrigin(cx, cy, targetW, targetH, options.angle);
              page.drawImage(embeddedImg, {
                x,
                y,
                width: targetW,
                height: targetH,
                opacity: options.opacity,
                rotate: rot,
              });
            }
            rowIdx += 1;
          }
        } else {
          const { cx, cy } = getAnchorCenter(pageW, pageH, targetW, targetH, options.position, options.margin);
          const { x, y } = getRotatedOrigin(cx, cy, targetW, targetH, options.angle);
          page.drawImage(embeddedImg, {
            x,
            y,
            width: targetW,
            height: targetH,
            opacity: options.opacity,
            rotate: rot,
          });
        }
      }
      stampedPages += 1;
    }

    onProgress?.(Math.round(((i + 1) / Math.max(1, totalPages)) * 100));
  }

  const out = await doc.save({ useObjectStreams: true });
  return { blob: bytesToPdfBlob(out), stampedPages, totalPages };
}


export async function cropPdf(
  file: File,
  margins: { top: number; right: number; bottom: number; left: number }
): Promise<Blob> {
  const bytes = await readPdfBytes(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  for (const page of doc.getPages()) {
    const box = page.getMediaBox();
    const nextX = box.x + margins.left;
    const nextY = box.y + margins.bottom;
    const nextW = Math.max(40, box.width - margins.left - margins.right);
    const nextH = Math.max(40, box.height - margins.top - margins.bottom);
    page.setCropBox(nextX, nextY, nextW, nextH);
    page.setMediaBox(nextX, nextY, nextW, nextH);
  }
  const out = await doc.save({ useObjectStreams: true });
  return bytesToPdfBlob(out);
}

export async function repairPdf(file: File): Promise<Blob> {
  const bytes = await readPdfBytes(file);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true, throwOnInvalidObject: false });
  const rebuilt = await PDFDocument.create();
  const copied = await rebuilt.copyPages(src, src.getPageIndices());
  for (const page of copied) rebuilt.addPage(page);
  const out = await rebuilt.save({ useObjectStreams: false });
  return bytesToPdfBlob(out);
}

export async function readPdfMetadata(file: File): Promise<PdfMetadataInfo> {
  const bytes = await readPdfBytes(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return {
    title: doc.getTitle() || '',
    author: doc.getAuthor() || '',
    subject: doc.getSubject() || '',
    keywords: doc.getKeywords() || '',
    creator: doc.getCreator() || '',
    producer: doc.getProducer() || '',
    pageCount: doc.getPageCount(),
  };
}

export async function updatePdfMetadata(
  file: File,
  meta: Omit<PdfMetadataInfo, 'pageCount'>
): Promise<Blob> {
  const bytes = await readPdfBytes(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.setTitle(meta.title);
  doc.setAuthor(meta.author);
  doc.setSubject(meta.subject);
  doc.setKeywords(meta.keywords ? meta.keywords.split(',').map((k) => k.trim()).filter(Boolean) : []);
  doc.setCreator(meta.creator);
  doc.setProducer(meta.producer);
  const out = await doc.save({ useObjectStreams: true });
  return bytesToPdfBlob(out);
}

export interface AdvancedPdfMetadata {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  language: string;
  creationDate: string; // 'YYYY-MM-DDTHH:mm' local input string or ''
  modificationDate: string; // 'YYYY-MM-DDTHH:mm' local input string or ''
  showInWindowTitleBar: boolean;
  stripXmpMetadata: boolean;
  hasXmpMetadata: boolean;
  pageCount: number;
}

function toDatetimeLocalValue(d: Date | undefined): string {
  if (!d || Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function safeCall<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export async function readAdvancedPdfMetadata(file: File): Promise<AdvancedPdfMetadata> {
  const bytes = await readPdfBytes(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });

  let language = '';
  try {
    const langObj = doc.catalog.lookup(PDFName.of('Lang'));
    if (langObj instanceof PDFString || langObj instanceof PDFHexString) {
      language = langObj.decodeText();
    }
  } catch {
    language = '';
  }

  let showInWindowTitleBar = false;
  try {
    showInWindowTitleBar = Boolean(doc.catalog.getViewerPreferences()?.getDisplayDocTitle());
  } catch {
    showInWindowTitleBar = false;
  }

  let hasXmpMetadata = false;
  try {
    hasXmpMetadata = Boolean(doc.catalog.lookup(PDFName.of('Metadata')));
  } catch {
    hasXmpMetadata = false;
  }

  return {
    title: safeCall(() => doc.getTitle() || '', ''),
    author: safeCall(() => doc.getAuthor() || '', ''),
    subject: safeCall(() => doc.getSubject() || '', ''),
    keywords: safeCall(() => doc.getKeywords() || '', ''),
    creator: safeCall(() => doc.getCreator() || '', ''),
    producer: safeCall(() => doc.getProducer() || '', ''),
    language,
    creationDate: toDatetimeLocalValue(safeCall(() => doc.getCreationDate(), undefined)),
    modificationDate: toDatetimeLocalValue(safeCall(() => doc.getModificationDate(), undefined)),
    showInWindowTitleBar,
    stripXmpMetadata: false,
    hasXmpMetadata,
    pageCount: doc.getPageCount(),
  };
}

export async function applyAdvancedPdfMetadata(
  file: File,
  meta: Omit<AdvancedPdfMetadata, 'hasXmpMetadata' | 'pageCount'>
): Promise<Blob> {
  const bytes = await readPdfBytes(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });

  const infoDict = (doc as unknown as { getInfoDict: () => { delete: (k: PDFName) => void } }).getInfoDict();

  if (meta.title.trim()) {
    doc.setTitle(meta.title, { showInWindowTitleBar: meta.showInWindowTitleBar });
  } else {
    infoDict.delete(PDFName.of('Title'));
    if (meta.showInWindowTitleBar) {
      doc.setTitle('', { showInWindowTitleBar: true });
    }
  }
  if (!meta.showInWindowTitleBar) {
    try {
      doc.catalog.getViewerPreferences()?.setDisplayDocTitle(false);
    } catch {
      // Ignore if ViewerPreferences dictionary is absent or immutable
    }
  }

  if (meta.author.trim()) {
    doc.setAuthor(meta.author);
  } else {
    infoDict.delete(PDFName.of('Author'));
  }

  if (meta.subject.trim()) {
    doc.setSubject(meta.subject);
  } else {
    infoDict.delete(PDFName.of('Subject'));
  }

  const kwTags = meta.keywords
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
  if (kwTags.length > 0) {
    doc.setKeywords([kwTags.join(', ')]);
  } else {
    infoDict.delete(PDFName.of('Keywords'));
  }

  if (meta.creator.trim()) {
    doc.setCreator(meta.creator);
  } else {
    infoDict.delete(PDFName.of('Creator'));
  }

  if (meta.producer.trim()) {
    doc.setProducer(meta.producer);
  } else {
    infoDict.delete(PDFName.of('Producer'));
  }

  if (meta.language.trim()) {
    doc.setLanguage(meta.language.trim());
  } else {
    doc.catalog.delete(PDFName.of('Lang'));
  }

  if (meta.creationDate.trim()) {
    const parsed = new Date(meta.creationDate);
    if (!Number.isNaN(parsed.getTime())) {
      doc.setCreationDate(parsed);
    }
  } else {
    infoDict.delete(PDFName.of('CreationDate'));
  }

  if (meta.modificationDate.trim()) {
    const parsed = new Date(meta.modificationDate);
    if (!Number.isNaN(parsed.getTime())) {
      doc.setModificationDate(parsed);
    }
  } else {
    infoDict.delete(PDFName.of('ModDate'));
  }

  if (meta.stripXmpMetadata) {
    doc.catalog.delete(PDFName.of('Metadata'));
  }

  const out = await doc.save({ useObjectStreams: true });
  return bytesToPdfBlob(out);
}

export interface RenderedPdfImage {
  pageNumber: number;
  dataUrl: string;
  blob: Blob;
  filename: string;
  size: number;
}

export async function renderPdfToImages(
  file: File,
  baseName: string,
  options: {
    format: 'jpeg' | 'png';
    quality: number;
    scale: number;
    pageNumbers?: number[];
  },
  onProgress?: (pct: number) => void
): Promise<RenderedPdfImage[]> {
  const bytes = await readPdfBytes(file);
  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const pdf = await loadingTask.promise;
  const targets =
    options.pageNumbers && options.pageNumbers.length > 0
      ? options.pageNumbers.filter((n) => n >= 1 && n <= pdf.numPages)
      : Array.from({ length: pdf.numPages }, (_, i) => i + 1);

  const mime = options.format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = options.format === 'png' ? 'png' : 'jpg';
  const results: RenderedPdfImage[] = [];

  for (let i = 0; i < targets.length; i += 1) {
    const pageNum = targets[i];
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: options.scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    }
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Canvas export failed'))),
        mime,
        options.format === 'jpeg' ? options.quality : undefined
      );
    });
    const dataUrl = canvas.toDataURL(mime, options.format === 'jpeg' ? options.quality : undefined);
    results.push({
      pageNumber: pageNum,
      dataUrl,
      blob,
      filename: `${baseName}_page_${String(pageNum).padStart(3, '0')}.${ext}`,
      size: blob.size,
    });
    onProgress?.(Math.round(((i + 1) / targets.length) * 100));
  }

  return results;
}

export async function createZipFromImages(images: RenderedPdfImage[]): Promise<Blob> {
  const zip = new JSZip();
  for (const img of images) {
    zip.file(img.filename, img.blob);
  }
  return zip.generateAsync({ type: 'blob' });
}

export async function imagesToPdf(
  files: File[],
  options: {
    pageSize: 'fit' | 'a4' | 'letter';
    orientation: 'portrait' | 'landscape';
    margin: number;
  }
): Promise<Blob> {
  const doc = await PDFDocument.create();
  const A4: [number, number] = [595.28, 841.89];
  const LETTER: [number, number] = [612, 792];

  for (const file of files) {
    const isJpeg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
    const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);

    let embedded;
    if (isJpeg) {
      embedded = await doc.embedJpg(new Uint8Array(await file.arrayBuffer()));
    } else if (isPng) {
      embedded = await doc.embedPng(new Uint8Array(await file.arrayBuffer()));
    } else {
      // Convert WebP / other browser-supported formats via Canvas to PNG
      const url = URL.createObjectURL(file);
      try {
        const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error(`Unable to decode ${file.name}`));
          el.src = url;
        });
        const canvas = document.createElement('canvas');
        canvas.width = imgEl.naturalWidth;
        canvas.height = imgEl.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(imgEl, 0, 0);
        const pngBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG conversion failed'))), 'image/png');
        });
        embedded = await doc.embedPng(new Uint8Array(await pngBlob.arrayBuffer()));
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    const iw = embedded.width;
    const ih = embedded.height;

    if (options.pageSize === 'fit') {
      const m = options.margin;
      const page = doc.addPage([iw + m * 2, ih + m * 2]);
      page.drawImage(embedded, { x: m, y: m, width: iw, height: ih });
    } else {
      const base = options.pageSize === 'a4' ? A4 : LETTER;
      const [pw, ph] = options.orientation === 'landscape' ? [base[1], base[0]] : [base[0], base[1]];
      const page = doc.addPage([pw, ph]);
      const availW = Math.max(20, pw - options.margin * 2);
      const availH = Math.max(20, ph - options.margin * 2);
      const ratio = Math.min(availW / iw, availH / ih);
      const dw = iw * ratio;
      const dh = ih * ratio;
      page.drawImage(embedded, {
        x: (pw - dw) / 2,
        y: (ph - dh) / 2,
        width: dw,
        height: dh,
      });
    }
  }

  const out = await doc.save({ useObjectStreams: true });
  return bytesToPdfBlob(out);
}

export async function extractPdfText(
  file: File
): Promise<{ pages: Array<{ pageNumber: number; text: string }>; fullText: string }> {
  const bytes = await readPdfBytes(file);
  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const pdf = await loadingTask.promise;
  const pages: Array<{ pageNumber: number; text: string }> = [];

  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    pages.push({ pageNumber: i, text });
  }

  const fullText = pages.map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`).join('\n\n');
  return { pages, fullText };
}
