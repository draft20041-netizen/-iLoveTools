import JSZip from 'jszip';
import heic2any from 'heic2any';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import { Document as DocxDocument, HeadingLevel, Packer, PageBreak, Paragraph, TextRun } from 'docx';
import { PDFDocument as CantooPDFDocument } from '@cantoo/pdf-lib';
import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { processImage, type OutputImageFormat } from './imageUtils';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function bytesToBlob(bytes: Uint8Array, mime: string): Blob {
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: mime,
  });
}

async function canvasToJpegBytes(canvas: HTMLCanvasElement, quality = 0.9): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to encode page canvas'))), 'image/jpeg', quality);
  });
  return new Uint8Array(await blob.arrayBuffer());
}

async function canvasesToPdfBlob(canvases: HTMLCanvasElement[], pageWidthPt = 595.28, pageHeightPt = 841.89): Promise<Blob> {
  const doc = await PDFDocument.create();
  for (const c of canvases) {
    const jpgBytes = await canvasToJpegBytes(c, 0.9);
    const img = await doc.embedJpg(jpgBytes);
    const ratio = c.height / Math.max(1, c.width);
    const w = pageWidthPt;
    const h = Math.round(w * ratio * 100) / 100;
    const finalH = ratio > 1.25 && ratio < 1.55 ? pageHeightPt : h;
    const page = doc.addPage([w, finalH]);
    page.drawImage(img, { x: 0, y: 0, width: w, height: finalH });
  }
  const bytes = await doc.save({ useObjectStreams: true });
  return bytesToBlob(bytes, 'application/pdf');
}

/* ==================== 1. HEIC TO JPG / PNG / WEBP ==================== */
export interface HeicConvertResult {
  beforeUrl: string;
  afterUrl: string;
  blob: Blob;
  ext: string;
  width: number;
  height: number;
  originalSize: number;
  outputSize: number;
}

export async function convertHeicFile(
  file: File,
  format: OutputImageFormat = 'image/jpeg',
  quality = 0.9
): Promise<HeicConvertResult> {
  const decoded = await heic2any({
    blob: file,
    toType: 'image/png',
    quality: 1,
  });
  const pngBlob = Array.isArray(decoded) ? decoded[0] : decoded;
  const beforeUrl = URL.createObjectURL(pngBlob);
  const pngFile = new File([pngBlob], file.name.replace(/\.(heic|heif)$/i, '.png'), { type: 'image/png' });
  const out = await processImage(pngFile, {
    format,
    quality,
    backgroundColor: format === 'image/jpeg' ? '#FFFFFF' : undefined,
  });
  return {
    beforeUrl,
    afterUrl: out.dataUrl,
    blob: out.blob,
    ext: out.ext,
    width: out.width,
    height: out.height,
    originalSize: file.size,
    outputSize: out.outputSize,
  };
}

/* ==================== 2. PROTECT PDF (AES-256) ==================== */
export interface ProtectPdfOptions {
  userPassword: string;
  ownerPassword?: string;
  allowPrinting: boolean;
  allowCopying: boolean;
  allowModifying: boolean;
}

export async function protectPdfWithPassword(file: File, opts: ProtectPdfOptions): Promise<Blob> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await CantooPDFDocument.load(bytes);
  doc.encrypt({
    userPassword: opts.userPassword,
    ownerPassword: opts.ownerPassword?.trim() || `${opts.userPassword}_owner_${Date.now()}`,
    algorithm: 'AES-256',
    permissions: {
      printing: opts.allowPrinting ? 'highResolution' : false,
      copying: opts.allowCopying,
      modifying: opts.allowModifying,
      annotating: opts.allowModifying,
      fillingForms: opts.allowModifying,
      contentAccessibility: true,
      documentAssembly: opts.allowModifying,
    },
  });
  const saved = await doc.save({ useObjectStreams: false });
  return bytesToBlob(saved, 'application/pdf');
}

