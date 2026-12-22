import JSZip from 'jszip';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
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
