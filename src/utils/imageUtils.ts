import JSZip from 'jszip';

export type OutputImageFormat = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif';

export interface ImageFilterOptions {
  brightness?: number; // 0 - 200 (100 = normal)
  contrast?: number; // 0 - 200 (100 = normal)
  saturate?: number; // 0 - 200 (100 = normal)
  blur?: number; // 0 - 25 px (0 = normal)
  grayscale?: number; // 0 - 100 %
  sepia?: number; // 0 - 100 %
  hueRotate?: number; // -180 - 180 deg
  vignette?: number; // 0 - 100 %
}

export const DEFAULT_IMAGE_FILTERS: Required<ImageFilterOptions> = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  blur: 0,
  grayscale: 0,
  sepia: 0,
  hueRotate: 0,
  vignette: 0,
};

export function hasActiveImageFilters(filters?: ImageFilterOptions): boolean {
  if (!filters) return false;
  return (
    (filters.brightness ?? 100) !== 100 ||
    (filters.contrast ?? 100) !== 100 ||
    (filters.saturate ?? 100) !== 100 ||
    (filters.blur ?? 0) !== 0 ||
    (filters.grayscale ?? 0) !== 0 ||
    (filters.sepia ?? 0) !== 0 ||
    (filters.hueRotate ?? 0) !== 0 ||
    (filters.vignette ?? 0) !== 0
  );
}

export function buildCanvasFilterString(filters?: ImageFilterOptions): string {
  if (!filters) return 'none';
  const parts: string[] = [];
  const brightness = filters.brightness ?? 100;
  const contrast = filters.contrast ?? 100;
  const saturate = filters.saturate ?? 100;
  const grayscale = filters.grayscale ?? 0;
  const sepia = filters.sepia ?? 0;
  const hueRotate = filters.hueRotate ?? 0;
  const blur = filters.blur ?? 0;

  if (brightness !== 100) parts.push(`brightness(${brightness}%)`);
  if (contrast !== 100) parts.push(`contrast(${contrast}%)`);
  if (saturate !== 100) parts.push(`saturate(${saturate}%)`);
  if (grayscale !== 0) parts.push(`grayscale(${grayscale}%)`);
  if (sepia !== 0) parts.push(`sepia(${sepia}%)`);
  if (hueRotate !== 0) parts.push(`hue-rotate(${hueRotate}deg)`);
  if (blur > 0) parts.push(`blur(${blur}px)`);

  return parts.length ? parts.join(' ') : 'none';
}

export function applyVignetteOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  intensity: number
) {
  if (intensity <= 0) return;
  const alpha = Math.min(0.92, Math.max(0, intensity / 100));
  const cx = width / 2;
  const cy = height / 2;
  const outerR = Math.sqrt(cx * cx + cy * cy);
  const innerR = outerR * 0.35;
  const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(0,0,0,${alpha.toFixed(3)})`);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

export interface ProcessedImageResult {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
  mime: string;
  ext: string;
  originalSize: number;
  outputSize: number;
}

export function loadImageElement(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Unable to read image "${file.name}".`));
    };
    img.src = url;
  });
}

export function mimeToExt(mime: string): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/avif') return 'avif';
  return 'jpg';
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) {
          resolve(b);
        } else {
          // Fallback to PNG if browser doesn't support AVIF encoding
          canvas.toBlob((fb) => (fb ? resolve(fb) : reject(new Error('Encoding failed.'))), 'image/png');
        }
      },
      mime,
      mime === 'image/png' ? undefined : quality
    );
  });
}

export function supportsAvifEncoding(): boolean {
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 1;
  return c.toDataURL('image/avif').startsWith('data:image/avif');
}

