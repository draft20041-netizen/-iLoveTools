import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
  UploadCloud,
  X,
} from 'lucide-react';
import type { EffectiveTool } from '../context/AppContext';
import { useApp } from '../context/AppContext';
import type { TranslationKey } from '../i18n/translations';
import { formatBytes } from '../utils/format';
import { getToolIcon } from '../utils/iconMap';

type DetectedGroup = 'pdf' | 'heic' | 'image' | 'word' | 'excel' | 'ppt' | 'code' | 'mixed';

function getFileExtension(file: File): string {
  const parts = file.name.toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() || '' : '';
}

function classifyFiles(files: File[]): {
  group: DetectedGroup;
  hintKey: TranslationKey;
  toolIds: string[];
} {
  const exts = files.map(getFileExtension);
  const mimes = files.map((f) => (f.type || '').toLowerCase());

  const hasPdf = exts.some((e, i) => e === 'pdf' || mimes[i] === 'application/pdf');
  const hasHeic = exts.some((e, i) => e === 'heic' || e === 'heif' || mimes[i].includes('heic') || mimes[i].includes('heif'));
  const hasImage = exts.some(
    (e, i) =>
      ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'svg'].includes(e) ||
      (mimes[i].startsWith('image/') && !mimes[i].includes('heic') && !mimes[i].includes('heif'))
  );
  const hasWord = exts.some((e) => ['docx', 'doc'].includes(e));
  const hasExcel = exts.some((e) => ['xlsx', 'xls'].includes(e));
  const hasPpt = exts.some((e) => ['pptx', 'ppt'].includes(e));
  const hasCsv = exts.some((e) => e === 'csv');
  const hasJson = exts.some((e) => e === 'json');
  const hasMd = exts.some((e) => e === 'md' || e === 'markdown');
  const hasXml = exts.some((e) => e === 'xml');
  const hasYaml = exts.some((e) => e === 'yaml' || e === 'yml');
  const hasSql = exts.some((e) => e === 'sql');
  const hasHtml = exts.some((e) => e === 'html' || e === 'htm');
  const hasCss = exts.some((e) => e === 'css');
  const hasJs = exts.some((e) => e === 'js' || e === 'mjs');

  const multi = files.length > 1;

  if (hasPdf && !hasImage && !hasHeic && !hasWord && !hasExcel && !hasPpt) {
    return {
      group: 'pdf',
      hintKey: 'smartDrop.pdfHint',
      toolIds: multi
        ? ['merge-pdf', 'compress-pdf', 'organize-pdf', 'batch-watermark-pdf', 'pdf-to-jpg', 'pdf-to-word', 'protect-pdf', 'split-pdf']
        : ['compress-pdf', 'pdf-to-word', 'pdf-to-jpg', 'split-pdf', 'pdf-to-excel', 'pdf-to-powerpoint', 'protect-pdf', 'unlock-pdf'],
    };
  }

  if (hasHeic && !hasPdf) {
    return {
      group: 'heic',
      hintKey: 'smartDrop.heicHint',
      toolIds: ['heic-to-jpg', 'image-converter', 'image-compressor', 'jpg-to-pdf'],
    };
  }

  if (hasImage && !hasPdf && !hasWord && !hasExcel && !hasPpt) {
    return {
      group: 'image',
      hintKey: 'smartDrop.imageHint',
      toolIds: multi
        ? ['jpg-to-pdf', 'png-to-pdf', 'image-compressor', 'image-resizer', 'image-converter', 'image-watermark', 'id-photo-sheet-maker', 'screenshot-compressor']
        : ['image-compressor', 'image-resizer', 'background-remover', 'image-filters', 'image-cropper', 'jpg-to-pdf', 'passport-photo-resizer', 'qr-code-scanner'],
    };
  }

  if (hasWord && !hasPdf) {
    return {
      group: 'word',
      hintKey: 'smartDrop.officeHint',
      toolIds: ['word-to-pdf', 'pdf-to-word', 'merge-pdf'],
    };
  }

  if (hasExcel && !hasPdf) {
    return {
      group: 'excel',
      hintKey: 'smartDrop.officeHint',
      toolIds: ['excel-to-pdf', 'csv-to-json', 'pdf-to-excel'],
    };
  }

  if (hasPpt && !hasPdf) {
    return {
      group: 'ppt',
      hintKey: 'smartDrop.officeHint',
      toolIds: ['powerpoint-to-pdf', 'pdf-to-powerpoint'],
    };
  }

  if (hasJson || hasCsv || hasMd || hasXml || hasYaml || hasSql || hasHtml || hasCss || hasJs) {
    const codeTools: string[] = [];
    if (hasJson) codeTools.push('json-formatter', 'json-to-csv', 'json-to-typescript', 'json-validator', 'yaml-json-converter');
    if (hasCsv) codeTools.push('csv-to-json', 'excel-to-pdf');
    if (hasMd) codeTools.push('markdown-to-html', 'word-counter');
    if (hasXml) codeTools.push('xml-formatter');
    if (hasYaml) codeTools.push('yaml-json-converter');
    if (hasSql) codeTools.push('sql-formatter');
    if (hasHtml) codeTools.push('html-minifier', 'html-to-app-generator');
    if (hasCss) codeTools.push('css-minifier');
    if (hasJs) codeTools.push('js-minifier');
    return {
      group: 'code',
      hintKey: 'smartDrop.codeHint',
      toolIds: Array.from(new Set(codeTools)).slice(0, 8),
    };
  }

  return {
    group: 'mixed',
    hintKey: 'smartDrop.mixedHint',
    toolIds: ['jpg-to-pdf', 'merge-pdf', 'compress-pdf', 'image-compressor', 'heic-to-jpg', 'word-to-pdf', 'excel-to-pdf', 'word-counter'],
  };
}

