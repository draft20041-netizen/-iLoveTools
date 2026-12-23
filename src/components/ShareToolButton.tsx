import { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, Mail, Share2, Smartphone, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { withLangPrefix, type LocaleCode } from '../utils/localePath';

export function buildToolShareUrl(toolPath: string, lang: LocaleCode = 'en'): string {
  const localizedPath = withLangPrefix(toolPath, lang);
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${localizedPath}`;
  }
  return `https://ilovetools.thardstudio.com${localizedPath}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback (e.g., restricted iframe permissions)
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

interface ShareToolButtonProps {
  toolName: string;
  toolPath: string;
  toolDescription: string;
}

interface ShareTarget {
  id: string;
  label: string;
  href: string;
  iconBg: string;
  icon: React.ReactNode;
}

export function ShareToolButton({ toolName, toolPath, toolDescription }: ShareToolButtonProps) {
  const { language, t, tx } = useApp();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const headingId = useId();

  const shareUrl = buildToolShareUrl(toolPath, language);
  const shareText = `${toolName} — ${toolDescription}`;
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (!ok) return;
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: toolName,
        text: toolDescription,
        url: shareUrl,
      });
      setOpen(false);
    } catch {
      // User dismissed share sheet — no error needed
    }
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);
  const encodedTitle = encodeURIComponent(toolName);

  const shareTargets: ShareTarget[] = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2a9.92 9.92 0 0 0-8.46 15.1L2 22l5.05-1.52A9.93 9.93 0 1 0 12.04 2Zm0 18.14a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3 .9.92-2.92-.2-.3a8.21 8.21 0 1 1 6.76 3.65Zm4.51-6.15c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.17-.28.19-.53.06a6.75 6.75 0 0 1-1.99-1.22 7.42 7.42 0 0 1-1.37-1.71c-.14-.25-.02-.38.1-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.13.17 1.73 2.64 4.19 3.7.59.25 1.04.4 1.4.51.59.19 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.17.2-.57.2-1.06.14-1.17-.06-.1-.23-.16-.47-.29Z" />
        </svg>
      ),
    },
    {
      id: 'x',
      label: 'X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      iconBg: 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white',
      icon: (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      ),
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
          <path d="M13.5 22v-8.2h2.76l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14A22.7 22.7 0 0 0 14.32 4c-2.45 0-4.12 1.49-4.12 4.24v2.36H7.43v3.2h2.77V22h3.3Z" />
        </svg>
      ),
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      iconBg: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
          <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5A2 2 0 1 0 5.25 7.5a2 2 0 0 0 0-4ZM20.44 13.02c0-3.03-1.62-4.44-3.78-4.44-1.74 0-2.52.96-2.96 1.63V8.5h-3.36c.04.93 0 11 0 11h3.36v-6.14c0-.33.02-.66.12-.9.26-.66.86-1.35 1.87-1.35 1.32 0 1.85 1 1.85 2.48V19.5h3.36l-.46-6.48Z" />
        </svg>
      ),
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      iconBg: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400',
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
          <path d="M21.94 4.6a1 1 0 0 0-1.35-.93L2.6 10.6a1 1 0 0 0 .06 1.9l4.7 1.5 1.8 5.6a1 1 0 0 0 1.66.4l2.7-2.6 4.74 3.47a1 1 0 0 0 1.57-.6l3.1-15.4a1 1 0 0 0 .01-.27ZM9.1 13.5l8.8-5.4-6.9 6.6-.3 3.2-1.6-4.4Z" />
        </svg>
      ),
    },
    {
      id: 'email',
      label: t('tool.shareEmail'),
      href: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`,
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
      icon: <Mail className="w-4 h-4" />,
    },
  ];

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t('tool.shareTitle')}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
          open
            ? 'border-[var(--brand-accent,#2563EB)] bg-blue-50 dark:bg-blue-950/50 text-[var(--brand-accent,#2563EB)] dark:text-blue-300'
            : 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
        }`}
      >
        <Share2 className="w-3.5 h-3.5" />
        {t('tool.share')}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[1px] sm:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-labelledby={headingId}
            className="fixed inset-x-4 top-1/2 z-50 -translate-y-1/2 rounded-2xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:end-0 sm:mt-2 sm:w-80 sm:translate-y-0"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
              <div className="min-w-0">
                <h2 id={headingId} className="font-display text-sm font-bold text-[#111827] dark:text-white truncate">
                  {t('tool.shareTitle')}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">{toolName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={tx('Close')}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#64748B] dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                aria-label={toolName}
                className="min-w-0 flex-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 px-2.5 py-2 text-xs font-mono text-[#334155] dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[var(--brand-accent,#2563EB)] text-white hover:opacity-95'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? t('tool.linkCopied') : t('tool.copyLink')}
              </button>
            </div>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-[#111827] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                {t('tool.shareDevice')}
              </button>
            )}

            <div className="mt-3 grid grid-cols-3 gap-2">
              {shareTargets.map((target) => (
                <a
                  key={target.id}
                  href={target.href}
                  target={target.id === 'email' ? undefined : '_blank'}
                  rel={target.id === 'email' ? undefined : 'noopener noreferrer'}
                  onClick={() => setOpen(false)}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-transparent p-2 text-center text-[11px] font-medium text-[#334155] dark:text-slate-200 hover:border-[#E2E8F0] dark:hover:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/80 transition-colors"
                >
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${target.iconBg}`}>
                    {target.icon}
                  </span>
                  <span className="truncate max-w-full">{target.label}</span>
                </a>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
