import { useCallback, useRef, useState } from 'react';
import { Columns2, Eye, MoveHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';

export interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeMeta?: string;
  afterMeta?: string;
  badgeText?: string;
  checkerboard?: boolean;
  maxHeightClass?: string;
  defaultMode?: 'slider' | 'side-by-side' | 'after';
}

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeLabel,
  afterLabel,
  beforeMeta,
  afterMeta,
  badgeText,
  checkerboard = true,
  maxHeightClass = 'max-h-[420px]',
  defaultMode = 'slider',
}: BeforeAfterSliderProps) {
  const { t } = useApp();
  const resolvedBefore = beforeLabel || t('compare.before');
  const resolvedAfter = afterLabel || t('compare.after');
  const [mode, setMode] = useState<'slider' | 'side-by-side' | 'after'>(defaultMode);
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      setDragging(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 3;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPosition((p) => Math.max(0, p - step));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPosition((p) => Math.min(100, p + step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setPosition(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setPosition(100);
    }
  };

  const surfaceClass = checkerboard
    ? 'checkerboard'
    : 'bg-[#F8FAFC] dark:bg-slate-950';

  return (
    <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      {/* Header & View Mode Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#111827] dark:text-white">
            {t('compare.title')}
          </span>
          {beforeMeta && (
            <span className="rounded-md bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 px-2 py-0.5 font-mono text-[11px] text-[#475569] dark:text-slate-300 tabular-nums">
              {resolvedBefore}: {beforeMeta}
            </span>
          )}
          {afterMeta && (
            <span className="rounded-md bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 px-2 py-0.5 font-mono text-[11px] text-[#111827] dark:text-white tabular-nums">
              {resolvedAfter}: {afterMeta}
            </span>
          )}
          {badgeText && (
            <span className="rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {badgeText}
            </span>
          )}
        </div>

        <div className="inline-flex items-center rounded-lg bg-[#E2E8F0]/70 dark:bg-slate-800 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('slider')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'slider'
                ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            <MoveHorizontal className="w-3.5 h-3.5" />
            {t('compare.slider')}
          </button>
          <button
            type="button"
            onClick={() => setMode('side-by-side')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'side-by-side'
                ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            {t('compare.sideBySide')}
          </button>
          <button
            type="button"
            onClick={() => setMode('after')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'after'
                ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {resolvedAfter}
          </button>
        </div>
      </div>

      {/* Comparison Stage */}
      {mode === 'slider' && (
        <div className={`p-3 sm:p-4 flex justify-center ${surfaceClass}`}>
          <div
            ref={trackRef}
            dir="ltr"
            role="slider"
            tabIndex={0}
            aria-label={`Before and after comparison slider. Drag or use arrow keys. Currently ${Math.round(position)}%`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(position)}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={handleKeyDown}
            className="relative inline-block max-w-full select-none touch-none overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs cursor-ew-resize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {/* Base layer: After */}
            <img
              src={afterSrc}
              alt={resolvedAfter}
              draggable={false}
              className={`block w-auto max-w-full ${maxHeightClass} object-contain pointer-events-none`}
            />

            {/* Clipped top layer: Before */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
            >
              <img
                src={beforeSrc}
                alt={resolvedBefore}
                draggable={false}
                className="block w-full h-full object-contain pointer-events-none"
              />
            </div>

            {/* Corner Labels */}
            <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
              {resolvedBefore}
            </span>
            <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-md bg-blue-600/85 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
              {resolvedAfter}
            </span>

            {/* Vertical Divider & Drag Handle */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.28)]"
              style={{ left: `${position}%` }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#111827]/90 text-white shadow-md">
                <MoveHorizontal className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>
      )}

      {mode === 'side-by-side' && (
        <div className={`p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-4 ${surfaceClass}`}>
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-2.5 flex flex-col items-center">
            <span className="self-start mb-2 rounded bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-white">
              {resolvedBefore}
            </span>
            <img
              src={beforeSrc}
              alt={resolvedBefore}
              className={`max-w-full ${maxHeightClass} object-contain rounded`}
            />
          </div>
          <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-white/80 dark:bg-slate-900/80 p-2.5 flex flex-col items-center">
            <span className="self-start mb-2 rounded bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">
              {resolvedAfter}
            </span>
            <img
              src={afterSrc}
              alt={resolvedAfter}
              className={`max-w-full ${maxHeightClass} object-contain rounded`}
            />
          </div>
        </div>
      )}

      {mode === 'after' && (
        <div className={`p-3 sm:p-4 flex flex-col items-center ${surfaceClass}`}>
          <img
            src={afterSrc}
            alt={resolvedAfter}
            className={`max-w-full ${maxHeightClass} object-contain rounded-lg border border-slate-200 dark:border-slate-700`}
          />
        </div>
      )}

      {mode === 'slider' && (
        <div className="border-t border-[#E2E8F0] dark:border-slate-800 px-4 py-2 flex items-center justify-between text-[11px] text-[#64748B] dark:text-slate-400">
          <span>{t('compare.hint')}</span>
          <span className="font-mono tabular-nums">{Math.round(position)}% split</span>
        </div>
      )}
    </div>
  );
}
