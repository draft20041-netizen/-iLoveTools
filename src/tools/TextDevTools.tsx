import { useEffect, useMemo, useState } from 'react';
import { Copy, RefreshCw, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calcReductionPercent, copyText, formatBytes } from '../utils/format';

function CopyBtn({ value, label = 'Copy', onCopied }: { value: string; label?: string; onCopied?: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(value)) {
          setDone(true);
          onCopied?.();
          setTimeout(() => setDone(false), 1600);
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
    >
      <Copy className="w-3.5 h-3.5" /> {done ? 'Copied' : label}
    </button>
  );
}

// Word & Character Counter
function WordCharCounterTool({ isCharMode = false }: { isCharMode?: boolean }) {
  const [text, setText] = useState('');
  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, '').length;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;
    const bytes = new TextEncoder().encode(text).length;
    const readingMin = words / 225;
    const freq: Record<string, number> = {};
    if (trimmed) {
      for (const w of trimmed.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/)) {
        if (w.length > 3) freq[w] = (freq[w] || 0) + 1;
      }
    }
    const topWords = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return { words, chars, charsNoSpace, sentences, paragraphs, bytes, readingMin, topWords };
  }, [text]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
        {[
          ['Words', stats.words],
          ['Characters', stats.chars],
          ['No spaces', stats.charsNoSpace],
          ['Sentences', stats.sentences],
          ['Paragraphs', stats.paragraphs],
          ['UTF-8 Bytes', stats.bytes],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/50 p-3.5">
            <span className="block text-xs text-[#64748B] dark:text-slate-400">{label}</span>
            <span className="font-mono text-xl font-bold text-[#111827] dark:text-white">{val}</span>
          </div>
        ))}
      </div>

      <textarea
        rows={10}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste your text here..."
        className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-4 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
          Estimated reading time: {stats.readingMin < 1 && stats.words > 0 ? '< 1 min' : `${Math.round(stats.readingMin)} min`} · Speaking time: {stats.words > 0 ? `${Math.max(1, Math.round(stats.words / 135))} min` : '0 min'}
        </span>
        <div className="flex gap-2">
          <CopyBtn value={text} />
          <button type="button" onClick={() => setText('')} className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-rose-600">
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
        </div>
      </div>

      {isCharMode && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-xs tabular-nums">
          {[
            ['SEO Title', 60],
            ['Meta Description', 160],
            ['X / Twitter Post', 280],
            ['SMS Segment', 160],
          ].map(([label, max]) => (
            <div key={String(label)} className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 p-3">
              <div className="flex justify-between font-medium">
                <span>{label}</span>
                <span className={stats.chars > Number(max) ? 'text-rose-600' : 'text-emerald-600'}>{stats.chars}/{max}</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full ${stats.chars > Number(max) ? 'bg-rose-500' : 'bg-blue-600'}`}
                  style={{ width: `${Math.min(100, (stats.chars / Number(max)) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isCharMode && stats.topWords.length > 0 && (
        <div className="pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
          <h3 className="text-xs font-semibold text-[#64748B] dark:text-slate-400 mb-2">Top keywords (4+ letters)</h3>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-mono tabular-nums">
            {stats.topWords.map(([word, count]) => (
              <span key={word} className="text-[#334155] dark:text-slate-300">
                {word} <span className="text-[#94A3B8]">({count})</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Case Converter
function CaseConverterTool() {
  const [text, setText] = useState('');
  const words = (s: string) => s.trim().replace(/[_-]+/g, ' ').split(/\s+/).filter(Boolean);
  const apply = (mode: string) => {
    setText((prev) => {
      switch (mode) {
        case 'upper': return prev.toUpperCase();
        case 'lower': return prev.toLowerCase();
        case 'title': return prev.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
        case 'sentence': return prev.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
        case 'camel': return words(prev).map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join('');
        case 'pascal': return words(prev).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
        case 'snake': return words(prev).map((w) => w.toLowerCase()).join('_');
        case 'kebab': return words(prev).map((w) => w.toLowerCase()).join('-');
        default: return prev;
      }
    });
  };
  return (
    <div className="space-y-4">
      <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text to convert case..." className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-4 text-sm" />
      <div className="flex flex-wrap gap-2">
        {[
          ['upper', 'UPPERCASE'],
          ['lower', 'lowercase'],
          ['title', 'Title Case'],
          ['sentence', 'Sentence case'],
          ['camel', 'camelCase'],
          ['pascal', 'PascalCase'],
          ['snake', 'snake_case'],
          ['kebab', 'kebab-case'],
        ].map(([id, label]) => (
          <button key={id} type="button" onClick={() => apply(id)} className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-3 py-2 text-xs font-semibold hover:border-blue-400">
            {label}
          </button>
        ))}
        <CopyBtn value={text} />
      </div>
    </div>
  );
}

// Remove Duplicate Lines
function DedupeTool() {
  const [text, setText] = useState('');
  const [ignoreCase, setIgnoreCase] = useState(true);
  const [trim, setTrim] = useState(true);
  const [removeBlanks, setRemoveBlanks] = useState(true);
  const [sort, setSort] = useState(false);

  const { result, removed } = useMemo(() => {
    const lines = text.split(/\r?\n/);
    const seen = new Set<string>();
    const kept: string[] = [];
    for (const raw of lines) {
      const val = trim ? raw.trim() : raw;
      if (removeBlanks && val === '') continue;
      const key = ignoreCase ? val.toLowerCase() : val;
      if (!seen.has(key)) {
        seen.add(key);
        kept.push(val);
      }
    }
    if (sort) kept.sort((a, b) => a.localeCompare(b));
    return { result: kept.join('\n'), removed: lines.length - kept.length };
  }, [text, ignoreCase, trim, removeBlanks, sort]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} className="accent-blue-600" /> Ignore case</label>
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={trim} onChange={(e) => setTrim(e.target.checked)} className="accent-blue-600" /> Trim whitespace</label>
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={removeBlanks} onChange={(e) => setRemoveBlanks(e.target.checked)} className="accent-blue-600" /> Drop empty lines</label>
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={sort} onChange={(e) => setSort(e.target.checked)} className="accent-blue-600" /> Sort A–Z</label>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste one item per line..." className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 font-mono text-xs" />
        <textarea readOnly rows={9} value={result} placeholder="Unique lines appear here..." className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-xs" />
      </div>
      <div className="flex items-center justify-between text-xs text-[#64748B]">
        <span className="tabular-nums">Removed {Math.max(0, removed)} duplicate/blank line(s).</span>
        <CopyBtn value={result} />
      </div>
    </div>
  );
}

// Text Reverser
function TextReverserTool() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'chars' | 'words' | 'lines'>('chars');
  const out = useMemo(() => {
    if (mode === 'chars') return Array.from(text).reverse().join('');
    if (mode === 'words') return text.split(/(\s+)/).reverse().join('');
    return text.split('\n').reverse().join('\n');
  }, [text, mode]);
  return (
    <div className="space-y-4">
      <div className="flex gap-2 p-1 rounded-lg bg-[#F1F5F9] dark:bg-slate-800 w-fit">
        {(['chars', 'words', 'lines'] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${mode === m ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-[#64748B]'}`}>{m}</button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Input text..." className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm" />
        <textarea readOnly rows={6} value={out} className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 text-sm" />
      </div>
      <CopyBtn value={out} />
    </div>
  );
}

// Text to Slug
function SlugTool() {
  const [text, setText] = useState('How to Compress a PDF Without Losing Quality!');
  const [sep, setSep] = useState<'-' | '_'>('-');
  const slug = useMemo(
    () =>
      text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9\s-_]/g, '')
        .trim()
        .replace(/[\s-_]+/g, sep),
    [text, sep]
  );
  return (
    <div className="space-y-4">
      <input type="text" value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm" />
      <div className="flex gap-2">
        <button type="button" onClick={() => setSep('-')} className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${sep === '-' ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40' : 'border-[#E2E8F0] dark:border-slate-700'}`}>Hyphen (-)</button>
        <button type="button" onClick={() => setSep('_')} className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${sep === '_' ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40' : 'border-[#E2E8F0] dark:border-slate-700'}`}>Underscore (_)</button>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4">
        <span className="font-mono text-sm break-all">{slug}</span>
        <CopyBtn value={slug} />
      </div>
    </div>
  );
}

// Lorem Ipsum Generator
const LOREM_WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur'.split(' ');

function LoremTool() {
  const [mode, setMode] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [count, setCount] = useState(3);
  const output = useMemo(() => {
    const makeSentence = (seed: number, len = 14) => {
      const words = Array.from({ length: len }, (_, i) => LOREM_WORDS[(seed + i) % LOREM_WORDS.length]);
      words[0] = words[0][0].toUpperCase() + words[0].slice(1);
      return `${words.join(' ')}.`;
    };
    if (mode === 'words') return Array.from({ length: count }, (_, i) => LOREM_WORDS[i % LOREM_WORDS.length]).join(' ');
    if (mode === 'sentences') return Array.from({ length: count }, (_, i) => makeSentence(i * 5, 11 + (i % 6))).join(' ');
    return Array.from({ length: count }, (_, p) => Array.from({ length: 4 }, (_, s) => makeSentence(p * 17 + s * 7, 12 + (s % 5))).join(' ')).join('\n\n');
  }, [mode, count]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
          <option value="paragraphs">Paragraphs</option>
          <option value="sentences">Sentences</option>
          <option value="words">Words</option>
        </select>
        <input type="number" min={1} max={100} value={count} onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} className="w-24 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm tabular-nums" />
        <CopyBtn value={output} />
      </div>
      <textarea readOnly rows={10} value={output} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-4 text-sm leading-relaxed" />
    </div>
  );
}

// Find and Replace
function FindReplaceTool() {
  const [text, setText] = useState('');
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [matchCase, setMatchCase] = useState(false);

  const { output, count, err } = useMemo(() => {
    if (!find) return { output: text, count: 0, err: '' };
    try {
      const pattern = useRegex ? new RegExp(find, matchCase ? 'g' : 'gi') : new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? 'g' : 'gi');
      const matches = text.match(pattern);
      return { output: text.replace(pattern, replace), count: matches ? matches.length : 0, err: '' };
    } catch {
      return { output: text, count: 0, err: 'Invalid regular expression syntax.' };
    }
  }, [text, find, replace, useRegex, matchCase]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input type="text" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find..." className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
        <input type="text" value={replace} onChange={(e) => setReplace(e.target.value)} placeholder="Replace with..." className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} className="accent-blue-600" /> Match case</label>
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} className="accent-blue-600" /> Regular expression</label>
        <span className="text-xs text-[#64748B] self-center tabular-nums">{count} match(es)</span>
      </div>
      {err && <p className="text-sm text-rose-600">{err}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder="Source text..." className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm" />
        <textarea readOnly rows={8} value={output} placeholder="Result..." className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 text-sm" />
      </div>
      <CopyBtn value={output} />
    </div>
  );
}

// JSON Formatter / Validator
function sortObjectDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortObjectDeep);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      out[k] = sortObjectDeep((val as Record<string, unknown>)[k]);
    }
    return out;
  }
  return val;
}

function JsonTool({ validatorOnly = false }: { validatorOnly?: boolean }) {
  const [input, setInput] = useState('{"brand":"iLoveTools","free":true,"tools":["PDF","Image","QR"]}');
  const [indent, setIndent] = useState(2);
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const run = (mode: 'format' | 'minify' | 'sort' | 'validate') => {
    try {
      const parsed = JSON.parse(input);
      const summary = Array.isArray(parsed)
        ? `Valid JSON array with ${parsed.length} item(s).`
        : parsed && typeof parsed === 'object'
          ? `Valid JSON object with ${Object.keys(parsed).length} top-level key(s).`
          : `Valid JSON primitive (${typeof parsed}).`;
      setStatus({ ok: true, message: summary });
      if (mode === 'minify') setOutput(JSON.stringify(parsed));
      else if (mode === 'sort') setOutput(JSON.stringify(sortObjectDeep(parsed), null, indent));
      else setOutput(JSON.stringify(parsed, null, indent));
    } catch (err) {
      setStatus({ ok: false, message: err instanceof Error ? err.message : 'Invalid JSON.' });
      setOutput('');
    }
  };

  useEffect(() => {
    if (validatorOnly) run('validate');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, validatorOnly]);

  return (
    <div className="space-y-4">
      <textarea rows={8} value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 font-mono text-xs" />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => run('format')} className="rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white">Format ({indent} spaces)</button>
        <button type="button" onClick={() => run('sort')} className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3.5 py-2 text-xs font-semibold">Sort Keys</button>
        <button type="button" onClick={() => run('minify')} className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3.5 py-2 text-xs font-semibold">Minify</button>
        <select value={indent} onChange={(e) => setIndent(Number(e.target.value))} className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs">
          <option value={2}>2 spaces</option>
          <option value={4}>4 spaces</option>
        </select>
        {output && <CopyBtn value={output} />}
      </div>
      {status && (
        <p className={`text-sm font-medium ${status.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
          {status.message}
        </p>
      )}
      {!validatorOnly && output && (
        <textarea readOnly rows={8} value={output} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-xs" />
      )}
    </div>
  );
}

// Base64 Encode / Decode
function Base64Tool({ mode }: { mode: 'encode' | 'decode' }) {
  const [input, setInput] = useState('');
  const [urlSafe, setUrlSafe] = useState(false);

  const { output, err } = useMemo(() => {
    if (!input) return { output: '', err: '' };
    try {
      if (mode === 'encode') {
        const bytes = new TextEncoder().encode(input);
        let bin = '';
        bytes.forEach((b) => { bin += String.fromCharCode(b); });
        let b64 = btoa(bin);
        if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        return { output: b64, err: '' };
      } else {
        let cleaned = input.trim().replace(/-/g, '+').replace(/_/g, '/');
        while (cleaned.length % 4 !== 0) cleaned += '=';
        const bin = atob(cleaned);
        const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
        return { output: new TextDecoder().decode(bytes), err: '' };
      }
    } catch {
      return { output: '', err: 'Invalid Base64 string.' };
    }
  }, [input, mode, urlSafe]);

  return (
    <div className="space-y-4">
      <textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} placeholder={mode === 'encode' ? 'Enter UTF-8 text...' : 'Paste Base64 string...'} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 font-mono text-sm" />
      {mode === 'encode' && <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} className="accent-blue-600" /> URL-safe Base64</label>}
      {err && <p className="text-sm text-rose-600">{err}</p>}
      <textarea readOnly rows={5} value={output} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-sm" />
      <CopyBtn value={output} />
    </div>
  );
}

// Password Generator
function PasswordGeneratorTool() {
  const [length, setLength] = useState(18);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [password, setPassword] = useState('');

  const generate = () => {
    let chars = '';
    if (upper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (lower) chars += 'abcdefghijklmnopqrstuvwxyz';
    if (digits) chars += '0123456789';
    if (symbols) chars += '!@#$%^&*()-_=+[]{};:,.?';
    if (!chars) chars = 'abcdefghijklmnopqrstuvwxyz';
    const arr = new Uint32Array(length);
    crypto.getRandomValues(arr);
    let out = '';
    for (let i = 0; i < length; i += 1) {
      out += chars[arr[i] % chars.length];
    }
    setPassword(out);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length, upper, lower, digits, symbols]);

  const poolSize = (upper ? 26 : 0) + (lower ? 26 : 0) + (digits ? 10 : 0) + (symbols ? 24 : 0) || 26;
  const entropy = Math.round(length * Math.log2(poolSize));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4">
        <span className="font-mono text-lg font-semibold break-all flex-1 text-[#111827] dark:text-white">{password}</span>
        <button type="button" onClick={generate} className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800" aria-label="Regenerate"><RefreshCw className="w-4 h-4" /></button>
        <CopyBtn value={password} />
      </div>
      <div className="space-y-3">
        <label className="block text-sm">
          <span className="block font-medium mb-1">Length ({length} characters · ~{entropy} bits entropy)</span>
          <input type="range" min={8} max={64} value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full max-w-md accent-blue-600" />
        </label>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} className="accent-blue-600" /> Uppercase (A–Z)</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={lower} onChange={(e) => setLower(e.target.checked)} className="accent-blue-600" /> Lowercase (a–z)</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={digits} onChange={(e) => setDigits(e.target.checked)} className="accent-blue-600" /> Numbers (0–9)</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} className="accent-blue-600" /> Symbols (!@#$)</label>
        </div>
      </div>
    </div>
  );
}

// UUID Generator
function UuidGeneratorTool() {
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [list, setList] = useState<string[]>([]);

  const generate = () => {
    const items = Array.from({ length: count }, () => {
      let id: string = crypto.randomUUID();
      if (!hyphens) id = id.replace(/-/g, '');
      if (uppercase) id = id.toUpperCase();
      return id;
    });
    setList(items);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, uppercase, hyphens]);

  const joined = list.join('\n');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2">Count <input type="number" min={1} max={100} value={count} onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} className="w-20 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 tabular-nums" /></label>
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="accent-blue-600" /> Uppercase</label>
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={hyphens} onChange={(e) => setHyphens(e.target.checked)} className="accent-blue-600" /> Hyphens</label>
        <button type="button" onClick={generate} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-1.5 text-xs font-semibold text-white"><RefreshCw className="w-3.5 h-3.5" /> Regenerate</button>
        <CopyBtn value={joined} label="Copy All" />
      </div>
      <textarea readOnly rows={Math.min(14, Math.max(4, count))} value={joined} className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-4 font-mono text-sm" />
    </div>
  );
}

// Hash Generator (Web Crypto SHA)
function HashGeneratorTool() {
  const [input, setInput] = useState('iLoveTools');
  const [hashes, setHashes] = useState<Record<string, string>>({});

  const compute = async (data: BufferSource) => {
    const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
    const out: Record<string, string> = {};
    for (const algo of algos) {
      const digest = await crypto.subtle.digest(algo, data);
      out[algo] = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    setHashes(out);
  };

  useEffect(() => {
    compute(new TextEncoder().encode(input));
  }, [input]);

  return (
    <div className="space-y-5">
      <textarea rows={4} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type text to compute SHA digests..." className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 font-mono text-sm" />
      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--brand-accent,#2563EB)] cursor-pointer">
        Or compute checksum of a local file:
        <input type="file" className="text-xs text-slate-500" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) compute(await f.arrayBuffer());
        }} />
      </label>
      <div className="space-y-3">
        {Object.entries(hashes).map(([algo, val]) => (
          <div key={algo} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-[#64748B]">{algo}</span>
              <CopyBtn value={val} />
            </div>
            <p className="font-mono text-xs break-all text-[#111827] dark:text-slate-100">{val}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// HTML / CSS / JS Minifier
function MinifierTool({ lang }: { lang: 'html' | 'css' | 'js' }) {
  const { trackToolUsage } = useApp();
  const [input, setInput] = useState('');
  const output = useMemo(() => {
    if (!input) return '';
    if (lang === 'html') {
      return input.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    }
    if (lang === 'css') {
      return input.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{}:;,>+~])\s*/g, '$1').replace(/;}/g, '}').replace(/\s+/g, ' ').trim();
    }
    // Safe quote-preserving JS comment & whitespace strip
    return input
      .replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/.*$/gm, (m, str) => str || '')
      .replace(/^\s+|\s+$/gm, '')
      .replace(/\n{2,}/g, '\n')
      .trim();
  }, [input, lang]);

  const inBytes = new TextEncoder().encode(input).length;
  const outBytes = new TextEncoder().encode(output).length;
  const saved = calcReductionPercent(inBytes, outBytes);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea rows={10} value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Paste ${lang.toUpperCase()} code...`} className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3 font-mono text-xs" />
        <textarea readOnly rows={10} value={output} placeholder="Minified output..." className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-xs" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
        <span className="text-[#64748B] dark:text-slate-400">
          {formatBytes(inBytes)} → {formatBytes(outBytes)} {inBytes > 0 ? `(${saved > 0 ? `-${saved}% saved` : '0%'})` : ''}
        </span>
        <CopyBtn value={output} onCopied={() => trackToolUsage({ toolId: `${lang}-minifier`, category: 'dev', bytesIn: inBytes, bytesOut: outBytes })} />
      </div>
    </div>
  );
}

// Color Picker & WCAG Contrast
function ColorPickerTool() {
  const [hex, setHex] = useState('#2563EB');
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  const lum = (val: number) => {
    const s = val / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const L = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
  const contrastWhite = ((1.05) / (L + 0.05)).toFixed(2);
  const contrastDark = ((L + 0.05) / 0.05).toFixed(2);
  const rgbStr = `rgb(${r}, ${g}, ${b})`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <input type="color" value={hex} onChange={(e) => setHex(e.target.value.toUpperCase())} className="h-16 w-20 rounded-xl border border-[#E2E8F0] cursor-pointer" />
          <input type="text" value={hex} onChange={(e) => /^#[0-9a-fA-F]{0,6}$/.test(e.target.value) && setHex(e.target.value.toUpperCase())} className="w-36 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm" />
        </div>
        <div className="space-y-2 text-sm">
          {[hex, rgbStr].map((val) => (
            <div key={val} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] dark:border-slate-800 px-3.5 py-2.5 font-mono">
              <span>{val}</span>
              <CopyBtn value={val} />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-3 tabular-nums">
        <div className="rounded-xl p-5 text-white font-semibold" style={{ backgroundColor: hex }}>
          White text sample · Contrast {contrastWhite}:1 ({Number(contrastWhite) >= 4.5 ? 'AA Pass' : 'Low'})
        </div>
        <div className="rounded-xl p-5 text-[#111827] font-semibold" style={{ backgroundColor: hex }}>
          Dark text sample · Contrast {contrastDark}:1 ({Number(contrastDark) >= 4.5 ? 'AA Pass' : 'Low'})
        </div>
      </div>
    </div>
  );
}

// CSS Gradient Generator
function GradientTool() {
  const [type, setType] = useState<'linear' | 'radial'>('linear');
  const [angle, setAngle] = useState(135);
  const [c1, setC1] = useState('#2563EB');
  const [c2, setC2] = useState('#0EA5E9');
  const css = type === 'linear' ? `background: linear-gradient(${angle}deg, ${c1}, ${c2});` : `background: radial-gradient(circle, ${c1}, ${c2});`;

  return (
    <div className="space-y-5">
      <div className="h-44 rounded-2xl border border-[#E2E8F0] dark:border-slate-700" style={{ background: type === 'linear' ? `linear-gradient(${angle}deg, ${c1}, ${c2})` : `radial-gradient(circle, ${c1}, ${c2})` }} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
        <label><span className="block font-medium mb-1">Type</span><select value={type} onChange={(e) => setType(e.target.value as 'linear' | 'radial')} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"><option value="linear">Linear</option><option value="radial">Radial</option></select></label>
        <label><span className="block font-medium mb-1">Angle ({angle}°)</span><input type="range" min={0} max={360} value={angle} disabled={type === 'radial'} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-blue-600 mt-2" /></label>
        <label><span className="block font-medium mb-1">Start color</span><input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="h-10 w-20 rounded border cursor-pointer" /></label>
        <label><span className="block font-medium mb-1">End color</span><input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="h-10 w-20 rounded border cursor-pointer" /></label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-4">
        <code className="text-xs font-mono">{css}</code>
        <CopyBtn value={css} />
      </div>
    </div>
  );
}

// Timestamp Converter
function TimestampTool() {
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));
  const [input, setInput] = useState(String(Math.floor(Date.now() / 1000)));
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const parsedDate = useMemo(() => {
    const num = Number(input.trim());
    if (!Number.isNaN(num) && input.trim() !== '') {
      const ms = Math.abs(num) >= 1e12 ? num : num * 1000;
      const d = new Date(ms);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(input);
    return Number.isNaN(d.getTime()) ? null : d;
  }, [input]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-4 flex items-center justify-between tabular-nums">
        <div>
          <span className="block text-xs text-[#64748B]">Current Unix epoch (seconds)</span>
          <span className="font-mono text-xl font-bold">{now}</span>
        </div>
        <button type="button" onClick={() => setInput(String(now))} className="text-xs font-semibold text-[var(--brand-accent,#2563EB)] hover:underline">Use current</button>
      </div>
      <label className="block text-sm">
        <span className="block font-medium mb-1">Unix timestamp or date string</span>
        <input type="text" value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 font-mono text-sm" />
      </label>
      {parsedDate && (
        <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 text-sm tabular-nums">
          {[
            ['Seconds', String(Math.floor(parsedDate.getTime() / 1000))],
            ['Milliseconds', String(parsedDate.getTime())],
            ['ISO 8601', parsedDate.toISOString()],
            ['UTC', parsedDate.toUTCString()],
            ['Local', parsedDate.toLocaleString()],
          ].map(([label, val]) => (
            <div key={label} className="grid grid-cols-3 gap-4 px-4 py-2.5 bg-white dark:bg-slate-900">
              <span className="text-[#64748B]">{label}</span>
              <span className="col-span-2 font-mono">{val}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Percentage Calculator
function PercentageCalculatorTool() {
  const [p1, setP1] = useState(15);
  const [v1, setV1] = useState(200);
  const [a2, setA2] = useState(45);
  const [b2, setB2] = useState(180);
  const [from3, setFrom3] = useState(80);
  const [to3, setTo3] = useState(100);

  return (
    <div className="space-y-4 tabular-nums">
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 p-4 flex flex-wrap items-center gap-3 text-sm">
        <span>What is</span>
        <input type="number" value={p1} onChange={(e) => setP1(Number(e.target.value))} className="w-24 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5" />
        <span>% of</span>
        <input type="number" value={v1} onChange={(e) => setV1(Number(e.target.value))} className="w-28 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5" />
        <span>=</span>
        <strong className="font-mono text-base text-[var(--brand-accent,#2563EB)]">{((p1 / 100) * v1).toFixed(2)}</strong>
      </div>
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 p-4 flex flex-wrap items-center gap-3 text-sm">
        <input type="number" value={a2} onChange={(e) => setA2(Number(e.target.value))} className="w-24 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5" />
        <span>is what % of</span>
        <input type="number" value={b2} onChange={(e) => setB2(Number(e.target.value))} className="w-28 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5" />
        <span>=</span>
        <strong className="font-mono text-base text-[var(--brand-accent,#2563EB)]">{b2 !== 0 ? `${((a2 / b2) * 100).toFixed(2)}%` : '—'}</strong>
      </div>
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 p-4 flex flex-wrap items-center gap-3 text-sm">
        <span>Change from</span>
        <input type="number" value={from3} onChange={(e) => setFrom3(Number(e.target.value))} className="w-24 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5" />
        <span>to</span>
        <input type="number" value={to3} onChange={(e) => setTo3(Number(e.target.value))} className="w-24 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5" />
        <span>=</span>
        <strong className="font-mono text-base text-[var(--brand-accent,#2563EB)]">{from3 !== 0 ? `${(((to3 - from3) / Math.abs(from3)) * 100).toFixed(2)}%` : '—'}</strong>
      </div>
    </div>
  );
}

// Age Calculator
function AgeCalculatorTool() {
  const [dob, setDob] = useState('1998-06-15');
  const [asOf, setAsOf] = useState(new Date().toISOString().slice(0, 10));

  const calc = useMemo(() => {
    const start = new Date(`${dob}T00:00:00`);
    const end = new Date(`${asOf}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return null;
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();
    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const totalDays = Math.floor((end.getTime() - start.getTime()) / 86400000);
    return { years, months, days, totalDays, totalWeeks: Math.floor(totalDays / 7) };
  }, [dob, asOf]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-sm"><span className="block font-medium mb-1">Date of birth</span><input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" /></label>
        <label className="text-sm"><span className="block font-medium mb-1">Calculate age as of</span><input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" /></label>
      </div>
      {calc ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
          {[
            ['Years', calc.years],
            ['Months', calc.months],
            ['Days', calc.days],
            ['Total Days', calc.totalDays.toLocaleString()],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-4">
              <span className="block text-xs text-[#64748B]">{label}</span>
              <span className="font-mono text-2xl font-bold">{val}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-rose-600">Date of birth must be before the reference date.</p>
      )}
    </div>
  );
}

// Unit Converter
const UNIT_GROUPS: Record<string, Record<string, number>> = {
  Length: { Meters: 1, Kilometers: 1000, Centimeters: 0.01, Millimeters: 0.001, Miles: 1609.344, Yards: 0.9144, Feet: 0.3048, Inches: 0.0254 },
  Weight: { Kilograms: 1, Grams: 0.001, Milligrams: 0.000001, Pounds: 0.453592, Ounces: 0.0283495, 'Metric Tons': 1000 },
  Data: { Bytes: 1, KB: 1000, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1048576, GiB: 1073741824 },
  Time: { Seconds: 1, Minutes: 60, Hours: 3600, Days: 86400, Weeks: 604800 },
};

function UnitConverterTool() {
  const [group, setGroup] = useState<'Length' | 'Weight' | 'Data' | 'Time' | 'Temperature'>('Length');
  const [amount, setAmount] = useState(1);
  const [from, setFrom] = useState('Kilometers');
  const [to, setTo] = useState('Miles');

  const units = group === 'Temperature' ? ['Celsius', 'Fahrenheit', 'Kelvin'] : Object.keys(UNIT_GROUPS[group]);
  useEffect(() => {
    setFrom(units[0]);
    setTo(units[1] || units[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group]);

  const result = useMemo(() => {
    if (group === 'Temperature') {
      let c = amount;
      if (from === 'Fahrenheit') c = ((amount - 32) * 5) / 9;
      if (from === 'Kelvin') c = amount - 273.15;
      if (to === 'Fahrenheit') return (c * 9) / 5 + 32;
      if (to === 'Kelvin') return c + 273.15;
      return c;
    }
    const map = UNIT_GROUPS[group];
    const base = amount * (map[from] || 1);
    return base / (map[to] || 1);
  }, [group, amount, from, to]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(['Length', 'Weight', 'Temperature', 'Data', 'Time'] as const).map((g) => (
          <button key={g} type="button" onClick={() => setGroup(g)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${group === g ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300' : 'border-[#E2E8F0] dark:border-slate-700'}`}>{g}</button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="text-sm"><span className="block font-medium mb-1">Value</span><input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 tabular-nums" /></label>
        <label className="text-sm"><span className="block font-medium mb-1">From</span><select value={from} onChange={(e) => setFrom(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">{units.map((u) => <option key={u} value={u}>{u}</option>)}</select></label>
        <label className="text-sm"><span className="block font-medium mb-1">To</span><select value={to} onChange={(e) => setTo(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">{units.map((u) => <option key={u} value={u}>{u}</option>)}</select></label>
      </div>
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-5 text-xl font-mono font-bold tabular-nums">
        {amount} {from} = {Number.isFinite(result) ? parseFloat(result.toFixed(6)) : '—'} {to}
      </div>
    </div>
  );
}

// Standard Calculator (safe recursive arithmetic parser — no eval)
function evalSafeExpr(expr: string): number {
  const cleaned = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!/^[0-9+\-*/().]+$/.test(cleaned)) throw new Error('Invalid expression');
  let pos = 0;
  const parseExpr = (): number => {
    let left = parseTerm();
    while (pos < cleaned.length && (cleaned[pos] === '+' || cleaned[pos] === '-')) {
      const op = cleaned[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };
  const parseTerm = (): number => {
    let left = parseFactor();
    while (pos < cleaned.length && (cleaned[pos] === '*' || cleaned[pos] === '/')) {
      const op = cleaned[pos++];
      const right = parseFactor();
      if (op === '/' && right === 0) throw new Error('Division by zero');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };
  const parseFactor = (): number => {
    if (cleaned[pos] === '(') {
      pos += 1;
      const val = parseExpr();
      if (cleaned[pos] !== ')') throw new Error('Unmatched parenthesis');
      pos += 1;
      return val;
    }
    let sign = 1;
    if (cleaned[pos] === '-') { sign = -1; pos += 1; }
    else if (cleaned[pos] === '+') pos += 1;
    const start = pos;
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) pos += 1;
    const num = parseFloat(cleaned.slice(start, pos));
    if (Number.isNaN(num)) throw new Error('Invalid number');
    return sign * num;
  };
  const res = parseExpr();
  if (pos !== cleaned.length) throw new Error('Unexpected token');
  return res;
}

function CalculatorTool() {
  const [display, setDisplay] = useState('0');
  const [history, setHistory] = useState<string[]>([]);

  const press = (k: string) => {
    if (k === 'C') return setDisplay('0');
    if (k === '⌫') return setDisplay((d) => (d.length > 1 ? d.slice(0, -1) : '0'));
    if (k === '=') {
      try {
        const res = evalSafeExpr(display);
        const formatted = String(parseFloat(res.toFixed(10)));
        setHistory((h) => [`${display} = ${formatted}`, ...h].slice(0, 6));
        setDisplay(formatted);
      } catch {
        setDisplay('Error');
      }
      return;
    }
    setDisplay((d) => (d === '0' || d === 'Error' ? k : d + k));
  };

  const keys = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='];

  return (
    <div className="max-w-xs space-y-4">
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 px-4 py-5 text-right font-mono text-2xl font-bold truncate tabular-nums">
        {display}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            className={`h-12 rounded-xl font-mono text-base font-semibold transition-colors ${
              k === '='
                ? 'bg-[var(--brand-accent,#2563EB)] text-white hover:opacity-95'
                : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      {history.length > 0 && (
        <div className="pt-2 space-y-1 text-xs font-mono text-[#64748B] tabular-nums">
          {history.map((line, i) => <div key={i}>{line}</div>)}
        </div>
      )}
    </div>
  );
}

export function TextDevToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'word-counter': return <WordCharCounterTool />;
    case 'character-counter': return <WordCharCounterTool isCharMode />;
    case 'case-converter': return <CaseConverterTool />;
    case 'remove-duplicate-lines': return <DedupeTool />;
    case 'text-reverser': return <TextReverserTool />;
    case 'text-to-slug': return <SlugTool />;
    case 'lorem-ipsum-generator': return <LoremTool />;
    case 'find-and-replace': return <FindReplaceTool />;
    case 'json-formatter': return <JsonTool />;
    case 'json-validator': return <JsonTool validatorOnly />;
    case 'base64-encoder': return <Base64Tool mode="encode" />;
    case 'base64-decoder': return <Base64Tool mode="decode" />;
    case 'password-generator': return <PasswordGeneratorTool />;
    case 'uuid-generator': return <UuidGeneratorTool />;
    case 'hash-generator': return <HashGeneratorTool />;
    case 'html-minifier': return <MinifierTool lang="html" />;
    case 'css-minifier': return <MinifierTool lang="css" />;
    case 'js-minifier': return <MinifierTool lang="js" />;
    case 'color-picker': return <ColorPickerTool />;
    case 'css-gradient-generator': return <GradientTool />;
    case 'timestamp-converter': return <TimestampTool />;
    case 'percentage-calculator': return <PercentageCalculatorTool />;
    case 'age-calculator': return <AgeCalculatorTool />;
    case 'unit-converter': return <UnitConverterTool />;
    case 'calculator': return <CalculatorTool />;
    default: return null;
  }
}
