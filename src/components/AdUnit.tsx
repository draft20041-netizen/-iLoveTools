import { useEffect, useRef } from 'react';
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

export function buildAdSrcDoc(rawCode: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    img, iframe {
      max-width: 100%;
    }
  </style>
</head>
<body>${rawCode}</body>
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
}: {
  code: string;
  title: string;
  minHeight: number;
}) {
  return (
    <div
      className="overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center"
      style={{ minHeight: `${Math.max(40, minHeight)}px` }}
    >
      <iframe
        title={title}
        srcDoc={buildAdSrcDoc(code)}
        loading="lazy"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
        referrerPolicy="no-referrer-when-downgrade"
        className="w-full border-0 block"
        style={{ height: `${Math.max(40, minHeight)}px` }}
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
      style={{ maxHeight: `${Math.max(60, minHeight)}px` }}
    />
  );

  return (
    <div
      className="overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-2 flex items-center justify-center"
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

function isUnitConfigured(unit: RenderableAdUnit, adsenseClientId: string): boolean {
  if (unit.type === 'html') return Boolean(unit.customCode?.trim());
  if (unit.type === 'image') return isSafeAdUrl(unit.imageUrl);
  return Boolean(adsenseClientId?.trim() && unit.adSlotId?.trim());
}

function SingleAdRender({
  unit,
  adsenseClientId,
}: {
  unit: RenderableAdUnit;
  adsenseClientId: string;
}) {
  return (
    <div className="w-full" aria-label={`Advertisement: ${unit.name}`}>
      <div className="mb-1 text-[11px] font-medium tracking-wide text-[#94A3B8] dark:text-slate-500 text-center">
        Advertisement
      </div>
      {unit.type === 'html' && (
        <AdSandboxFrame
          code={unit.customCode}
          title={`Advertisement - ${unit.name}`}
          minHeight={unit.minHeight || 90}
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
  const { adConfig, pathname } = useApp();
  const containerRef = useRef<HTMLElement>(null);
  const trackedKeyRef = useRef<string>('');

  const slot = adConfig.slots[slotId];
  const customUnits = (adConfig.customUnits || []).filter(
    (u) => u.enabled && u.placement === slotId && isUnitConfigured(u, adConfig.adsenseClientId)
  );

  const primaryActive = Boolean(adConfig.enabled && slot?.enabled && isUnitConfigured(slot, adConfig.adsenseClientId));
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
      className={`w-full space-y-4 ${className}`}
      aria-label="Advertisements"
    >
      {primaryActive && slot && (
        <SingleAdRender unit={slot} adsenseClientId={adConfig.adsenseClientId} />
      )}

      {showPrimaryPlaceholder && slot && (
        <div
          className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-[#F1F5F9]/70 dark:bg-slate-800/40 px-4 py-3 text-center ${
            isSidebar ? 'min-h-[250px]' : 'min-h-[88px]'
          }`}
        >
          <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
            Advertisement
          </span>
          <span className="mt-1 text-xs text-[#94A3B8] dark:text-slate-500">
            {slot.name} · Ready for AdSense, HTML/Adsterra, or banner
          </span>
        </div>
      )}

      {customUnits.map((unit) => (
        <SingleAdRender
          key={unit.id}
          unit={{ ...unit, format: isSidebar ? 'rectangle' : 'horizontal' }}
          adsenseClientId={adConfig.adsenseClientId}
        />
      ))}
    </aside>
  );
}
