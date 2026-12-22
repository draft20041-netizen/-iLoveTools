import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MoreAppItem } from '../types';

function isSafeHref(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafeIconUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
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
  const { moreAppsConfig, navigate } = useApp();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [isOverflowing, setIsOverflowing] = useState(false);

  const items = useMemo<MoreAppItem[]>(() => {
    const raw = Array.isArray(moreAppsConfig?.items) ? moreAppsConfig.items : [];
    return raw
      .filter((item) => item.enabled && isSafeHref(item.linkUrl) && isSafeIconUrl(item.iconUrl))
      .sort((a, b) => a.position - b.position);
  }, [moreAppsConfig]);

  const intervalMs = useMemo(() => {
    const secs = Number(moreAppsConfig?.autoScrollSeconds ?? 6);
    const clamped = Number.isFinite(secs) ? Math.max(5, Math.min(10, Math.round(secs))) : 6;
    return clamped * 1000;
  }, [moreAppsConfig?.autoScrollSeconds]);

  useEffect(() => {
    setStepIndex(0);
  }, [items.length]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      setIsOverflowing(el.scrollWidth > el.clientWidth + 12);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [items.length]);

  const advanceStep = (direction: 1 | -1) => {
    if (items.length <= 1) return;
    const el = trackRef.current;
    if (isOverflowing && el) {
      const cardStep = 136;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (direction === 1) {
        const nextLeft = el.scrollLeft + cardStep >= maxScroll - 8 ? 0 : el.scrollLeft + cardStep;
        el.scrollTo({ left: nextLeft, behavior: 'smooth' });
      } else {
        const prevLeft = el.scrollLeft <= 8 ? maxScroll : Math.max(0, el.scrollLeft - cardStep);
        el.scrollTo({ left: prevLeft, behavior: 'smooth' });
      }
    }
    setStepIndex((prev) => (prev + direction + items.length) % items.length);
  };

  useEffect(() => {
    if (!moreAppsConfig?.enabled || items.length <= 1 || paused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      advanceStep(1);
    }, intervalMs);
    return () => window.clearInterval(timer);
  });

  if (!moreAppsConfig?.enabled || items.length === 0) {
    return null;
  }

  const displayItems =
    !isOverflowing && items.length > 1
      ? [...items.slice(stepIndex), ...items.slice(0, stepIndex)]
      : items;

  const openItem = (linkUrl: string, e: React.MouseEvent) => {
    if (linkUrl.startsWith('/') && !linkUrl.startsWith('//')) {
      e.preventDefault();
      navigate(linkUrl);
    }
  };

  return (
    <section className="pt-10" aria-label={moreAppsConfig.title || 'Our More Apps & Tools'}>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            {moreAppsConfig.title || 'Our More Apps & Tools'}
          </h2>
          {moreAppsConfig.subtitle && (
            <p className="mt-1 text-sm sm:text-base text-[#64748B] dark:text-slate-400">
              {moreAppsConfig.subtitle}
            </p>
          )}
        </div>

        {items.length > 1 && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-block text-xs text-[#64748B] dark:text-slate-400 mr-1">
              Auto-scrolls every {Math.round(intervalMs / 1000)}s
            </span>
            <button
              type="button"
              onClick={() => advanceStep(-1)}
              aria-label="Scroll apps left"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:border-blue-400 hover:text-[var(--brand-accent,#2563EB)] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => advanceStep(1)}
              aria-label="Scroll apps right"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:border-blue-400 hover:text-[var(--brand-accent,#2563EB)] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-6 sm:px-8 sm:py-7 shadow-xs"
      >
        <div
          ref={trackRef}
          className="flex items-start justify-start md:justify-center gap-5 sm:gap-7 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {displayItems.map((app) => {
            const isExternal = !app.linkUrl.startsWith('/');
            return (
              <a
                key={app.id}
                href={app.linkUrl}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                onClick={(e) => openItem(app.linkUrl, e)}
                title={app.name}
                className="group shrink-0 w-22 sm:w-26 flex flex-col items-center text-center focus:outline-none"
              >
                <span className="relative flex h-18 w-18 sm:h-20 sm:w-20 items-center justify-center rounded-2xl border border-[#E2E8F0] dark:border-slate-700/80 bg-white dark:bg-slate-950 p-2 shadow-sm transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-md group-hover:border-blue-300 dark:group-hover:border-blue-500/60 group-focus-visible:ring-2 group-focus-visible:ring-blue-500">
                  <img
                    src={app.iconUrl}
                    alt={`${app.name} app icon`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full rounded-xl object-contain"
                  />
                  {isExternal && (
                    <span className="pointer-events-none absolute -top-1.5 -right-1.5 hidden group-hover:inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#64748B] shadow-xs">
                      <ExternalLink className="w-2.5 h-2.5" />
                    </span>
                  )}
                </span>
                {moreAppsConfig.showNames !== false && (
                  <span className="mt-2.5 text-xs sm:text-[13px] font-medium text-[#334155] dark:text-slate-300 group-hover:text-[var(--brand-accent,#2563EB)] line-clamp-1">
                    {app.name}
                  </span>
                )}
              </a>
            );
          })}
        </div>

        {items.length > 1 && (
          <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden="true">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                tabIndex={-1}
                onClick={() => setStepIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'w-5 bg-[var(--brand-accent,#2563EB)]'
                    : 'w-1.5 bg-[#CBD5E1] dark:bg-slate-700 hover:bg-[#94A3B8]'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
