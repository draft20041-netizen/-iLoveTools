import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MoreAppItem } from '../types';

function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isPlayStoreUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname.toLowerCase() === 'play.google.com' && parsed.pathname.startsWith('/store/apps');
  } catch {
    return false;
  }
}

function GooglePlayBadge({ title }: { title: string }) {
  return (
    <span
      title={title}
      aria-label="Google Play"
      className="pointer-events-none absolute -bottom-1 -right-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-700 bg-[#0F172A] shadow-sm"
    >
      <svg viewBox="0 0 24 24" className="h-3 w-3" aria-hidden="true">
        <path fill="#00D2FF" d="M3.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l.1.1 9.3-9.3v-.2L3.7 2.2l-.1.1z" />
        <path fill="#00F076" d="m16.1 15.6-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1 .6 1 1.6 0 2.1l-3.7 2.1-.1 0z" />
        <path fill="#FF3A44" d="M16.2 15.5 13 12.3 3.6 21.7c.4.4 1 .4 1.7 0l10.9-6.2z" />
        <path fill="#FFD800" d="M16.2 8.5 5.3 2.3c-.7-.4-1.3-.4-1.7 0L13 11.7l3.2-3.2z" />
      </svg>
    </span>
  );
}

function isSafeIconUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  if (/^data:image\/svg\+xml(;utf8|,|;base64,)/i.test(trimmed)) {
    return !/<script|foreignObject|javascript:|on[a-z]+\s*=/i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function MoreAppsCarousel() {
  const { moreAppsConfig, tx } = useApp();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const firstSetRef = useRef<HTMLDivElement | null>(null);
  const resumeTimerRef = useRef<number | null>(null);
  const arrowPauseUntilRef = useRef<number>(0);

  const [paused, setPaused] = useState(false);
  const [canScroll, setCanScroll] = useState(false);
  const [singleSetWidth, setSingleSetWidth] = useState(0);

  const items = useMemo<MoreAppItem[]>(() => {
    const raw = Array.isArray(moreAppsConfig?.items) ? moreAppsConfig.items : [];
    return raw
      .filter((item) => item.enabled && isSafeHttpUrl(item.linkUrl) && isSafeIconUrl(item.iconUrl))
      .sort((a, b) => a.position - b.position);
  }, [moreAppsConfig]);

  const measureLayout = useCallback(() => {
    const viewport = viewportRef.current;
    const firstSet = firstSetRef.current;
    if (!viewport || !firstSet) {
      setCanScroll(false);
      setSingleSetWidth(0);
      return;
    }
    const viewW = viewport.clientWidth;
    const contentW = firstSet.scrollWidth;
    setSingleSetWidth(contentW);
    setCanScroll(items.length > 1 && contentW > viewW + 4);
  }, [items.length]);

  useEffect(() => {
    measureLayout();
    const viewport = viewportRef.current;
    const firstSet = firstSetRef.current;
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measureLayout);
      if (viewport) ro.observe(viewport);
      if (firstSet) ro.observe(firstSet);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measureLayout);
    return () => window.removeEventListener('resize', measureLayout);
  }, [measureLayout]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  // Seamless continuous horizontal auto-scroll loop
  useEffect(() => {
    if (!moreAppsConfig?.enabled || !canScroll || paused || singleSetWidth <= 0) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    // Map configurable 5-10s interval setting inversely to smooth glide speed (px/sec)
    const secs = Math.max(5, Math.min(10, Number(moreAppsConfig?.autoScrollSeconds || 6)));
    const speedPxPerSec = Math.round(240 / secs);

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const el = viewportRef.current;
      if (el && now > arrowPauseUntilRef.current) {
        el.scrollLeft += speedPxPerSec * dt;
        if (el.scrollLeft >= singleSetWidth) {
          el.scrollLeft -= singleSetWidth;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [canScroll, moreAppsConfig?.autoScrollSeconds, moreAppsConfig?.enabled, paused, singleSetWidth]);

  const handleTouchStart = () => {
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    setPaused(true);
  };

  const handleTouchEnd = () => {
    if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      setPaused(false);
    }, 1800);
  };

  const handleViewportScroll = () => {
    if (!canScroll || singleSetWidth <= 0) return;
    const el = viewportRef.current;
    if (!el) return;
    if (el.scrollLeft >= singleSetWidth + 2) {
      el.scrollLeft -= singleSetWidth;
    }
  };

  const scrollByDirection = (direction: -1 | 1) => {
    const el = viewportRef.current;
    if (!el || !canScroll || singleSetWidth <= 0) return;
    const step = 220;
    arrowPauseUntilRef.current = performance.now() + 700;

    if (direction === -1 && el.scrollLeft < step) {
      el.scrollLeft += singleSetWidth;
    } else if (direction === 1 && el.scrollLeft >= singleSetWidth) {
      el.scrollLeft -= singleSetWidth;
    }
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  if (!moreAppsConfig?.enabled || items.length === 0) {
    return null;
  }

  const renderTile = (app: MoreAppItem, keyPrefix: string) => {
    const isPlayStore = isPlayStoreUrl(app.linkUrl);
    return (
      <a
        key={`${keyPrefix}-${app.id}`}
        href={app.linkUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={isPlayStore ? tx('{name} — Install on Google Play', { name: app.name }) : app.name}
        className="group shrink-0 w-[86px] sm:w-[92px] flex flex-col items-center text-center focus:outline-none select-none"
      >
        <span className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border border-slate-700/80 bg-[#131C2E] p-1.5 shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-blue-400/75 group-hover:bg-[#19243A] group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-blue-500">
          <span className="flex h-full w-full items-center justify-center rounded-[11px] overflow-hidden shadow-inner">
            <img
              src={app.iconUrl}
              alt={app.name}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover"
            />
          </span>
          {isPlayStore && <GooglePlayBadge title={tx('Available on Google Play')} />}
        </span>
        <span className="mt-2 w-full truncate text-xs font-medium text-slate-200 group-hover:text-white">
          {app.name}
        </span>
      </a>
    );
  };

  return (
    <section className="pt-10" aria-label={tx(moreAppsConfig.title || 'Our More Apps & Tools')}>
      {/* Header Row */}
      <div className="flex items-start sm:items-center justify-between gap-3 mb-3.5">
        <div className="flex flex-col sm:flex-row sm:items-baseline gap-y-0.5 gap-x-2.5 min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#111827] dark:text-white shrink-0">
            {tx(moreAppsConfig.title || 'Our More Apps & Tools')}
          </h2>
          {moreAppsConfig.subtitle && (
            <p className="text-xs sm:text-[13px] text-[#64748B] dark:text-slate-400 leading-snug">
              {tx(moreAppsConfig.subtitle)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!canScroll}
            onClick={() => scrollByDirection(-1)}
            aria-label={tx('Scroll apps left')}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:border-blue-400 hover:text-[var(--brand-accent,#2563EB)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canScroll}
            onClick={() => scrollByDirection(1)}
            aria-label={tx('Scroll apps right')}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:border-blue-400 hover:text-[var(--brand-accent,#2563EB)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dark Navy Showcase Container */}
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className="rounded-2xl border border-[#1E293B] bg-[#0B1120] px-4 py-4 sm:px-6 sm:py-5 shadow-sm"
      >
        <div
          ref={viewportRef}
          dir="ltr"
          onScroll={handleViewportScroll}
          className={`flex items-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            canScroll ? 'justify-start' : 'justify-center'
          }`}
        >
          <div
            ref={firstSetRef}
            className={`flex items-start shrink-0 gap-4 sm:gap-5 ${canScroll ? 'pr-4 sm:pr-5' : ''}`}
          >
            {items.map((app) => renderTile(app, 'primary'))}
          </div>
          {canScroll && (
            <div aria-hidden="true" className="flex items-start shrink-0 gap-4 sm:gap-5 pr-4 sm:pr-5">
              {items.map((app) => renderTile(app, 'loop'))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
