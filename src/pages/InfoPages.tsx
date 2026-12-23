import { useMemo, useState } from 'react';
import { ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import { CONTENT_PAGE_META } from '../data/defaultPages';
import type { ContentPageKey } from '../types';
import { sanitizePageHtml } from '../utils/sanitizeHtml';

function ManagedHtmlPage({ pageKey }: { pageKey: ContentPageKey }) {
  const { pages, siteConfig, navigate, tx } = useApp();
  const data = pages[pageKey];
  const meta = CONTENT_PAGE_META[pageKey];
  const safeHtml = useMemo(() => sanitizePageHtml(data.html), [data.html]);

  const handleContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href) return;
    if (href.startsWith('/') && !href.startsWith('//') && anchor.getAttribute('target') !== '_blank') {
      e.preventDefault();
      navigate(href);
    }
  };

  return (
    <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-7 sm:py-8 space-y-6">
      <SeoHead
        title={data.title || meta.label}
        description={data.subtitle || `${data.title} for ${siteConfig.brandName}.`}
        canonicalPath={meta.path}
      />

      <header className="space-y-2.5 border-b border-[#E2E8F0] dark:border-slate-800 pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
          <button type="button" onClick={() => navigate('/')} className="hover:text-[#111827] dark:hover:text-white">
            {tx('Home')}
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-[#111827] dark:text-white">{tx(meta.label)}</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-white">
          {data.title}
        </h1>
        {data.subtitle && (
          <p className="text-base text-[#475569] dark:text-slate-300 leading-relaxed max-w-3xl">
            {data.subtitle}
          </p>
        )}
        {data.lastUpdated && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-slate-400 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {tx('Last updated:')} {data.lastUpdated}
          </p>
        )}
      </header>

      <div
        className="page-html-content"
        onClick={handleContentClick}
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />

      <footer className="mt-7 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-display text-sm font-semibold text-[#111827] dark:text-white">
            {tx('Related pages')}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-[#64748B] dark:text-slate-400">
            {(['about', 'privacy', 'terms', 'cookies'] as ContentPageKey[])
              .filter((k) => k !== pageKey)
              .map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => navigate(CONTENT_PAGE_META[k].path)}
                  className="hover:text-[var(--brand-accent,#2563EB)] underline-offset-4 hover:underline"
                >
                  {tx(CONTENT_PAGE_META[k].label)}
                </button>
              ))}
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="hover:text-[var(--brand-accent,#2563EB)] underline-offset-4 hover:underline"
            >
              {tx('Contact')}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/all-tools')}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 shrink-0"
        >
          {tx('Explore tools')} <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </footer>
    </article>
  );
}

export function AboutPage() {
  return <ManagedHtmlPage pageKey="about" />;
}

export function LegalPage({ type }: { type: 'privacy' | 'terms' | 'cookies' }) {
  return <ManagedHtmlPage pageKey={type} />;
}

export function ContactPage() {
  const { siteConfig, tx } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <article className="mx-auto max-w-2xl px-4 sm:px-6 py-7 sm:py-8 space-y-5">
      <SeoHead
        title={tx('Contact Us')}
        description={`Contact the ${siteConfig.brandName} team at ${siteConfig.parentBrand}.`}
        canonicalPath="/contact"
      />
      <div className="space-y-2">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[var(--brand-accent,#2563EB)] dark:bg-blue-950/60 dark:text-blue-400">
          <Mail className="w-5 h-5" />
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#111827] dark:text-white pt-1">{tx('Contact')}</h1>
        <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-400">
          {tx('Have feedback, spotted a bug, or want to suggest a new free tool? Email us at')}{' '}
          <a href={`mailto:${siteConfig.contactEmail}`} className="font-semibold text-[var(--brand-accent,#2563EB)] hover:underline">
            {siteConfig.contactEmail}
          </a>{' '}
          {tx('or compose a quick draft below.')}
        </p>
      </div>
      {sent ? (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-5 text-sm text-emerald-800 dark:text-emerald-300">
          {tx('Your email client should open with your message addressed to {email}. Thank you for reaching out.', {
            email: siteConfig.contactEmail,
          })}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const subject = encodeURIComponent(`${siteConfig.brandName} inquiry from ${name}`);
            const body = encodeURIComponent(`From: ${name} (${email})\n\n${message}`);
            window.location.href = `mailto:${siteConfig.contactEmail}?subject=${subject}&body=${body}`;
            setSent(true);
          }}
          className="space-y-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
        >
          <label className="block text-sm"><span className="block font-medium mb-1">{tx('Your name')}</span><input required type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
          <label className="block text-sm"><span className="block font-medium mb-1">{tx('Email address')}</span><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
          <label className="block text-sm"><span className="block font-medium mb-1">{tx('Message')}</span><textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
          <button type="submit" className="rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95">
            {tx('Send via Email')}
          </button>
        </form>
      )}
    </article>
  );
}
