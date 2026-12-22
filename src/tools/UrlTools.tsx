import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowRight, CheckCircle2, Copy, ExternalLink, Loader2, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ShortLink } from '../types';
import { copyText } from '../utils/format';

const PROVIDER_LABELS: Record<string, string> = {
  auto: 'Auto (best available)',
  isgd: 'is.gd (supports custom alias)',
  tinyurl: 'TinyURL',
  vgd: 'v.gd (preview page + alias)',
  local: 'Local',
};

function UrlShortenerTool() {
  const { trackToolUsage } = useApp();
  const [url, setUrl] = useState('');
  const [provider, setProvider] = useState<'auto' | 'isgd' | 'tinyurl' | 'vgd'>('auto');
  const [alias, setAlias] = useState('');
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<ShortLink | null>(null);
  const [copied, setCopied] = useState(false);
  const [lookupCode, setLookupCode] = useState('');
  const [lookedUp, setLookedUp] = useState<ShortLink | null>(null);
  const [lookupErr, setLookupErr] = useState('');
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (created?.shortUrl && qrCanvasRef.current) {
      QRCode.toCanvas(qrCanvasRef.current, created.shortUrl, { width: 150, margin: 1 });
    }
  }, [created?.shortUrl]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const resp = await fetch('/api/shortener', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          provider,
          alias: provider === 'tinyurl' ? '' : alias,
          label,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not shorten URL.');
      setCreated(data as ShortLink);
      trackToolUsage({ toolId: 'url-shortener', category: 'url', filesCount: 1, bytesIn: url.length, bytesOut: data.shortUrl?.length || 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupErr('');
    setLookedUp(null);
    const code = lookupCode.trim().split('/').filter(Boolean).pop() || '';
    if (!code) return;
    const resp = await fetch(`/api/shortener/${encodeURIComponent(code)}`);
    const data = await resp.json();
    if (!resp.ok) {
      setLookupErr(data.error || 'Short link not found.');
    } else {
      setLookedUp(data as ShortLink);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleCreate} className="space-y-4">
        <label className="block text-sm">
          <span className="block font-medium mb-1">Long destination URL</span>
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/very/long/page?utm_source=newsletter"
            className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="text-sm">
            <span className="block font-medium mb-1">Shortening service</span>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as 'auto' | 'isgd' | 'tinyurl' | 'vgd')}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="auto">Auto (best available)</option>
              <option value="isgd">is.gd</option>
              <option value="tinyurl">TinyURL</option>
              <option value="vgd">v.gd (with preview)</option>
            </select>
          </label>
          <label className="text-sm">
            <span className="block font-medium mb-1">Custom alias (optional)</span>
            <input
              type="text"
              disabled={provider === 'tinyurl'}
              value={provider === 'tinyurl' ? '' : alias}
              onChange={(e) => setAlias(e.target.value.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 30))}
              placeholder={provider === 'tinyurl' ? 'Unavailable on TinyURL' : 'my_link_2026 (5–30 chars)'}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 font-mono text-sm disabled:opacity-50"
            />
          </label>
          <label className="text-sm">
            <span className="block font-medium mb-1">Label (optional)</span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Spring campaign link"
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm"
            />
          </label>
        </div>
        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Creates a real public short URL using is.gd, TinyURL, or v.gd so links work anywhere across the web. Custom aliases require 5–30 letters, numbers, or underscores.
        </p>
        {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Shorten URL
        </button>
      </form>

      {created && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-5 flex flex-col sm:flex-row gap-6 items-start sm:items-center">
          <div className="flex-1 min-w-0 space-y-2">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Live public short link created{created.provider ? ` via ${PROVIDER_LABELS[created.provider] || created.provider}` : ''}
            </p>
            <p className="font-mono text-base font-semibold text-[#111827] dark:text-white break-all">{created.shortUrl}</p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">Target: {created.targetUrl}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  if (created.shortUrl && (await copyText(created.shortUrl))) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : 'Copy link'}
              </button>
              <a href={created.shortUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold">
                <ExternalLink className="w-3.5 h-3.5" /> Open link
              </a>
            </div>
          </div>
          <div className="rounded-lg bg-white p-2 border border-slate-200 shrink-0">
            <canvas ref={qrCanvasRef} />
          </div>
        </div>
      )}

      <div className="pt-6 border-t border-[#E2E8F0] dark:border-slate-800 space-y-4">
        <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white">Look up saved short link</h3>
        <form onSubmit={handleLookup} className="flex gap-2 max-w-md">
          <input
            type="text"
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="Paste short URL or code"
            className="flex-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm"
          />
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">
            <Search className="w-4 h-4" /> Lookup
          </button>
        </form>
        {lookupErr && <p className="text-sm text-rose-600">{lookupErr}</p>}
        {lookedUp && (
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 p-4 text-sm grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
            <div className="col-span-2 sm:col-span-1 min-w-0">
              <span className="block text-xs text-[#64748B]">Short URL</span>
              <a href={lookedUp.shortUrl} target="_blank" rel="noreferrer noopener" className="font-mono font-semibold text-[var(--brand-accent,#2563EB)] break-all hover:underline">
                {lookedUp.code}
              </a>
            </div>
            <div><span className="block text-xs text-[#64748B]">Provider</span><span className="font-medium">{lookedUp.provider ? PROVIDER_LABELS[lookedUp.provider] || lookedUp.provider : 'Local'}</span></div>
            <div className="col-span-2 sm:col-span-1 min-w-0"><span className="block text-xs text-[#64748B]">Target</span><span className="block truncate">{lookedUp.targetUrl}</span></div>
            <div><span className="block text-xs text-[#64748B]">Created</span><span>{new Date(lookedUp.createdAt).toLocaleDateString()}</span></div>
          </div>
        )}
      </div>
    </div>
  );
}