/* ==================== 3. UNLOCK PDF ==================== */
export async function unlockPdfWithPassword(
  file: File,
  password: string,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; mode: 'vector' | 'rendered'; pageCount: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    const src = await CantooPDFDocument.load(bytes, { password });
    const out = await CantooPDFDocument.create();
    const copied = await out.copyPages(src, src.getPageIndices());
    for (const p of copied) out.addPage(p);
    onProgress?.(100);
    const saved = await out.save({ useObjectStreams: true });
    return {
      blob: bytesToBlob(saved, 'application/pdf'),
      mode: 'vector',
      pageCount: copied.length,
    };
  } catch (cantooErr) {
    const msg = cantooErr instanceof Error ? cantooErr.message.toLowerCase() : '';
    if (msg.includes('password') && !password) {
      throw new Error('This PDF requires an open password. Please enter the password and try again.');
    }
    // Fallback to pdfjs-dist decryption (handles complex AES/RC4/crypt filters)
    try {
      const task = pdfjsLib.getDocument({ data: bytes, password });
      const pdf = await task.promise;
      const outDoc = await PDFDocument.create();
      for (let i = 1; i <= pdf.numPages; i += 1) {
        const page = await pdf.getPage(i);
        const vp1 = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        }
        const jpgBytes = await canvasToJpegBytes(canvas, 0.92);
        const jpgImg = await outDoc.embedJpg(jpgBytes);
        const outPage = outDoc.addPage([vp1.width, vp1.height]);
        outPage.drawImage(jpgImg, { x: 0, y: 0, width: vp1.width, height: vp1.height });
        onProgress?.(Math.round((i / pdf.numPages) * 100));
      }
      const saved = await outDoc.save({ useObjectStreams: true });
      return {
        blob: bytesToBlob(saved, 'application/pdf'),
        mode: 'rendered',
        pageCount: pdf.numPages,
      };
    } catch (pdfjsErr) {
      const errText = pdfjsErr instanceof Error ? pdfjsErr.message.toLowerCase() : '';
      if (errText.includes('password') || errText.includes('incorrect')) {
        throw new Error('Incorrect password or unsupported encryption key. Verify the password and retry.');
      }
      throw pdfjsErr instanceof Error ? pdfjsErr : new Error('Unable to unlock this PDF.');
    }
  }
}

/* ==================== 4. PDF TO WORD (.docx) ==================== */
interface TextRunItem {
  str: string;
  x: number;
  y: number;
  fontSize: number;
}

export async function convertPdfToWordDocx(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; pageCount: number; wordCount: number; previewText: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const paragraphs: Paragraph[] = [];
  const previewChunks: string[] = [];
  let totalWords = 0;

  for (let p = 1; p <= pdf.numPages; p += 1) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items: TextRunItem[] = [];
    for (const raw of content.items) {
      if ('str' in raw && raw.str.trim()) {
        const fontSize = Math.abs(raw.transform?.[0] || raw.transform?.[3] || 11);
        items.push({
          str: raw.str,
          x: raw.transform?.[4] ?? 0,
          y: raw.transform?.[5] ?? 0,
          fontSize: fontSize > 0 ? fontSize : 11,
        });
      }
    }

    // Group into lines by Y proximity
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const lines: Array<{ y: number; maxFont: number; parts: TextRunItem[] }> = [];
    for (const it of items) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.y - it.y) <= Math.max(4, it.fontSize * 0.45)) {
        last.parts.push(it);
        last.maxFont = Math.max(last.maxFont, it.fontSize);
      } else {
        lines.push({ y: it.y, maxFont: it.fontSize, parts: [it] });
      }
    }

    const sizes = lines.map((l) => l.maxFont).sort((a, b) => a - b);
    const medianFont = sizes[Math.floor(sizes.length / 2)] || 11;

    if (p > 1) {
      paragraphs.push(new Paragraph({ children: [new PageBreak()] }));
    }

    for (const line of lines) {
      line.parts.sort((a, b) => a.x - b.x);
      let lineText = '';
      let prevEndX = -1;
      for (const part of line.parts) {
        if (prevEndX >= 0 && part.x - prevEndX > 4 && !lineText.endsWith(' ') && !part.str.startsWith(' ')) {
          lineText += ' ';
        }
        lineText += part.str;
        prevEndX = part.x + part.str.length * (part.fontSize * 0.45);
      }
      const clean = lineText.replace(/\s+/g, ' ').trim();
      if (!clean) continue;
      totalWords += clean.split(/\s+/).length;
      if (previewChunks.length < 40) previewChunks.push(clean);

      const isHeading = line.maxFont >= medianFont * 1.35 && clean.length < 120;
      const isSubheading = !isHeading && line.maxFont >= medianFont * 1.16 && clean.length < 120;
      paragraphs.push(
        new Paragraph({
          heading: isHeading ? HeadingLevel.HEADING_1 : isSubheading ? HeadingLevel.HEADING_2 : undefined,
          spacing: { after: 140 },
          children: [
            new TextRun({
              text: clean,
              bold: isHeading || isSubheading,
              size: isHeading ? 30 : isSubheading ? 25 : 22,
            }),
          ],
        })
      );
    }

    onProgress?.(Math.round((p / pdf.numPages) * 100));
  }

  if (paragraphs.length === 0) {
    paragraphs.push(
      new Paragraph({
        children: [new TextRun('No selectable text was detected in this PDF (it may contain scanned images).')],
      })
    );
  }

  const doc = new DocxDocument({
    sections: [{ children: paragraphs }],
  });
  const blob = await Packer.toBlob(doc);
  return {
    blob,
    pageCount: pdf.numPages,
    wordCount: totalWords,
    previewText: previewChunks.join('\n'),
  };
}

