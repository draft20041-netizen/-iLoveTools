import { useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { AdUnitType } from '../types';

export type AdPlacementId = 'home_banner' | 'tool_top' | 'tool_bottom' | 'tool_sidebar' | 'mobile_inline';

interface AdUnitProps {
  slotId: AdPlacementId;
  className?: string;
}

interface RenderableAdUnit {
  id: string;
  name: string;
  type: AdUnitType;
  adSlotId: string;
  customCode: string;
  desktopCode?: string;
  desktopMinHeight?: number;
  fallbackToBanner?: boolean;
  imageUrl: string;
  linkUrl: string;
  imageAlt: string;
  minHeight: number;
  format?: 'horizontal' | 'rectangle' | 'vertical' | 'fluid';
}

export function isSafeAdUrl(raw?: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function inferHtmlAdHeight(code: string, fallback: number): number {
  if (!code) return fallback;
  const keyMatch = code.match(/['"]?height['"]?\s*:\s*['"]?(\d{2,3})['"]?/i);
  if (keyMatch) {
    const parsed = Number(keyMatch[1]);
    if (parsed >= 40 && parsed <= 600) return parsed;
  }
  const attrMatch = code.match(/\bheight\s*=\s*["']?(\d{2,3})(?:px)?["']?/i);
  if (attrMatch) {
    const parsed = Number(attrMatch[1]);
    if (parsed >= 40 && parsed <= 600) return parsed;
  }
  return fallback;
}

function hashAdCode(raw: string): string {
  let h = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    h = ((h << 5) + h) ^ raw.charCodeAt(i);
  }
  return (h >>> 0).toString(36);
}

export function buildAdSrcDoc(rawCode: string, frameId?: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="referrer" content="no-referrer-when-downgrade" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      text-align: center;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .ad-slot-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      max-width: 100%;
      margin: 0 auto;
    }
    img, iframe {
      max-width: 100%;
      border: 0;
      display: block;
      margin: 0 auto;
    }
  </style>
</head>
<body>
  <div class="ad-slot-inner">${rawCode}</div>
  ${
    frameId
      ? `<script>
  (function(){
    var fid = ${JSON.stringify(frameId)};
    var box = document.querySelector('.ad-slot-inner');
    function sendHeight(){
      if (!box) return;
      var h = Math.round(box.getBoundingClientRect().height);
      if (h >= 36 && h <= 600) {
        try { window.parent.postMessage({ type: 'ilovetools_ad_resize', frameId: fid, height: h }, window.location.origin); } catch(e){}
      }
    }
    window.addEventListener('load', sendHeight);
    if (typeof ResizeObserver !== 'undefined' && box) {
      new ResizeObserver(sendHeight).observe(box);
    }
    setTimeout(sendHeight, 400);
    setTimeout(sendHeight, 1400);
  })();
  </script>`
      : ''
  }
</body>
</html>`;
}

function AdSenseBlock({
  clientId,
  slotId,
  format,
  minHeight,
}: {
  clientId: string;
  slotId: string;
  format?: 'horizontal' | 'rectangle' | 'vertical' | 'fluid';
  minHeight: number;
}) {
  const insRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!clientId || !slotId) return;
    const scriptId = 'adsbygoogle-js-loader';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
      document.head.appendChild(s);
    }
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // safe no-op if ad blocker active
    }
  }, [clientId, slotId]);

  return (
    <div
      className="overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900"
      style={{ minHeight: `${minHeight}px` }}
    >
      <ins
        ref={insRef}
        className="adsbygoogle block"
        data-ad-client={clientId}
        data-ad-slot={slotId}
        data-ad-format={format === 'rectangle' ? 'rectangle' : 'auto'}
        data-full-width-responsive="true"
      />
    </div>
  );
}

export function AdSandboxFrame({
  code,
  title,
  minHeight,
  unitId,
  variant = 'default',
}: {
  code: string;
  title: string;
  minHeight: number;
  unitId?: string;
  variant?: 'default' | 'desktop';
}) {
  const frameId = useId();
  const baseHeight = Math.max(50, Math.min(600, minHeight));
  const [measuredHeight, setMeasuredHeight] = useState<number>(baseHeight);

  useEffect(() => {
    setMeasuredHeight(baseHeight);
  }, [baseHeight, code, unitId, variant]);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (typeof window !== 'undefined' && ev.origin !== window.location.origin) return;
      const data = ev.data as { type?: string; frameId?: string; height?: number } | null;
      if (
        data &&
        data.type === 'ilovetools_ad_resize' &&
        data.frameId === frameId &&
        typeof data.height === 'number' &&
        data.height >= 44 &&
        data.height <= 600
      ) {
        setMeasuredHeight(Math.round(data.height));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [frameId]);

  const heightPx = Math.max(50, measuredHeight);
  const frameSrc = unitId
    ? `/api/ad-frame/${encodeURIComponent(unitId)}?v=${hashAdCode(code)}&fid=${encodeURIComponent(frameId)}${
        variant === 'desktop' ? '&variant=desktop' : ''
      }`
    : undefined;

  return (
    <div
      className="overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center"
      style={{ height: `${heightPx}px` }}
    >
      <iframe
        key={frameSrc || hashAdCode(code)}
        title={title}
        src={frameSrc}
        srcDoc={frameSrc ? undefined : buildAdSrcDoc(code, frameId)}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
        referrerPolicy="no-referrer-when-downgrade"
        className="w-full border-0 block"
        style={{ height: `${heightPx}px` }}
      />
    </div>
  );
}

export function AdImageBanner({
  imageUrl,
  linkUrl,
  imageAlt,
  minHeight,
}: {
  imageUrl: string;
  linkUrl: string;
  imageAlt: string;
  minHeight: number;
}) {
  const safeImg = isSafeAdUrl(imageUrl) ? imageUrl.trim() : '';
  const safeLink = isSafeAdUrl(linkUrl) ? linkUrl.trim() : '';
  if (!safeImg) return null;

  const imgEl = (
    <img
      src={safeImg}
      alt={imageAlt || 'Sponsored advertisement'}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className="max-w-full w-auto h-auto mx-auto block object-contain rounded-md"
      style={{ maxHeight: `${Math.max(50, minHeight)}px` }}
    />
  );

  return (
    <div
      className="overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 flex items-center justify-center"
      style={{ minHeight: `${Math.max(40, minHeight)}px` }}
    >
      {safeLink ? (
        <a
          href={safeLink}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="inline-flex items-center justify-center max-w-full focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-md"
        >
          {imgEl}
        </a>
      ) : (
        imgEl
      )}
    </div>
  );
}

function isUnitConfigured(unit: RenderableAdUnit, adsenseClientId: string, fallbackCode = ''): boolean {
  if (unit.type === 'html') {
    return Boolean(
      unit.customCode?.trim() ||
        unit.desktopCode?.trim() ||
        (unit.id === 'tool_sidebar' && unit.fallbackToBanner !== false && fallbackCode.trim())
    );
  }
  if (unit.type === 'image') return isSafeAdUrl(unit.imageUrl);
  return Boolean(adsenseClientId?.trim() && unit.adSlotId?.trim());
}

function SingleAdRender({
  unit,
  adsenseClientId,
  fallbackCode = '',
  adLabel = 'Advertisement',
}: {
  unit: RenderableAdUnit;
  adsenseClientId: string;
  fallbackCode?: string;
  adLabel?: string;
}) {
  const isHorizontal = unit.format === 'horizontal';
  const usingSidebarFallback = Boolean(
    unit.id === 'tool_sidebar' && !unit.customCode?.trim() && unit.fallbackToBanner !== false && fallbackCode.trim()
  );
  const effectiveDefaultCode =
    unit.customCode?.trim() ||
    (usingSidebarFallback ? fallbackCode.trim() : '');
  const hasExplicitDesktopCode = Boolean(unit.desktopCode?.trim());
  const effectiveDesktopCode = unit.desktopCode?.trim() || effectiveDefaultCode;

  const mobileHeight = inferHtmlAdHeight(
    effectiveDefaultCode,
    usingSidebarFallback ? 50 : unit.minHeight || (unit.format === 'rectangle' ? 250 : 50)
  );
  const desktopHeight = hasExplicitDesktopCode
    ? unit.desktopMinHeight || inferHtmlAdHeight(effectiveDesktopCode, 90)
    : mobileHeight;

  return (
    <div className="w-full" aria-label={`${adLabel}: ${unit.name}`}>
      <div className="mb-0.5 text-[10px] font-medium tracking-wide text-[#94A3B8] dark:text-slate-500 text-center leading-tight">
        {adLabel}
      </div>
      {unit.type === 'html' && isHorizontal && (
        <>
          <div className="hidden md:block">
            <AdSandboxFrame
              code={effectiveDesktopCode}
              title={`Advertisement - ${unit.name} (Desktop)`}
              minHeight={desktopHeight}
              unitId={unit.id}
              variant="desktop"
            />
          </div>
          <div className="md:hidden">
            <AdSandboxFrame
              code={effectiveDefaultCode}
              title={`Advertisement - ${unit.name} (Mobile)`}
              minHeight={mobileHeight}
              unitId={unit.id}
            />
          </div>
        </>
      )}
      {unit.type === 'html' && !isHorizontal && (
        <AdSandboxFrame
          code={effectiveDefaultCode}
          title={`Advertisement - ${unit.name}`}
          minHeight={mobileHeight}
          unitId={unit.id}
        />
      )}
      {unit.type === 'image' && (
        <AdImageBanner
          imageUrl={unit.imageUrl}
          linkUrl={unit.linkUrl}
          imageAlt={unit.imageAlt || unit.name}
          minHeight={unit.minHeight || 90}
        />
      )}
      {unit.type === 'adsense' && (
        <AdSenseBlock
          clientId={adsenseClientId}
          slotId={unit.adSlotId}
          format={unit.format}
          minHeight={unit.minHeight || 90}
        />
      )}
    </div>
  );
}

export function AdUnit({ slotId, className = '' }: AdUnitProps) {
  const { adConfig, pathname, tx } = useApp();
  const containerRef = useRef<HTMLElement>(null);
  const trackedKeyRef = useRef<string>('');

  const slot = adConfig.slots[slotId];
  const fallbackBannerCode = adConfig.slots.home_banner?.customCode || '';
  const customUnits = (adConfig.customUnits || []).filter(
    (u) => u.enabled && u.placement === slotId && isUnitConfigured(u, adConfig.adsenseClientId, fallbackBannerCode)
  );

  const primaryActive = Boolean(
    adConfig.enabled && slot?.enabled && isUnitConfigured(slot, adConfig.adsenseClientId, fallbackBannerCode)
  );
  const showPrimaryPlaceholder = Boolean(adConfig.enabled && slot?.enabled && !primaryActive && adConfig.showPlaceholders);
  const hasRealAd = adConfig.enabled && (primaryActive || customUnits.length > 0);

  useEffect(() => {
    if (!hasRealAd || pathname === '/admin') return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const trackKey = `${slotId}:${pathname}`;
    if (trackedKeyRef.current === trackKey) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && trackedKeyRef.current !== trackKey) {
          trackedKeyRef.current = trackKey;
          fetch('/api/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'ad_impression', slotId, path: pathname }),
          }).catch(() => {});
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasRealAd, slotId, pathname]);

  if (!adConfig.enabled) return null;

  if (!primaryActive && !showPrimaryPlaceholder && customUnits.length === 0) {
    return null;
  }

  const isSidebar = slot?.format === 'rectangle';

  const handleAdClick = () => {
    if (!hasRealAd || pathname === '/admin') return;
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'ad_click', slotId, path: pathname }),
    }).catch(() => {});
  };

  return (
    <aside
      ref={containerRef}
      onClickCapture={handleAdClick}
      className={`w-full space-y-2 ${className}`}
      aria-label={tx('Advertisements')}
    >
      {primaryActive && slot && (
        <SingleAdRender
          unit={slot}
          adsenseClientId={adConfig.adsenseClientId}
          fallbackCode={fallbackBannerCode}
          adLabel={tx('Advertisement')}
        />
      )}

      {showPrimaryPlaceholder && slot && (
        <div
          className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-[#F1F5F9]/70 dark:bg-slate-800/40 px-4 py-2.5 text-center ${
            isSidebar ? 'min-h-[250px]' : 'min-h-[60px]'
          }`}
        >
          <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
            {tx('Advertisement')}
          </span>
          <span className="mt-0.5 text-xs text-[#94A3B8] dark:text-slate-500">
            {slot.name} · Ready for AdSense, HTML/Adsterra, or banner
          </span>
        </div>
      )}

      {customUnits.map((unit) => (
        <SingleAdRender
          key={unit.id}
          unit={{ ...unit, format: isSidebar ? 'rectangle' : 'horizontal' }}
          adsenseClientId={adConfig.adsenseClientId}
          adLabel={tx('Advertisement')}
        />
      ))}
    </aside>
  );
}