export async function processImage(
  file: File,
  options: {
    format?: OutputImageFormat;
    quality?: number;
    width?: number;
    height?: number;
    backgroundColor?: string;
    rotateDeg?: number;
    flipH?: boolean;
    flipV?: boolean;
    crop?: { x: number; y: number; w: number; h: number };
    filters?: ImageFilterOptions;
  }
): Promise<ProcessedImageResult> {
  const { img, url } = await loadImageElement(file);
  try {
    const format: OutputImageFormat =
      options.format ||
      (file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/avif'
        ? (file.type as OutputImageFormat)
        : 'image/jpeg');

    const sx = options.crop ? Math.max(0, Math.round(options.crop.x)) : 0;
    const sy = options.crop ? Math.max(0, Math.round(options.crop.y)) : 0;
    const sw = options.crop ? Math.max(1, Math.min(img.naturalWidth - sx, Math.round(options.crop.w))) : img.naturalWidth;
    const sh = options.crop ? Math.max(1, Math.min(img.naturalHeight - sy, Math.round(options.crop.h))) : img.naturalHeight;

    const targetW = options.width ? Math.max(1, Math.round(options.width)) : sw;
    const targetH = options.height ? Math.max(1, Math.round(options.height)) : sh;

    const rad = ((options.rotateDeg || 0) * Math.PI) / 180;
    const sin = Math.abs(Math.sin(rad));
    const cos = Math.abs(Math.cos(rad));
    const canvasW = options.rotateDeg ? Math.max(1, Math.round(targetW * cos + targetH * sin)) : targetW;
    const canvasH = options.rotateDeg ? Math.max(1, Math.round(targetW * sin + targetH * cos)) : targetH;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable.');

    if (format === 'image/jpeg' || options.backgroundColor) {
      ctx.fillStyle = options.backgroundColor || '#FFFFFF';
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.save();
    ctx.translate(canvasW / 2, canvasH / 2);
    if (options.rotateDeg) ctx.rotate(rad);
    ctx.scale(options.flipH ? -1 : 1, options.flipV ? -1 : 1);
    const filterStr = buildCanvasFilterString(options.filters);
    if (filterStr !== 'none') {
      ctx.filter = filterStr;
    }
    ctx.drawImage(img, sx, sy, sw, sh, -targetW / 2, -targetH / 2, targetW, targetH);
    ctx.restore();
    ctx.filter = 'none';

    if (options.filters?.vignette && options.filters.vignette > 0) {
      applyVignetteOverlay(ctx, canvasW, canvasH, options.filters.vignette);
    }

    const blob = await canvasToBlob(canvas, format, options.quality ?? 0.82);
    const dataUrl = URL.createObjectURL(blob);
    return {
      blob,
      dataUrl,
      width: canvasW,
      height: canvasH,
      mime: blob.type || format,
      ext: mimeToExt(blob.type || format),
      originalSize: file.size,
      outputSize: blob.size,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function removeBackgroundColor(
  file: File,
  options: {
    targetRgb: [number, number, number];
    tolerance: number;
    edgeSoftness: number;
    mode: 'edge' | 'global';
  }
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const { img, url } = await loadImageElement(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable.');
    ctx.drawImage(img, 0, 0);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    const [tr, tg, tb] = options.targetRgb;
    const maxDist = (options.tolerance / 100) * 441.67;
    const feather = Math.max(1, (options.edgeSoftness / 100) * 100);
    const w = canvas.width;
    const h = canvas.height;

    const colorDist = (idx: number) => {
      const dr = data[idx] - tr;
      const dg = data[idx + 1] - tg;
      const db = data[idx + 2] - tb;
      return Math.sqrt(dr * dr + dg * dg + db * db);
    };

    if (options.mode === 'global') {
      for (let i = 0; i < data.length; i += 4) {
        const d = colorDist(i);
        if (d <= maxDist) {
          data[i + 3] = 0;
        } else if (d < maxDist + feather) {
          const factor = (d - maxDist) / feather;
          data[i + 3] = Math.round(data[i + 3] * factor);
        }
      }
    } else {
      // Flood fill from the 4 edges so interior matching pixels stay preserved
      const visited = new Uint8Array(w * h);
      const queue: number[] = [];
      const enqueue = (x: number, y: number) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const p = y * w + x;
        if (visited[p]) return;
        const d = colorDist(p * 4);
        if (d <= maxDist + feather) {
          visited[p] = 1;
          queue.push(p);
        }
      };

      for (let x = 0; x < w; x += 1) {
        enqueue(x, 0);
        enqueue(x, h - 1);
      }
      for (let y = 0; y < h; y += 1) {
        enqueue(0, y);
        enqueue(w - 1, y);
      }

      let head = 0;
      while (head < queue.length) {
        const p = queue[head++];
        const x = p % w;
        const y = Math.floor(p / w);
        const idx = p * 4;
        const d = colorDist(idx);
        if (d <= maxDist) {
          data[idx + 3] = 0;
          enqueue(x - 1, y);
          enqueue(x + 1, y);
          enqueue(x, y - 1);
          enqueue(x, y + 1);
        } else {
          const factor = (d - maxDist) / feather;
          data[idx + 3] = Math.round(data[idx + 3] * factor);
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    const blob = await canvasToBlob(canvas, 'image/png');
    return {
      blob,
      dataUrl: URL.createObjectURL(blob),
      width: w,
      height: h,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function generateFaviconPack(file: File): Promise<{
  zipBlob: Blob;
  previews: Array<{ size: number; name: string; dataUrl: string }>;
}> {
  const { img, url } = await loadImageElement(file);
  try {
    const sizes = [16, 32, 48, 180, 192, 512];
    const zip = new JSZip();
    const previews: Array<{ size: number; name: string; dataUrl: string }> = [];
    let ico32Bytes: Uint8Array | null = null;

    for (const size of sizes) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        // Center-crop square
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - side) / 2;
        const sy = (img.naturalHeight - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
      }
      const blob = await canvasToBlob(canvas, 'image/png');
      const name =
        size === 180
          ? 'apple-touch-icon.png'
          : size === 192
            ? 'android-chrome-192x192.png'
            : size === 512
              ? 'android-chrome-512x512.png'
              : `favicon-${size}x${size}.png`;
      zip.file(name, blob);
      if (size === 32) {
        ico32Bytes = new Uint8Array(await blob.arrayBuffer());
      }
      previews.push({ size, name, dataUrl: canvas.toDataURL('image/png') });
    }

    // Wrap 32x32 PNG into valid ICO container
    if (ico32Bytes) {
      const header = new Uint8Array(22 + ico32Bytes.length);
      const view = new DataView(header.buffer);
      view.setUint16(0, 0, true); // reserved
      view.setUint16(2, 1, true); // ICO type
      view.setUint16(4, 1, true); // image count
      header[6] = 32; // width
      header[7] = 32; // height
      header[8] = 0; // colors
      header[9] = 0; // reserved
      view.setUint16(10, 1, true); // planes
      view.setUint16(12, 32, true); // bpp
      view.setUint32(14, ico32Bytes.length, true); // size
      view.setUint32(18, 22, true); // offset
      header.set(ico32Bytes, 22);
      zip.file('favicon.ico', header);
    }

    const manifest = {
      name: 'My Website',
      icons: [
        { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
    };
    zip.file('site.webmanifest', JSON.stringify(manifest, null, 2));

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    return { zipBlob, previews };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function zipFiles(items: Array<{ name: string; blob: Blob }>): Promise<Blob> {
  const zip = new JSZip();
  for (const item of items) {
    zip.file(item.name, item.blob);
  }
  return zip.generateAsync({ type: 'blob' });
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}