/* ==================== 5. WORD (.docx) TO PDF ==================== */
interface StyledBlock {
  kind: 'h1' | 'h2' | 'h3' | 'p' | 'li' | 'table';
  text?: string;
  rows?: string[][];
}

function wrapCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function convertWordToPdf(
  file: File
): Promise<{ blob: Blob; pageCount: number; previewDataUrl: string }> {
  const buf = await file.arrayBuffer();
  const res = await mammoth.convertToHtml({ arrayBuffer: buf });
  const parser = new DOMParser();
  const htmlDoc = parser.parseFromString(res.value || '<p></p>', 'text/html');
  const blocks: StyledBlock[] = [];

  const pushEl = (el: Element) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'h1') {
      const t = (el.textContent || '').trim();
      if (t) blocks.push({ kind: 'h1', text: t });
    } else if (tag === 'h2') {
      const t = (el.textContent || '').trim();
      if (t) blocks.push({ kind: 'h2', text: t });
    } else if (tag === 'h3' || tag === 'h4') {
      const t = (el.textContent || '').trim();
      if (t) blocks.push({ kind: 'h3', text: t });
    } else if (tag === 'ul' || tag === 'ol') {
      el.querySelectorAll(':scope > li').forEach((li, idx) => {
        const t = (li.textContent || '').trim();
        if (t) blocks.push({ kind: 'li', text: `${tag === 'ol' ? `${idx + 1}.` : '•'} ${t}` });
      });
    } else if (tag === 'table') {
      const rows: string[][] = [];
      el.querySelectorAll('tr').forEach((tr) => {
        const cells = Array.from(tr.querySelectorAll('th,td')).map((td) => (td.textContent || '').trim());
        if (cells.length > 0) rows.push(cells);
      });
      if (rows.length > 0) blocks.push({ kind: 'table', rows });
    } else {
      const t = (el.textContent || '').trim();
      if (t) blocks.push({ kind: 'p', text: t });
    }
  };

  Array.from(htmlDoc.body.children).forEach(pushEl);
  if (blocks.length === 0 && htmlDoc.body.textContent?.trim()) {
    blocks.push({ kind: 'p', text: htmlDoc.body.textContent.trim() });
  }

  const pageW = 1240;
  const pageH = 1754;
  const marginX = 96;
  const marginTop = 104;
  const marginBottom = 104;
  const contentW = pageW - marginX * 2;
  const canvases: HTMLCanvasElement[] = [];

  const createPage = () => {
    const c = document.createElement('canvas');
    c.width = pageW;
    c.height = pageH;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageW, pageH);
    canvases.push(c);
    return { canvas: c, ctx, y: marginTop };
  };

  let cur = createPage();
  const ensureSpace = (needed: number) => {
    if (cur.y + needed > pageH - marginBottom) {
      cur = createPage();
    }
  };

  for (const b of blocks) {
    if (b.kind === 'table' && b.rows) {
      const colCount = Math.max(...b.rows.map((r) => r.length), 1);
      const colW = contentW / colCount;
      for (let rIdx = 0; rIdx < b.rows.length; rIdx += 1) {
        const row = b.rows[rIdx];
        const rowH = 44;
        ensureSpace(rowH + 6);
        cur.ctx.fillStyle = rIdx === 0 ? '#F1F5F9' : rIdx % 2 === 1 ? '#FFFFFF' : '#F8FAFC';
        cur.ctx.fillRect(marginX, cur.y, contentW, rowH);
        cur.ctx.strokeStyle = '#CBD5E1';
        cur.ctx.lineWidth = 1.2;
        cur.ctx.strokeRect(marginX, cur.y, contentW, rowH);
        cur.ctx.fillStyle = '#0F172A';
        cur.ctx.font = `${rIdx === 0 ? '600' : '400'} 20px "Inter", system-ui, sans-serif`;
        cur.ctx.textBaseline = 'middle';
        row.forEach((cell, cIdx) => {
          const x = marginX + cIdx * colW;
          if (cIdx > 0) {
            cur.ctx.beginPath();
            cur.ctx.moveTo(x, cur.y);
            cur.ctx.lineTo(x, cur.y + rowH);
            cur.ctx.stroke();
          }
          const clipped = cell.slice(0, 40);
          cur.ctx.fillText(clipped, x + 10, cur.y + rowH / 2, colW - 20);
        });
        cur.y += rowH;
      }
      cur.y += 22;
      continue;
    }

    const txt = b.text || '';
    const fontSize = b.kind === 'h1' ? 38 : b.kind === 'h2' ? 30 : b.kind === 'h3' ? 26 : 23;
    const lineHeight = Math.round(fontSize * 1.48);
    const weight = b.kind === 'h1' || b.kind === 'h2' || b.kind === 'h3' ? '700' : '400';
    cur.ctx.font = `${weight} ${fontSize}px "Inter", system-ui, sans-serif`;
    cur.ctx.fillStyle = b.kind === 'h1' ? '#0F172A' : b.kind === 'h2' ? '#1E293B' : '#334155';
    cur.ctx.textBaseline = 'top';

    const indent = b.kind === 'li' ? 26 : 0;
    const lines = wrapCanvasLines(cur.ctx, txt, contentW - indent);
    for (const ln of lines) {
      ensureSpace(lineHeight + 4);
      cur.ctx.fillText(ln, marginX + indent, cur.y);
      cur.y += lineHeight;
    }
    cur.y += b.kind === 'h1' ? 18 : b.kind === 'li' ? 8 : 16;
  }

  const blob = await canvasesToPdfBlob(canvases, 595.28, 841.89);
  return {
    blob,
    pageCount: canvases.length,
    previewDataUrl: canvases[0].toDataURL('image/jpeg', 0.86),
  };
}

