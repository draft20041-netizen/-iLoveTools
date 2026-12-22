import { useState } from 'react';
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_IMAGE_FILTERS,
  hasActiveImageFilters,
  type ImageFilterOptions,
} from '../utils/imageUtils';

export const PHOTO_FILTER_PRESETS: Array<{
  id: string;
  label: string;
  filters: Required<ImageFilterOptions>;
}> = [
  { id: 'original', label: 'Original', filters: { ...DEFAULT_IMAGE_FILTERS } },
  {
    id: 'vivid',
    label: 'Vivid',
    filters: { ...DEFAULT_IMAGE_FILTERS, brightness: 106, contrast: 118, saturate: 138 },
  },
  {
    id: 'warm',
    label: 'Warm Glow',
    filters: { ...DEFAULT_IMAGE_FILTERS, brightness: 104, contrast: 106, saturate: 118, sepia: 22 },
  },
  {
    id: 'cool',
    label: 'Cool Tone',
    filters: { ...DEFAULT_IMAGE_FILTERS, brightness: 102, contrast: 108, saturate: 92, hueRotate: 190 },
  },
  {
    id: 'bw',
    label: 'B&W Crisp',
    filters: { ...DEFAULT_IMAGE_FILTERS, contrast: 126, grayscale: 100, vignette: 18 },
  },
  {
    id: 'vintage',
    label: 'Vintage Film',
    filters: { ...DEFAULT_IMAGE_FILTERS, brightness: 98, contrast: 92, saturate: 80, sepia: 45, vignette: 28 },
  },
  {
    id: 'soft',
    label: 'Soft Portrait',
    filters: { ...DEFAULT_IMAGE_FILTERS, brightness: 108, contrast: 94, saturate: 106, blur: 1 },
  },
];

export function PhotoAdjustmentsPanel({
  filters,
  onChange,
  collapsible = false,
  defaultOpen = false,
  compact = false,
}: {
  filters: Required<ImageFilterOptions>;
  onChange: (next: Required<ImageFilterOptions>) => void;
  collapsible?: boolean;
  defaultOpen?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(!collapsible || defaultOpen);
  const active = hasActiveImageFilters(filters);

  const updateField = (key: keyof Required<ImageFilterOptions>, val: number) => {
    onChange({ ...filters, [key]: val });
  };

  const reset = () => onChange({ ...DEFAULT_IMAGE_FILTERS });

  const basicSliders: Array<{
    key: keyof Required<ImageFilterOptions>;
    label: string;
    min: number;
    max: number;
    step?: number;
    unit: string;
  }> = [
    { key: 'brightness', label: 'Brightness', min: 25, max: 200, unit: '%' },
    { key: 'contrast', label: 'Contrast', min: 25, max: 200, unit: '%' },
    { key: 'saturate', label: 'Saturation', min: 0, max: 200, unit: '%' },
    { key: 'blur', label: 'Blur', min: 0, max: 25, step: 0.5, unit: 'px' },
  ];

  const extraSliders: Array<{
    key: keyof Required<ImageFilterOptions>;
    label: string;
    min: number;
    max: number;
    step?: number;
    unit: string;
  }> = [
    { key: 'hueRotate', label: 'Hue Shift', min: -180, max: 180, unit: '°' },
    { key: 'grayscale', label: 'Grayscale', min: 0, max: 100, unit: '%' },
    { key: 'sepia', label: 'Sepia', min: 0, max: 100, unit: '%' },
    { key: 'vignette', label: 'Vignette', min: 0, max: 100, unit: '%' },
  ];

  const sliders = compact ? basicSliders : [...basicSliders, ...extraSliders];

  const body = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {PHOTO_FILTER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange({ ...preset.filters })}
              className="rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-[#334155] dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400"
            >
              {preset.label}
            </button>
          ))}
        </div>
        {active && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset adjustments
          </button>
        )}
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-4 text-xs`}>
        {sliders.map((s) => (
          <label key={s.key} className="block">
            <span className="flex items-center justify-between font-medium text-[#111827] dark:text-slate-200 mb-1">
              <span>{s.label}</span>
              <span className="font-mono text-[#64748B] dark:text-slate-400 tabular-nums">
                {filters[s.key]}
                {s.unit}
              </span>
            </span>
            <input
              type="range"
              min={s.min}
              max={s.max}
              step={s.step || 1}
              value={filters[s.key]}
              onChange={(e) => updateField(s.key, Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </label>
        ))}
      </div>
    </div>
  );

  if (!collapsible) {
    return body;
  }

  return (
    <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-[#111827] dark:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/50"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[var(--brand-accent,#2563EB)]" />
          Photo Filters &amp; Adjustments
          {active && (
            <span className="rounded bg-blue-100 dark:bg-blue-950 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300">
              Active
            </span>
          )}
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-4 pb-4 pt-1 border-t border-[#E2E8F0] dark:border-slate-800">{body}</div>}
    </div>
  );
}
