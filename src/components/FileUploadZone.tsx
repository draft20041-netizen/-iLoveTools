import { useEffect, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface FileUploadZoneProps {
  accept: string;
  multiple?: boolean;
  label?: string;
  hint?: string;
  maxSizeLabel?: string;
  onFiles: (files: File[]) => void;
}

export function FileUploadZone({
  accept,
  multiple = false,
  label,
  hint,
  maxSizeLabel,
  onFiles,
}: FileUploadZoneProps) {
  const { pathname, consumeHandoffFiles, t } = useApp();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const onFilesRef = useRef(onFiles);
  onFilesRef.current = onFiles;

  useEffect(() => {
    const handedOff = consumeHandoffFiles(pathname);
    if (handedOff.length > 0) {
      onFilesRef.current(multiple ? handedOff : [handedOff[0]]);
    }
  }, [pathname, multiple, consumeHandoffFiles]);

  const handleSelected = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    onFiles(multiple ? files : [files[0]]);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const resolvedLabel = label || t('tool.dropDefault');
  const resolvedMaxLabel = maxSizeLabel || t('tool.browserPrivacy');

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
      className={`rounded-2xl border-2 border-dashed p-5 sm:p-7 text-center transition-colors ${
        dragging
          ? 'border-[var(--brand-accent,#2563EB)] bg-blue-50 dark:bg-blue-950/40'
          : 'border-blue-200 dark:border-slate-700 bg-blue-50/40 dark:bg-slate-800/40 hover:border-blue-400 dark:hover:border-blue-500'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => handleSelected(e.target.files)}
        className="sr-only"
      />
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 text-[var(--brand-accent,#2563EB)] shadow-xs">
        <UploadCloud className="w-6 h-6" />
      </div>
      <h2 className="mt-3 font-display text-base sm:text-lg font-semibold text-[#111827] dark:text-white">
        {resolvedLabel}
      </h2>
      {hint && <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">{hint}</p>}

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="mt-4 inline-flex items-center justify-center rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition-opacity whitespace-nowrap"
      >
        {multiple ? t('tool.selectFiles') : t('tool.selectFile')}
      </button>

      <p className="mt-2.5 text-xs text-[#64748B] dark:text-slate-400">
        {resolvedMaxLabel} · {t('retention.noticeShort')}
      </p>
    </div>
  );
}