/* ==================== 6. PDF TO EXCEL (.xlsx) ==================== */
export async function convertPdfToExcel(
  file: File,
  combineSheets = false,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; pageCount: number; rowCount: number; previewRows: string[][] }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const wb = XLSX.utils.book_new();
  const combinedRows: string[][] = [];
  const previewRows: string[][] = [];
  let totalRows = 0;

  for (let p = 1; p <= pdf.numPages; p += 1) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items: TextRunItem[] = [];
    for (const raw of content.items) {
      if ('str' in raw && raw.str.trim()) {
        items.push({
          str: raw.str.trim(),
          x: raw.transform?.[4] ?? 0,
          y: raw.transform?.[5] ?? 0,
          fontSize: Math.abs(raw.transform?.[0] || 10),
        });
      }
    }

    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows: TextRunItem[][] = [];
    for (const it of items) {
      const prevRow = rows[rows.length - 1];
      if (prevRow && Math.abs(prevRow[0].y - it.y) <= 4.5) {
        prevRow.push(it);
      } else {
        rows.push([it]);
      }
    }

    const sheetRows: string[][] = rows.map((row) => {
      row.sort((a, b) => a.x - b.x);
      const cells: string[] = [];
      let currentCell = '';
      let lastEndX = -1;
      for (const item of row) {
        const gap = lastEndX >= 0 ? item.x - lastEndX : 0;
        if (lastEndX >= 0 && gap > 14) {
          cells.push(currentCell.trim());
          currentCell = item.str;
        } else {
          currentCell = currentCell ? `${currentCell} ${item.str}` : item.str;
        }
        lastEndX = item.x + item.str.length * Math.max(4, item.fontSize * 0.48);
      }
      if (currentCell.trim()) cells.push(currentCell.trim());
      return cells;
    });

    totalRows += sheetRows.length;
    if (previewRows.length < 18) {
      previewRows.push(...sheetRows.slice(0, 18 - previewRows.length));
    }

    if (combineSheets) {
      if (p > 1 && sheetRows.length > 0) combinedRows.push([]);
      combinedRows.push(...sheetRows);
    } else {
      const ws = XLSX.utils.aoa_to_sheet(sheetRows.length ? sheetRows : [['No text detected']]);
      XLSX.utils.book_append_sheet(wb, ws, `Page_${p}`);
    }

    onProgress?.(Math.round((p / pdf.numPages) * 100));
  }

  if (combineSheets) {
    const ws = XLSX.utils.aoa_to_sheet(combinedRows.length ? combinedRows : [['No text detected']]);
    XLSX.utils.book_append_sheet(wb, ws, 'Extracted_Tables');
  }

  const outArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return {
    blob: new Blob([outArray], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    pageCount: pdf.numPages,
    rowCount: totalRows,
    previewRows,
  };
}

