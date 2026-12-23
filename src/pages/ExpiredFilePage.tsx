import { useEffect, useState } from 'react';
import { Clock, Download, FileX2, Home, Loader2 } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import { formatBytes } from '../utils/format';

interface ActiveFileMeta {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  expiresAt: string;
}

function formatRemainingTime(expiresAtIso: string): string {
  const diffMs = Date.parse(expiresAtIso) - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return '';
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 1) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return `${Math.max(1, minutes)}m`;
}

export function ExpiredFilePage({ fileId }: { fileId?: string }) {
  const { navigate, t } = useApp();
  const [status, setStatus] = useState<'loading' | 'active' | 'expired'>(
    fileId ? 'loading' : 'expired'
  );
  const [meta, setMeta] = useState<ActiveFileMeta | null>(null);

  useEffect(() => {
    if (!fileId) {
      setStatus('expired');
      setMeta(null);
      return;
    }
    let cancelled = false;
    setStatus('loading');
    fetch(`/api/files/${encodeURIComponent(fileId)}/meta`, { cache: 'no-store' })
      .then(async (resp) => {
        if (cancelled) return;
        if (!resp.ok) {
          setStatus('expired');
          setMeta(null);
          return;
        }
        const data = (await resp.json()) as ActiveFileMeta;
        if (cancelled) return;
        if (!data || !data.id) {
          setStatus('expired');
          setMeta(null);
          return;
        }
        setMeta(data);
        setStatus('active');
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('expired');
          setMeta(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [fileId]);

  const remaining = meta ? formatRemainingTime(meta.expiresAt) : '';

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:py-20">
      <SeoHead
        title={status === 'active' && meta ? meta.fileName : 'This file has expired'}
        description={t('retention.expiredBody')}
        canonicalPath={fileId ? `/files/${fileId}` : '/expired'}
        noIndex
      />

      {status === 'loading' ? (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[var(--brand-accent,#2563EB)]" />
        </div>
      ) : status === 'active' && meta ? (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[var(--brand-accent,#2563EB)]">
            <Download className="w-6 h-6" />
          </div>
          <h1 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-white break-words">
            {meta.fileName}
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400 tabular-nums">
            {formatBytes(meta.size)}
            {remaining ? ` · ${t('retention.expiresIn')} ${remaining}` : ''}
          </p>
          <p className="mt-3 text-xs text-[#64748B] dark:text-slate-400 flex items-center justify-center gap-1.5">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{t('retention.noticeShort')}</span>
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={`/api/files/${encodeURIComponent(meta.id)}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
            >
              <Download className="w-4 h-4" />
              {t('retention.downloadBtn')}
            </a>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-[#334155] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Home className="w-4 h-4" />
              {t('retention.backHome')}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
            <FileX2 className="w-6 h-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl sm:text-3xl font-bold text-[#111827] dark:text-white">
            {t('retention.expiredTitle')}
          </h1>
          <p className="mt-2.5 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
            {t('retention.expiredBody')}
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
          >
            <Home className="w-4 h-4" />
            {t('retention.backHome')}
          </button>
        </div>
      )}
    </div>
  );
}