function GroupIcon({ group }: { group: DetectedGroup }) {
  switch (group) {
    case 'image':
    case 'heic':
      return <FileImage className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case 'excel':
      return <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case 'ppt':
      return <Presentation className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
    case 'code':
      return <FileCode2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
    default:
      return <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
  }
}

export function SmartHomeDropzone() {
  const { enabledTools, sendFilesToTool, t } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSelected = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setFiles(Array.from(list));
    if (inputRef.current) inputRef.current.value = '';
  };

  const detection = useMemo(() => {
    if (files.length === 0) return null;
    const plan = classifyFiles(files);
    const byId = new Map(enabledTools.map((tool) => [tool.id, tool]));
    const suggestions = plan.toolIds
      .map((id) => byId.get(id))
      .filter((tool): tool is EffectiveTool => Boolean(tool && !tool.comingSoon))
      .slice(0, 8);
    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
    return { ...plan, suggestions, totalBytes };
  }, [files, enabledTools]);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleSelected(e.dataTransfer.files);
      }}
      className={`mx-auto mt-5 max-w-3xl rounded-2xl border-2 border-dashed text-left transition-all ${
        dragging
          ? 'border-[var(--brand-accent,#2563EB)] bg-blue-50/90 dark:bg-blue-950/50 scale-[1.005]'
          : files.length > 0
          ? 'border-blue-300 dark:border-blue-800 bg-[#F8FAFC] dark:bg-slate-900/90'
          : 'border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC]/80 dark:bg-slate-900/70 hover:border-blue-400 dark:hover:border-blue-600'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        onChange={(e) => handleSelected(e.target.files)}
        className="sr-only"
      />

      {!detection ? (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex items-center gap-3.5 text-center sm:text-start">
            <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[var(--brand-accent,#2563EB)] shadow-xs">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#111827] dark:text-white">
                {t('smartDrop.title')}
              </p>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                {t('smartDrop.subtitle')} · {t('smartDrop.privacy')} · {t('retention.noticeShort')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <UploadCloud className="w-4 h-4" />
            {t('smartDrop.button')}
          </button>
        </div>
      ) : (
        <div className="p-4 sm:p-5 space-y-3.5">
          {/* Dropped files summary header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                <GroupIcon group={detection.group} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                  {files.length === 1
                    ? files[0].name
                    : `${files.length} files selected (${files.map((f) => f.name).slice(0, 2).join(', ')}${
                        files.length > 2 ? '…' : ''
                      })`}
                  <span className="ms-2 font-mono text-[11px] font-normal text-[#64748B] dark:text-slate-400 tabular-nums">
                    {formatBytes(detection.totalBytes)}
                  </span>
                </p>
                <p className="text-[11px] text-[#475569] dark:text-slate-400">
                  {t(detection.hintKey)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-700"
              >
                {t('smartDrop.addMore')}
              </button>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-rose-600 dark:text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
                {t('smartDrop.clear')}
              </button>
            </div>
          </div>

          {/* Suggested Tool Cards */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
              {t('smartDrop.detectedTitle')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
              {detection.suggestions.map((tool) => {
                const Icon = getToolIcon(tool.icon);
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => sendFilesToTool(tool.path, files)}
                    className="group flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-950/70 px-3 py-2.5 text-start hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-xs transition-all"
                  >
                    <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tool.iconTint}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-[#111827] dark:text-white group-hover:text-[var(--brand-accent,#2563EB)]">
                        {tool.name}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#64748B] dark:text-slate-400">
                        {t('smartDrop.openTool')} <ArrowRight className="w-2.5 h-2.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