/* ==================== 7. EXCEL (.xlsx / .xls / .csv) TO PDF ==================== */
export async function convertExcelToPdf(
  file: File,
  landscape = true
): Promise<{ blob: Blob; sheetCount: number; pageCount: number; previewDataUrl: string }> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetNames = wb.SheetNames;

  const pageW = landscape ? 1754 : 1240;
  const pageH = landscape ? 1240 : 1754;
  const marginX = 64;
  const marginY = 72;
  const contentW = pageW - marginX * 2;
  const canvases: HTMLCanvasElement[] = [];

  for (const name of sheetNames) {
    const sheet = wb.Sheets[name];
    const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as Array<Array<unknown>>;
    const rows = rawRows
      .filter((r) => r.some((c) => String(c ?? '').trim() !== ''))
      .map((r) => r.map((c) => String(c ?? '')));

    const maxCols = Math.max(1, ...rows.map((r) => r.length));
    const displayCols = Math.min(maxCols, 12);
    const colW = contentW / displayCols;
    const rowH = 38;

    let idx = 0;
    const totalRows = Math.max(1, rows.length);
    while (idx < totalRows) {
      const c = document.createElement('canvas');
      c.width = pageW;
      c.height = pageH;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, pageW, pageH);

      // Header title
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 24px "Inter", system-ui, sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(name, marginX, marginY - 36);

      let y = marginY;
      while (idx < rows.length && y + rowH <= pageH - marginY) {
        const row = rows[idx];
        const isHeader = idx === 0;
        ctx.fillStyle = isHeader ? '#E2E8F0' : idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
        ctx.fillRect(marginX, y, contentW, rowH);
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.strokeRect(marginX, y, contentW, rowH);
        ctx.fillStyle = '#0F172A';
        ctx.font = `${isHeader ? '700' : '400'} 16px "Inter", system-ui, sans-serif`;
        ctx.textBaseline = 'middle';

        for (let col = 0; col < displayCols; col += 1) {
          const x = marginX + col * colW;
          if (col > 0) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + rowH);
            ctx.stroke();
          }
          const val = (row[col] ?? '').slice(0, 32);
          ctx.fillText(val, x + 8, y + rowH / 2, colW - 16);
        }
        y += rowH;
        idx += 1;
      }

      if (rows.length === 0) {
        ctx.fillStyle = '#64748B';
        ctx.font = '400 20px "Inter", system-ui, sans-serif';
        ctx.fillText('(Empty sheet)', marginX, marginY + 12);
        idx = 1;
      }
      canvases.push(c);
    }
  }

  const blob = await canvasesToPdfBlob(canvases, landscape ? 841.89 : 595.28, landscape ? 595.28 : 841.89);
  return {
    blob,
    sheetCount: sheetNames.length,
    pageCount: canvases.length,
    previewDataUrl: canvases[0]?.toDataURL('image/jpeg', 0.86) || '',
  };
}