function UrlEncodeDecodeTool({ mode }: { mode: 'encode' | 'decode' }) {
  const { trackToolUsage } = useApp();
  const [input, setInput] = useState('');
  const [fullUri, setFullUri] = useState(false);
  const [plusToSpace, setPlusToSpace] = useState(true);
  const [copied, setCopied] = useState(false);

  let output = '';
  let error = '';
  try {
    if (mode === 'encode') {
      output = fullUri ? encodeURI(input) : encodeURIComponent(input);
    } else {
      const normalized = plusToSpace ? input.replace(/\+/g, ' ') : input;
      output = fullUri ? decodeURI(normalized) : decodeURIComponent(normalized);
    }
  } catch {
    error = 'Input contains malformed percent-encoding.';
  }

  return (
    <div className="space-y-4">
      <label className="block text-sm">
        <span className="block font-medium mb-1">Input</span>
        <textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} placeholder={mode === 'encode' ? 'Enter text or URL to encode...' : 'Enter percent-encoded URL to decode...'} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-sm" />
      </label>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={fullUri} onChange={(e) => setFullUri(e.target.checked)} className="accent-blue-600" /> Full URI mode</label>
        {mode === 'decode' && <label className="inline-flex items-center gap-2"><input type="checkbox" checked={plusToSpace} onChange={(e) => setPlusToSpace(e.target.checked)} className="accent-blue-600" /> Convert + to space</label>}
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Output</span>
          <button
            type="button"
            onClick={async () => {
              if (await copyText(output)) {
                setCopied(true);
                trackToolUsage({ toolId: mode === 'encode' ? 'url-encoder' : 'url-decoder', category: 'url', bytesIn: input.length, bytesOut: output.length });
                setTimeout(() => setCopied(false), 1800);
              }
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-accent,#2563EB)]"
          >
            <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <textarea readOnly rows={5} value={output} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-sm" />
      </div>
    </div>
  );
}

function UtmBuilderTool() {
  const { trackToolUsage } = useApp();
  const [baseUrl, setBaseUrl] = useState('https://ilovetools.thardstudio.com');
  const [source, setSource] = useState('newsletter');
  const [medium, setMedium] = useState('email');
  const [campaign, setCampaign] = useState('');
  const [term, setTerm] = useState('');
  const [content, setContent] = useState('');
  const [copied, setCopied] = useState(false);

  let finalUrl = '';
  let err = '';
  try {
    const u = new URL(baseUrl);
    if (source.trim()) u.searchParams.set('utm_source', source.trim());
    if (medium.trim()) u.searchParams.set('utm_medium', medium.trim());
    if (campaign.trim()) u.searchParams.set('utm_campaign', campaign.trim());
    if (term.trim()) u.searchParams.set('utm_term', term.trim());
    if (content.trim()) u.searchParams.set('utm_content', content.trim());
    finalUrl = u.toString();
  } catch {
    err = 'Please enter a valid base URL starting with http:// or https://.';
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-sm sm:col-span-2"><span className="block font-medium mb-1">Website URL</span><input type="url" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" /></label>
        <label className="text-sm"><span className="block font-medium mb-1">Campaign Source (utm_source)</span><input type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="google, newsletter" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" /></label>
        <label className="text-sm"><span className="block font-medium mb-1">Campaign Medium (utm_medium)</span><input type="text" value={medium} onChange={(e) => setMedium(e.target.value)} placeholder="cpc, social, email" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" /></label>
        <label className="text-sm"><span className="block font-medium mb-1">Campaign Name (utm_campaign)</span><input type="text" value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="product_launch" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" /></label>
        <label className="text-sm"><span className="block font-medium mb-1">Campaign Term (optional)</span><input type="text" value={term} onChange={(e) => setTerm(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" /></label>
        <label className="text-sm sm:col-span-2"><span className="block font-medium mb-1">Campaign Content (optional)</span><input type="text" value={content} onChange={(e) => setContent(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" /></label>
      </div>
      {err ? <p className="text-sm text-rose-600">{err}</p> : (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4 space-y-3">
          <p className="font-mono text-xs break-all text-[#111827] dark:text-slate-200">{finalUrl}</p>
          <button
            type="button"
            onClick={async () => {
              if (await copyText(finalUrl)) {
                setCopied(true);
                trackToolUsage({ toolId: 'utm-builder', category: 'url', bytesIn: baseUrl.length, bytesOut: finalUrl.length });
                setTimeout(() => setCopied(false), 1800);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied URL' : 'Copy Campaign URL'}
          </button>
        </div>
      )}
    </div>
  );
}

function RedirectCheckerTool() {
  const { trackToolUsage } = useApp();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<{
    initialUrl: string;
    finalUrl: string;
    hopCount: number;
    hops: Array<{ url: string; status: number; statusText: string; location: string | null }>;
  } | null>(null);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setData(null);
    try {
      const resp = await fetch('/api/redirect-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Redirect check failed.');
      setData(json);
      trackToolUsage({ toolId: 'redirect-checker', category: 'url', filesCount: 1, bytesIn: url.length, bytesOut: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCheck} className="flex flex-col sm:flex-row gap-3">
        <input
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          className="flex-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
        />
        <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 whitespace-nowrap">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Check Redirects
        </button>
      </form>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {data && (
        <div className="space-y-4">
          <div className="text-sm text-[#475569] dark:text-slate-300 tabular-nums">
            Traced <strong>{data.hopCount}</strong> redirect hop(s) · Final URL: <span className="font-mono text-[#111827] dark:text-white break-all">{data.finalUrl}</span>
          </div>
          <ol className="space-y-2">
            {data.hops.map((hop, idx) => (
              <li key={idx} className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-3.5 text-sm">
                <span className="font-mono text-xs font-semibold tabular-nums px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                  {hop.status || 'ERR'}
                </span>
                <span className="font-mono text-xs break-all flex-1 text-[#111827] dark:text-slate-200">{hop.url}</span>
                {hop.location && <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function UrlValidatorTool() {
  const [raw, setRaw] = useState('https://ilovetools.thardstudio.com/pdf/merge-pdf?ref=home#workspace');
  let parsed: URL | null = null;
  try {
    parsed = new URL(raw.trim());
  } catch {
    parsed = null;
  }

  return (
    <div className="space-y-5">
      <label className="block text-sm">
        <span className="block font-medium mb-1">URL to inspect</span>
        <input type="text" value={raw} onChange={(e) => setRaw(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 font-mono text-sm" />
      </label>
      {parsed ? (
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" /> Valid URL ({parsed.protocol === 'https:' ? 'HTTPS encrypted' : parsed.protocol})
          </div>
          <div className="overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-slate-800 divide-y divide-[#E2E8F0] dark:divide-slate-800 text-sm">
            {[
              ['Protocol', parsed.protocol],
              ['Hostname', parsed.hostname],
              ['Port', parsed.port || '(default)'],
              ['Pathname', parsed.pathname],
              ['Query string', parsed.search || '(none)'],
              ['Hash fragment', parsed.hash || '(none)'],
            ].map(([label, val]) => (
              <div key={label} className="grid grid-cols-3 gap-4 px-4 py-2.5 bg-white dark:bg-slate-900">
                <span className="font-medium text-[#64748B] dark:text-slate-400">{label}</span>
                <span className="col-span-2 font-mono break-all text-[#111827] dark:text-slate-100">{val}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm text-rose-600 dark:text-rose-400">Invalid URL syntax. Make sure to include a protocol such as https://.</p>
      )}
    </div>
  );
}

export function UrlToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'url-shortener':
      return <UrlShortenerTool />;
    case 'url-encoder':
      return <UrlEncodeDecodeTool mode="encode" />;
    case 'url-decoder':
      return <UrlEncodeDecodeTool mode="decode" />;
    case 'utm-builder':
      return <UtmBuilderTool />;
    case 'redirect-checker':
      return <RedirectCheckerTool />;
    case 'url-validator':
      return <UrlValidatorTool />;
    default:
      return null;
  }
}