/* ==================== 8. PDF TO POWERPOINT (.pptx) ==================== */
export async function convertPdfToPowerpoint(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; slideCount: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const pptx = new PptxGenJS();

  const firstPage = await pdf.getPage(1);
  const firstVp = firstPage.getViewport({ scale: 1 });
  const isWide = firstVp.width >= firstVp.height;
  const slideW = isWide ? 13.333 : 7.5;
  const slideH = isWide ? 7.5 : 10;
  pptx.defineLayout({ name: 'CUSTOM_PDF', width: slideW, height: slideH });
  pptx.layout = 'CUSTOM_PDF';

  for (let p = 1; p <= pdf.numPages; p += 1) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    }
    const imgData = canvas.toDataURL('image/png');
    const slide = pptx.addSlide();
    const imgAspect = canvas.width / Math.max(1, canvas.height);
    const slideAspect = slideW / slideH;
    let w = slideW;
    let h = slideH;
    let x = 0;
    let y = 0;
    if (imgAspect > slideAspect) {
      h = slideW / imgAspect;
      y = (slideH - h) / 2;
    } else {
      w = slideH * imgAspect;
      x = (slideW - w) / 2;
    }
    slide.addImage({ data: imgData, x, y, w, h });
    onProgress?.(Math.round((p / pdf.numPages) * 100));
  }

  const out = (await pptx.write({ outputType: 'blob' })) as Blob;
  return { blob: out, slideCount: pdf.numPages };
}

/* ==================== 9. POWERPOINT (.pptx) TO PDF ==================== */
function getSlideSortKey(name: string): number {
  const m = name.match(/slide(\d+)\.xml$/i);
  return m ? Number(m[1]) : 9999;
}

export async function convertPowerpointToPdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; slideCount: number; previewDataUrl: string }> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const parser = new DOMParser();

  // Default 16:9 slide size in EMUs (12192000 x 6858000)
  let emuW = 12192000;
  let emuH = 6858000;
  const presXml = await zip.file('ppt/presentation.xml')?.async('string');
  if (presXml) {
    const presDoc = parser.parseFromString(presXml, 'application/xml');
    const sldSz = presDoc.getElementsByTagName('p:sldSz')[0];
    if (sldSz) {
      const cx = Number(sldSz.getAttribute('cx'));
      const cy = Number(sldSz.getAttribute('cy'));
      if (cx > 0 && cy > 0) {
        emuW = cx;
        emuH = cy;
      }
    }
  }

  const slidePaths = Object.keys(zip.files)
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
    .sort((a, b) => getSlideSortKey(a) - getSlideSortKey(b));

  if (slidePaths.length === 0) {
    throw new Error('No slides found. Please upload a valid .pptx presentation file.');
  }

  const canvasW = 1600;
  const canvasH = Math.max(600, Math.round((emuH / emuW) * canvasW));
  const canvases: HTMLCanvasElement[] = [];

  for (let i = 0; i < slidePaths.length; i += 1) {
    const slidePath = slidePaths[i];
    const slideXml = await zip.file(slidePath)!.async('string');
    const slideDoc = parser.parseFromString(slideXml, 'application/xml');

    // Load relationships for embedded media images
    const relsPath = slidePath.replace('ppt/slides/', 'ppt/slides/_rels/') + '.rels';
    const relMap: Record<string, string> = {};
    const relsXml = await zip.file(relsPath)?.async('string');
    if (relsXml) {
      const relsDoc = parser.parseFromString(relsXml, 'application/xml');
      Array.from(relsDoc.getElementsByTagName('Relationship')).forEach((rel) => {
        const id = rel.getAttribute('Id');
        const target = rel.getAttribute('Target');
        if (id && target) {
          relMap[id] = target.replace(/^(\.\.\/)+/, 'ppt/');
        }
      });
    }

    const c = document.createElement('canvas');
    c.width = canvasW;
    c.height = canvasH;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Background solid color if present
    const bgClr = slideDoc.getElementsByTagName('p:bg')[0]?.getElementsByTagName('a:srgbClr')[0]?.getAttribute('val');
    if (bgClr && /^[0-9A-Fa-f]{6}$/.test(bgClr)) {
      ctx.fillStyle = `#${bgClr}`;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    // Draw embedded pictures
    const pics = Array.from(slideDoc.getElementsByTagName('p:pic'));
    for (const pic of pics) {
      const blip = pic.getElementsByTagName('a:blip')[0];
      const embedId = blip?.getAttribute('r:embed') || '';
      const mediaPath = relMap[embedId];
      const mediaFile = mediaPath ? zip.file(mediaPath) : null;
      const xfrm = pic.getElementsByTagName('a:xfrm')[0];
      const off = xfrm?.getElementsByTagName('a:off')[0];
      const ext = xfrm?.getElementsByTagName('a:ext')[0];
      const x = ((Number(off?.getAttribute('x')) || 0) / emuW) * canvasW;
      const y = ((Number(off?.getAttribute('y')) || 0) / emuH) * canvasH;
      const w = ((Number(ext?.getAttribute('cx')) || emuW * 0.4) / emuW) * canvasW;
      const h = ((Number(ext?.getAttribute('cy')) || emuH * 0.4) / emuH) * canvasH;
      if (mediaFile) {
        try {
          const mediaBlob = await mediaFile.async('blob');
          const url = URL.createObjectURL(mediaBlob);
          await new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              ctx.drawImage(img, x, y, w, h);
              URL.revokeObjectURL(url);
              resolve();
            };
            img.onerror = () => {
              URL.revokeObjectURL(url);
              resolve();
            };
            img.src = url;
          });
        } catch {
          // ignore unreadable media
        }
      }
    }

    // Draw shapes / text boxes
    const shapes = Array.from(slideDoc.getElementsByTagName('p:sp'));
    for (const sp of shapes) {
      const xfrm = sp.getElementsByTagName('a:xfrm')[0];
      const off = xfrm?.getElementsByTagName('a:off')[0];
      const ext = xfrm?.getElementsByTagName('a:ext')[0];
      const x = ((Number(off?.getAttribute('x')) || 457200) / emuW) * canvasW;
      const y = ((Number(off?.getAttribute('y')) || 457200) / emuH) * canvasH;
      const w = Math.max(180, ((Number(ext?.getAttribute('cx')) || emuW * 0.8) / emuW) * canvasW);

      const spFill = sp.getElementsByTagName('p:spPr')[0]?.getElementsByTagName('a:solidFill')[0]?.getElementsByTagName('a:srgbClr')[0]?.getAttribute('val');
      const boxH = ((Number(ext?.getAttribute('cy')) || 0) / emuH) * canvasH;
      if (spFill && /^[0-9A-Fa-f]{6}$/.test(spFill) && boxH > 0) {
        ctx.fillStyle = `#${spFill}`;
        ctx.fillRect(x, y, w, boxH);
      }

      const paras = Array.from(sp.getElementsByTagName('a:p'));
      let textY = y + 10;
      for (const pEl of paras) {
        const runs = Array.from(pEl.getElementsByTagName('a:r'));
        const text = Array.from(pEl.getElementsByTagName('a:t'))
          .map((t) => t.textContent || '')
          .join('')
          .trim();
        if (!text) {
          textY += 18;
          continue;
        }
        const rPr = runs[0]?.getElementsByTagName('a:rPr')[0];
        const szAttr = Number(rPr?.getAttribute('sz') || 0);
        const fontPt = szAttr > 0 ? Math.round((szAttr / 100) * 1.45) : 26;
        const bold = rPr?.getAttribute('b') === '1';
        const clr = rPr?.getElementsByTagName('a:srgbClr')[0]?.getAttribute('val');
        ctx.fillStyle = clr && /^[0-9A-Fa-f]{6}$/.test(clr) ? `#${clr}` : bgClr === '000000' ? '#FFFFFF' : '#0F172A';
        ctx.font = `${bold ? '700' : '400'} ${Math.max(14, Math.min(72, fontPt))}px "Inter", system-ui, sans-serif`;
        ctx.textBaseline = 'top';
        const wrapped = wrapCanvasLines(ctx, text, Math.max(100, w - 16));
        const lh = Math.round(Math.max(18, fontPt * 1.35));
        for (const ln of wrapped) {
          ctx.fillText(ln, x + 8, textY);
          textY += lh;
        }
        textY += 6;
      }
    }

    canvases.push(c);
    onProgress?.(Math.round(((i + 1) / slidePaths.length) * 100));
  }

  const pdfPtW = 792;
  const pdfPtH = Math.round((canvasH / canvasW) * pdfPtW);
  const blob = await canvasesToPdfBlob(canvases, pdfPtW, pdfPtH);
  return {
    blob,
    slideCount: canvases.length,
    previewDataUrl: canvases[0]?.toDataURL('image/jpeg', 0.86) || '',
  };
}
