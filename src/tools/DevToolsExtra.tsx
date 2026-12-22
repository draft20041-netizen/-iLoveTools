import { useMemo, useState } from 'react';
import { Check, Copy, Download, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { downloadBlob } from '../utils/format';

export const DEV_EXTRA_TOOL_IDS = new Set([
  'json-to-typescript',
  'sql-formatter',
  'cron-expression-builder',
  'chmod-calculator',
  'http-status-lookup',
  'html-entity-encoder',
  'url-query-parser',
  'css-box-shadow-generator',
  'xml-formatter',
  'yaml-json-converter',
  'hex-rgb-hsl-converter',
  'lorem-json-generator',
]);

function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard denied
    }
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!value}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

/* ──────────────── 1. JSON to TypeScript ──────────────── */

function sanitizeIdent(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_$]/g, '');
  if (!cleaned) return 'Root';
  return /^[0-9]/.test(cleaned) ? `I${cleaned}` : cleaned;
}

function pascalCase(raw: string): string {
  return sanitizeIdent(
    raw
      .split(/[\s_-]+/)
      .filter(Boolean)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join('')
  );
}

function jsonToTs(input: string, rootName: string, useType: boolean, optionalAll: boolean): string {
  const parsed = JSON.parse(input);
  const definitions: string[] = [];
  const usedNames = new Set<string>();

  const uniqueName = (base: string): string => {
    let candidate = pascalCase(base);
    let idx = 2;
    while (usedNames.has(candidate)) {
      candidate = `${pascalCase(base)}${idx++}`;
    }
    usedNames.add(candidate);
    return candidate;
  };

  const infer = (val: unknown, suggestedName: string): string => {
    if (val === null) return 'null';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]';
      const itemTypes = Array.from(new Set(val.map((item) => infer(item, `${suggestedName}Item`))));
      if (itemTypes.length === 1) return `${itemTypes[0]}[]`;
      return `(${itemTypes.join(' | ')})[]`;
    }
    const t = typeof val;
    if (t === 'string' || t === 'number' || t === 'boolean') return t;
    if (t === 'object') {
      const entries = Object.entries(val as Record<string, unknown>);
      const ifaceName = uniqueName(suggestedName);
      if (entries.length === 0) {
        definitions.push(
          useType
            ? `export type ${ifaceName} = Record<string, unknown>;`
            : `export interface ${ifaceName} {\n  [key: string]: unknown;\n}`
        );
        return ifaceName;
      }
      const lines = entries.map(([k, v]) => {
        const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        const childType = infer(v, k);
        return `  ${safeKey}${optionalAll ? '?' : ''}: ${childType};`;
      });
      definitions.push(
        useType
          ? `export type ${ifaceName} = {\n${lines.join('\n')}\n};`
          : `export interface ${ifaceName} {\n${lines.join('\n')}\n}`
      );
      return ifaceName;
    }
    return 'unknown';
  };

  const rootType = infer(parsed, rootName || 'Root');
  if (Array.isArray(parsed) || parsed === null || typeof parsed !== 'object') {
    definitions.push(`export type ${pascalCase(rootName || 'Root')} = ${rootType};`);
  }
  return definitions.reverse().join('\n\n');
}

function JsonToTypeScriptTool() {
  const [input, setInput] = useState(
    `{\n  "id": 101,\n  "name": "Ada Lovelace",\n  "active": true,\n  "roles": ["admin", "editor"],\n  "profile": {\n    "email": "ada@example.com",\n    "score": 98.5\n  }\n}`
  );
  const [rootName, setRootName] = useState('User');
  const [useType, setUseType] = useState(false);
  const [optionalAll, setOptionalAll] = useState(false);

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    try {
      return { output: jsonToTs(input, rootName, useType, optionalAll), error: '' };
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'Invalid JSON' };
    }
  }, [input, rootName, useType, optionalAll]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-medium text-[#475569] dark:text-slate-300">
          Root name
          <input
            type="text"
            value={rootName}
            onChange={(e) => setRootName(e.target.value)}
            className="w-32 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono"
          />
        </label>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={useType} onChange={(e) => setUseType(e.target.checked)} className="rounded" />
          Use type alias
        </label>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={optionalAll}
            onChange={(e) => setOptionalAll(e.target.checked)}
            className="rounded"
          />
          Optional properties (?)
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-[#475569] dark:text-slate-300">Input JSON</span>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            spellCheck={false}
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3.5 font-mono text-xs leading-relaxed"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#475569] dark:text-slate-300">Generated TypeScript</span>
            <div className="flex items-center gap-2">
              <CopyButton value={output} />
              <button
                type="button"
                disabled={!output}
                onClick={() =>
                  downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), `${pascalCase(rootName || 'types')}.ts`)
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" /> .ts
              </button>
            </div>
          </div>
          {error ? (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-mono text-rose-700 dark:text-rose-300">
              {error}
            </div>
          ) : (
            <textarea
              readOnly
              value={output}
              rows={14}
              spellCheck={false}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 font-mono text-xs leading-relaxed"
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 2. SQL Formatter ──────────────── */

const SQL_CLAUSES = [
  'SELECT',
  'FROM',
  'WHERE',
  'GROUP BY',
  'HAVING',
  'ORDER BY',
  'LIMIT',
  'OFFSET',
  'LEFT JOIN',
  'RIGHT JOIN',
  'INNER JOIN',
  'FULL OUTER JOIN',
  'CROSS JOIN',
  'JOIN',
  'UNION ALL',
  'UNION',
  'INSERT INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE FROM',
  'CREATE TABLE',
  'ON',
  'AND',
  'OR',
];

function formatSql(sql: string, uppercase: boolean, minify: boolean): string {
  const collapsed = sql.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  if (minify) return collapsed;

  let out = collapsed;
  for (const kw of SQL_CLAUSES) {
    const escaped = kw.replace(/\s+/g, '\\s+');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    out = out.replace(regex, (m) => {
      const text = uppercase ? kw.toUpperCase() : m;
      if (kw === 'AND' || kw === 'OR' || kw === 'ON') return `\n  ${text}`;
      return `\n${text}`;
    });
  }
  out = out.replace(/,\s*/g, ',\n  ');
  return out
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line, idx) => idx > 0 || line.trim().length > 0)
    .join('\n')
    .trim();
}

function SqlFormatterTool() {
  const [input, setInput] = useState(
    "select u.id, u.name, count(o.id) as orders from users u left join orders o on u.id = o.user_id where u.active = 1 and o.total > 25 group by u.id, u.name order by orders desc limit 20;"
  );
  const [uppercase, setUppercase] = useState(true);
  const [minify, setMinify] = useState(false);

  const output = useMemo(() => formatSql(input, uppercase, minify), [input, uppercase, minify]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="rounded" />
          Uppercase keywords
        </label>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={minify} onChange={(e) => setMinify(e.target.checked)} className="rounded" />
          Minify single line
        </label>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-[#475569] dark:text-slate-300">SQL Input</span>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            spellCheck={false}
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3.5 font-mono text-xs leading-relaxed"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#475569] dark:text-slate-300">Formatted SQL</span>
            <CopyButton value={output} />
          </div>
          <textarea
            readOnly
            value={output}
            rows={12}
            spellCheck={false}
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 font-mono text-xs leading-relaxed"
          />
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 3. Cron Expression Builder ──────────────── */

function matchesCronField(field: string, val: number, min: number, max: number): boolean {
  const f = field.trim();
  if (f === '*') return true;
  return f.split(',').some((part) => {
    const p = part.trim();
    if (!p) return false;
    const [rangePart, stepPart] = p.split('/');
    const step = stepPart ? Number(stepPart) : 1;
    if (!Number.isInteger(step) || step <= 0) return false;
    if (rangePart === '*') return (val - min) % step === 0;
    if (rangePart.includes('-')) {
      const [aStr, bStr] = rangePart.split('-');
      const a = Number(aStr);
      const b = Number(bStr);
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < min || b > max) return false;
      return val >= a && val <= b && (val - a) % step === 0;
    }
    const single = Number(rangePart);
    return Number.isInteger(single) && single === val;
  });
}

function getNextCronRuns(expr: string, count = 5): { runs: string[]; error: string } {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return { runs: [], error: 'Enter a valid 5-field cron expression (min hour dom mon dow).' };
  const [minF, hourF, domF, monF, dowF] = parts;
  const cursor = new Date();
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);
  const runs: string[] = [];
  let iterations = 0;
  const maxIter = 525_600; // 1 year in minutes

  while (runs.length < count && iterations < maxIter) {
    iterations += 1;
    const mon = cursor.getMonth() + 1;
    const dom = cursor.getDate();
    const dow = cursor.getDay();
    const hour = cursor.getHours();
    const min = cursor.getMinutes();

    if (
      matchesCronField(monF, mon, 1, 12) &&
      matchesCronField(domF, dom, 1, 31) &&
      matchesCronField(dowF, dow, 0, 6) &&
      matchesCronField(hourF, hour, 0, 23) &&
      matchesCronField(minF, min, 0, 59)
    ) {
      runs.push(cursor.toLocaleString());
    }
    cursor.setMinutes(cursor.getMinutes() + 1);
  }
  return { runs, error: runs.length === 0 ? 'No matching run times found within the next year.' : '' };
}

const CRON_PRESETS: Array<[string, string]> = [
  ['Every minute', '* * * * *'],
  ['Every 15 min', '*/15 * * * *'],
  ['Hourly', '0 * * * *'],
  ['Daily 9:00 AM', '0 9 * * *'],
  ['Weekdays 8:30 AM', '30 8 * * 1-5'],
  ['Weekly Sunday', '0 0 * * 0'],
  ['Monthly 1st', '0 0 1 * *'],
];

function CronBuilderTool() {
  const [expr, setExpr] = useState('0 9 * * 1-5');
  const fields = expr.trim().split(/\s+/);
  const labels = ['Minute (0-59)', 'Hour (0-23)', 'Day of Month (1-31)', 'Month (1-12)', 'Day of Week (0-6)'];
  const { runs, error } = useMemo(() => getNextCronRuns(expr, 5), [expr]);

  const setField = (index: number, value: string) => {
    const next = [...fields];
    while (next.length < 5) next.push('*');
    next[index] = value.trim() || '*';
    setExpr(next.slice(0, 5).join(' '));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {CRON_PRESETS.map(([label, val]) => (
          <button
            key={label}
            type="button"
            onClick={() => setExpr(val)}
            className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-[#334155] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <input
          type="text"
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          spellCheck={false}
          className="flex-1 rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 font-mono text-lg font-semibold tracking-wider text-center"
        />
        <CopyButton value={expr} label="Copy Cron" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {labels.map((label, idx) => (
          <label key={label} className="block text-xs">
            <span className="block text-[#64748B] dark:text-slate-400 mb-1">{label}</span>
            <input
              type="text"
              value={fields[idx] ?? '*'}
              onChange={(e) => setField(idx, e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-2.5 py-2 font-mono text-sm text-center"
            />
          </label>
        ))}
      </div>

      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 p-4 space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
          Next 5 Scheduled Runs (Local Time)
        </h3>
        {error ? (
          <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
        ) : (
          <ul className="space-y-1.5 font-mono text-xs text-[#0F172A] dark:text-slate-200">
            {runs.map((r, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="text-[#94A3B8]">#{i + 1}</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ──────────────── 4. Chmod Calculator ──────────────── */

function ChmodCalculatorTool() {
  const [owner, setOwner] = useState([true, true, true]);
  const [group, setGroup] = useState([true, false, true]);
  const [pub, setPub] = useState([true, false, true]);

  const toOctal = (arr: boolean[]) => (arr[0] ? 4 : 0) + (arr[1] ? 2 : 0) + (arr[2] ? 1 : 0);
  const toSym = (arr: boolean[]) => `${arr[0] ? 'r' : '-'}${arr[1] ? 'w' : '-'}${arr[2] ? 'x' : '-'}`;

  const octal = `${toOctal(owner)}${toOctal(group)}${toOctal(pub)}`;
  const symbolic = `-${toSym(owner)}${toSym(group)}${toSym(pub)}`;
  const command = `chmod ${octal} filename`;

  const applyPreset = (code: string) => {
    const parse = (digit: number) => [Boolean(digit & 4), Boolean(digit & 2), Boolean(digit & 1)];
    setOwner(parse(Number(code[0])));
    setGroup(parse(Number(code[1])));
    setPub(parse(Number(code[2])));
  };

  const rows: Array<{ label: string; state: boolean[]; setter: React.Dispatch<React.SetStateAction<boolean[]>> }> = [
    { label: 'Owner (User)', state: owner, setter: setOwner },
    { label: 'Group', state: group, setter: setGroup },
    { label: 'Public (Others)', state: pub, setter: setPub },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {['755', '644', '700', '600', '775', '777', '444'].map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => applyPreset(code)}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold ${
              octal === code
                ? 'border-[var(--brand-accent,#2563EB)] bg-blue-50 text-[var(--brand-accent,#2563EB)] dark:bg-blue-950/50 dark:text-blue-300'
                : 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {code}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {rows.map(({ label, state, setter }) => (
          <div key={label} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white">{label}</h3>
            {['Read (4)', 'Write (2)', 'Execute (1)'].map((permLabel, idx) => (
              <label key={permLabel} className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={state[idx]}
                  onChange={() => setter((prev) => prev.map((v, i) => (i === idx ? !v : v)))}
                  className="rounded"
                />
                <span>{permLabel}</span>
              </label>
            ))}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          ['Octal', octal],
          ['Symbolic', symbolic],
          ['Command', command],
        ].map(([label, val]) => (
          <div key={label} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium uppercase text-[#64748B]">{label}</p>
              <p className="font-mono text-base font-bold text-[#111827] dark:text-white">{val}</p>
            </div>
            <CopyButton value={val} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ──────────────── 5. HTTP Status Code Lookup ──────────────── */

const HTTP_CODES: Array<[number, string, string, string]> = [
  [100, 'Continue', '1xx', 'Client should continue with its request.'],
  [101, 'Switching Protocols', '1xx', 'Server is switching protocols as requested (e.g., WebSocket upgrade).'],
  [200, 'OK', '2xx', 'Request succeeded and the response contains the expected payload.'],
  [201, 'Created', '2xx', 'Request succeeded and a new resource was created.'],
  [202, 'Accepted', '2xx', 'Request accepted for asynchronous processing.'],
  [204, 'No Content', '2xx', 'Succeeded with no response body to return.'],
  [206, 'Partial Content', '2xx', 'Serving part of a resource in response to a Range header.'],
  [301, 'Moved Permanently', '3xx', 'Resource has permanently moved to a new URL.'],
  [302, 'Found', '3xx', 'Temporary redirect to another URL.'],
  [304, 'Not Modified', '3xx', 'Cached copy is still valid; no body transferred.'],
  [307, 'Temporary Redirect', '3xx', 'Temporary redirect preserving HTTP method.'],
  [308, 'Permanent Redirect', '3xx', 'Permanent redirect preserving HTTP method.'],
  [400, 'Bad Request', '4xx', 'Malformed syntax, invalid parameters, or missing fields.'],
  [401, 'Unauthorized', '4xx', 'Authentication credentials are missing or invalid.'],
  [403, 'Forbidden', '4xx', 'Authenticated or not, client lacks permission to access resource.'],
  [404, 'Not Found', '4xx', 'Requested URL or resource does not exist on the server.'],
  [405, 'Method Not Allowed', '4xx', 'HTTP verb is not supported by the target endpoint.'],
  [408, 'Request Timeout', '4xx', 'Server timed out waiting for the client request.'],
  [409, 'Conflict', '4xx', 'Request conflicts with current server resource state.'],
  [413, 'Payload Too Large', '4xx', 'Request body exceeds server limits.'],
  [415, 'Unsupported Media Type', '4xx', 'Content-Type header is unsupported.'],
  [422, 'Unprocessable Content', '4xx', 'Syntax is valid, but semantic validation failed.'],
  [429, 'Too Many Requests', '4xx', 'Client exceeded the rate limit.'],
  [500, 'Internal Server Error', '5xx', 'Unexpected unhandled error on the server.'],
  [502, 'Bad Gateway', '5xx', 'Upstream server returned an invalid response.'],
  [503, 'Service Unavailable', '5xx', 'Server is temporarily overloaded or under maintenance.'],
  [504, 'Gateway Timeout', '5xx', 'Upstream server did not respond in time.'],
];

function HttpStatusLookupTool() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HTTP_CODES.filter(([code, title, group, desc]) => {
      if (cat !== 'All' && group !== cat) return false;
      if (!q) return true;
      return `${code} ${title} ${desc}`.toLowerCase().includes(q);
    });
  }, [query, cat]);

  const badgeClass = (group: string) => {
    if (group === '2xx') return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
    if (group === '3xx') return 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300';
    if (group === '4xx') return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
    if (group === '5xx') return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
    return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search code or meaning (e.g. 429, timeout, redirect)..."
          className="flex-1 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
        />
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#F1F5F9] dark:bg-slate-800 p-1 w-fit">
          {['All', '1xx', '2xx', '3xx', '4xx', '5xx'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                cat === c ? 'bg-white dark:bg-slate-900 shadow-xs text-[#111827] dark:text-white' : 'text-[#64748B]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-[#64748B]">No matching HTTP status codes found.</p>
        ) : (
          filtered.map(([code, title, group, desc]) => (
            <div key={code} className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <span className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1 font-mono text-sm font-bold w-16 shrink-0 ${badgeClass(group)}`}>
                {code}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#111827] dark:text-white">{title}</p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">{desc}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ──────────────── 6. HTML Entity Encoder / Decoder ──────────────── */

function encodeHtmlEntities(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Math.min(0x10ffff, Number(dec))))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(Math.min(0x10ffff, parseInt(hex, 16))))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function HtmlEntityTool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('<div class="card">5 > 3 & "safe"</div>');
  const output = useMemo(() => (mode === 'encode' ? encodeHtmlEntities(input) : decodeHtmlEntities(input)), [input, mode]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(['encode', 'decode'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize ${
              mode === m
                ? 'bg-[var(--brand-accent,#2563EB)] text-white'
                : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={10}
          spellCheck={false}
          className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3.5 font-mono text-xs"
        />
        <div className="space-y-2">
          <div className="flex justify-end">
            <CopyButton value={output} />
          </div>
          <textarea
            readOnly
            value={output}
            rows={9}
            spellCheck={false}
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 font-mono text-xs"
          />
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 7. URL Query String Parser ──────────────── */

function UrlQueryParserTool() {
  const [urlStr, setUrlStr] = useState('https://ilovetools.thardstudio.com/search?q=merge+pdf&lang=en&page=2#results');
  const [params, setParams] = useState<Array<{ key: string; value: string }>>([
    { key: 'q', value: 'merge pdf' },
    { key: 'lang', value: 'en' },
    { key: 'page', value: '2' },
  ]);

  const parsedMeta = useMemo(() => {
    try {
      const u = new URL(urlStr);
      return { ok: true as const, origin: u.origin, pathname: u.pathname, hash: u.hash, protocol: u.protocol, host: u.host };
    } catch {
      return { ok: false as const, error: 'Enter a valid full URL including https://' };
    }
  }, [urlStr]);

  const parseFromUrl = (raw: string) => {
    setUrlStr(raw);
    try {
      const u = new URL(raw);
      const next: Array<{ key: string; value: string }> = [];
      u.searchParams.forEach((value, key) => next.push({ key, value }));
      setParams(next);
    } catch {
      // keep existing rows while user types
    }
  };

  const syncToUrl = (nextParams: Array<{ key: string; value: string }>) => {
    setParams(nextParams);
    try {
      const u = new URL(urlStr);
      u.search = '';
      for (const row of nextParams) {
        if (row.key.trim()) u.searchParams.append(row.key.trim(), row.value);
      }
      setUrlStr(u.toString());
    } catch {
      // ignore invalid base
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={urlStr}
          onChange={(e) => parseFromUrl(e.target.value)}
          spellCheck={false}
          className="flex-1 rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 font-mono text-xs"
        />
        <CopyButton value={urlStr} label="Copy URL" />
      </div>

      {!parsedMeta.ok ? (
        <p className="text-xs text-rose-600 dark:text-rose-400">{parsedMeta.error}</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            ['Protocol', parsedMeta.protocol],
            ['Host', parsedMeta.host],
            ['Path', parsedMeta.pathname],
            ['Hash', parsedMeta.hash || '—'],
          ].map(([label, val]) => (
            <div key={label} className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-3">
              <p className="text-[#64748B] text-[11px]">{label}</p>
              <p className="font-mono font-semibold mt-0.5 truncate">{val}</p>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Query Parameters ({params.length})</h3>
          <button
            type="button"
            onClick={() => syncToUrl([...params, { key: '', value: '' }])}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add param
          </button>
        </div>
        {params.map((row, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="key"
              value={row.key}
              onChange={(e) => syncToUrl(params.map((r, i) => (i === idx ? { ...r, key: e.target.value } : r)))}
              className="w-1/3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs"
            />
            <input
              type="text"
              placeholder="value"
              value={row.value}
              onChange={(e) => syncToUrl(params.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r)))}
              className="flex-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => syncToUrl(params.filter((_, i) => i !== idx))}
              className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 p-2 text-[#64748B] hover:text-rose-600"
              aria-label="Remove parameter"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ──────────────── 8. CSS Box Shadow Generator ──────────────── */

function BoxShadowTool() {
  const [x, setX] = useState(0);
  const [y, setY] = useState(12);
  const [blur, setBlur] = useState(28);
  const [spread, setSpread] = useState(-6);
  const [opacity, setOpacity] = useState(0.2);
  const [color, setColor] = useState('#0f172a');
  const [inset, setInset] = useState(false);

  const hexToRgba = (hex: string, alpha: number) => {
    const clean = hex.replace('#', '');
    const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const shadowValue = `${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px ${hexToRgba(color, opacity)}`;
  const cssCode = `box-shadow: ${shadowValue};`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      <div className="space-y-4">
        {[
          ['Horizontal offset', x, setX, -60, 60],
          ['Vertical offset', y, setY, -60, 60],
          ['Blur radius', blur, setBlur, 0, 100],
          ['Spread radius', spread, setSpread, -40, 40],
        ].map(([label, val, setter, min, max]) => (
          <label key={label as string} className="block text-xs">
            <div className="flex justify-between mb-1">
              <span className="font-medium">{label as string}</span>
              <span className="font-mono">{val as number}px</span>
            </div>
            <input
              type="range"
              min={min as number}
              max={max as number}
              value={val as number}
              onChange={(e) => (setter as React.Dispatch<React.SetStateAction<number>>)(Number(e.target.value))}
              className="w-full"
            />
          </label>
        ))}

        <label className="block text-xs">
          <div className="flex justify-between mb-1">
            <span className="font-medium">Opacity</span>
            <span className="font-mono">{Math.round(opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="w-full"
          />
        </label>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <label className="flex items-center gap-2 text-xs font-medium">
            Color
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-10 rounded cursor-pointer" />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={inset} onChange={(e) => setInset(e.target.checked)} className="rounded" />
            Inset shadow
          </label>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-12 flex items-center justify-center">
          <div
            className="h-36 w-56 rounded-2xl bg-white dark:bg-slate-800 border border-[#E2E8F0]/60 dark:border-slate-700 flex items-center justify-center text-xs font-semibold text-[#64748B] dark:text-slate-300"
            style={{ boxShadow: shadowValue }}
          >
            Preview Card
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <code className="flex-1 font-mono text-xs break-all">{cssCode}</code>
          <CopyButton value={cssCode} />
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 9. XML Formatter & Validator ──────────────── */

function prettyFormatXml(xml: string, indentSize: number): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  const errNode = doc.querySelector('parsererror');
  if (errNode) {
    throw new Error(errNode.textContent?.trim() || 'Invalid XML syntax.');
  }
  const padUnit = ' '.repeat(indentSize);
  const cleaned = xml.replace(/>\s+</g, '><').trim();
  if (indentSize === 0) return cleaned;
  const tokens = cleaned.replace(/(>)(<)(\/*)/g, '$1\n$2$3').split('\n');
  let pad = 0;
  const out: string[] = [];
  for (const raw of tokens) {
    const line = raw.trim();
    if (!line) continue;
    if (/^<\/.+>/.test(line)) {
      pad = Math.max(0, pad - 1);
      out.push(padUnit.repeat(pad) + line);
    } else if (/^<[^!?].*\/>$/.test(line) || /^<\?.*\?>$/.test(line) || /^<!--.*-->$/.test(line) || /^<[^/].*>.*<\/.+>$/.test(line)) {
      out.push(padUnit.repeat(pad) + line);
    } else if (/^<[^!?/].*>$/.test(line)) {
      out.push(padUnit.repeat(pad) + line);
      pad += 1;
    } else {
      out.push(padUnit.repeat(pad) + line);
    }
  }
  return out.join('\n');
}

function XmlFormatterTool() {
  const [input, setInput] = useState(
    '<?xml version="1.0" encoding="UTF-8"?><catalog><book id="1"><title>Clean Code</title><price>39.99</price></book><book id="2"><title>Refactoring</title><price>44.50</price></book></catalog>'
  );
  const [indent, setIndent] = useState(2);

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    try {
      return { output: prettyFormatXml(input, indent), error: '' };
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'Invalid XML' };
    }
  }, [input, indent]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          [2, '2 spaces'],
          [4, '4 spaces'],
          [0, 'Minify'],
        ].map(([val, label]) => (
          <button
            key={label as string}
            type="button"
            onClick={() => setIndent(val as number)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              indent === val
                ? 'bg-[var(--brand-accent,#2563EB)] text-white'
                : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {label as string}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={12}
          spellCheck={false}
          className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3.5 font-mono text-xs"
        />
        <div className="space-y-2">
          <div className="flex justify-end">
            <CopyButton value={output} />
          </div>
          {error ? (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-mono text-rose-700 dark:text-rose-300">
              {error}
            </div>
          ) : (
            <textarea
              readOnly
              value={output}
              rows={11}
              spellCheck={false}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 font-mono text-xs"
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 10. YAML <-> JSON Converter ──────────────── */

function jsonToYaml(val: unknown, depth = 0): string {
  const pad = '  '.repeat(depth);
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'boolean' || typeof val === 'number') return String(val);
  if (typeof val === 'string') {
    return /[:#\n\r"'[\]{}]|^\s|\s$/.test(val) || val === '' || /^(true|false|null|\d+)$/i.test(val)
      ? JSON.stringify(val)
      : val;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return '[]';
    return val
      .map((item) => {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const inner = jsonToYaml(item, depth + 1)
            .split('\n')
            .map((l, i) => (i === 0 ? l.trimStart() : l))
            .join('\n');
          return `${pad}- ${inner}`;
        }
        return `${pad}- ${jsonToYaml(item, depth + 1)}`;
      })
      .join('\n');
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return '{}';
  return entries
    .map(([k, v]) => {
      if (v && typeof v === 'object' && ((Array.isArray(v) && v.length > 0) || Object.keys(v).length > 0)) {
        return `${pad}${k}:\n${jsonToYaml(v, depth + 1)}`;
      }
      return `${pad}${k}: ${jsonToYaml(v, depth + 1)}`;
    })
    .join('\n');
}

function parseYamlScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === '' || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (s === '[]') return [];
  if (s === '{}') return {};
  return s;
}

function parseSimpleYaml(src: string): unknown {
  const lines = src
    .split(/\r?\n/)
    .map((raw) => ({ raw, trimmed: raw.trim(), indent: raw.match(/^ */)?.[0].length ?? 0 }))
    .filter((l) => l.trimmed && !l.trimmed.startsWith('#'));
  if (lines.length === 0) return {};

  let pos = 0;
  const parseBlock = (minIndent: number): unknown => {
    const first = lines[pos];
    if (!first) return null;
    if (first.trimmed.startsWith('- ')) {
      const arr: unknown[] = [];
      while (pos < lines.length && lines[pos].indent === first.indent && lines[pos].trimmed.startsWith('- ')) {
        const afterDash = lines[pos].trimmed.slice(2).trim();
        pos += 1;
        if (!afterDash) {
          arr.push(pos < lines.length && lines[pos].indent > first.indent ? parseBlock(lines[pos].indent) : null);
        } else if (afterDash.includes(':') && !afterDash.startsWith('"') && !afterDash.startsWith("'")) {
          const idx = afterDash.indexOf(':');
          const key = afterDash.slice(0, idx).trim();
          const rest = afterDash.slice(idx + 1).trim();
          const obj: Record<string, unknown> = {
            [key]: rest ? parseYamlScalar(rest) : pos < lines.length && lines[pos].indent > first.indent ? parseBlock(lines[pos].indent) : null,
          };
          while (pos < lines.length && lines[pos].indent > first.indent && !lines[pos].trimmed.startsWith('- ')) {
            const cIdx = lines[pos].trimmed.indexOf(':');
            if (cIdx === -1) break;
            const ck = lines[pos].trimmed.slice(0, cIdx).trim();
            const cv = lines[pos].trimmed.slice(cIdx + 1).trim();
            const curIndent = lines[pos].indent;
            pos += 1;
            obj[ck] = cv ? parseYamlScalar(cv) : pos < lines.length && lines[pos].indent > curIndent ? parseBlock(lines[pos].indent) : null;
          }
          arr.push(obj);
        } else {
          arr.push(parseYamlScalar(afterDash));
        }
      }
      return arr;
    }

    const obj: Record<string, unknown> = {};
    while (pos < lines.length && lines[pos].indent >= minIndent) {
      const line = lines[pos];
      if (line.indent < first.indent) break;
      const idx = line.trimmed.indexOf(':');
      if (idx === -1) throw new Error(`Invalid YAML line: "${line.trimmed}"`);
      const key = line.trimmed.slice(0, idx).trim();
      const rest = line.trimmed.slice(idx + 1).trim();
      pos += 1;
      if (rest) {
        obj[key] = parseYamlScalar(rest);
      } else if (pos < lines.length && lines[pos].indent > line.indent) {
        obj[key] = parseBlock(lines[pos].indent);
      } else {
        obj[key] = null;
      }
    }
    return obj;
  };

  return parseBlock(lines[0].indent);
}

function YamlJsonTool() {
  const [mode, setMode] = useState<'json-to-yaml' | 'yaml-to-json'>('json-to-yaml');
  const [input, setInput] = useState(
    `{\n  "name": "ilovetools",\n  "version": 2,\n  "free": true,\n  "features": ["pdf", "image", "dev"]\n}`
  );

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    try {
      if (mode === 'json-to-yaml') {
        return { output: jsonToYaml(JSON.parse(input)), error: '' };
      }
      return { output: JSON.stringify(parseSimpleYaml(input), null, 2), error: '' };
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : 'Conversion failed' };
    }
  }, [input, mode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            if (output && !error) setInput(output);
            setMode('json-to-yaml');
          }}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            mode === 'json-to-yaml'
              ? 'bg-[var(--brand-accent,#2563EB)] text-white'
              : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
          }`}
        >
          JSON → YAML
        </button>
        <button
          type="button"
          onClick={() => {
            if (output && !error) setInput(output);
            setMode('yaml-to-json');
          }}
          className={`rounded-lg px-4 py-2 text-xs font-semibold ${
            mode === 'yaml-to-json'
              ? 'bg-[var(--brand-accent,#2563EB)] text-white'
              : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
          }`}
        >
          YAML → JSON
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={12}
          spellCheck={false}
          className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3.5 font-mono text-xs"
        />
        <div className="space-y-2">
          <div className="flex justify-end">
            <CopyButton value={output} />
          </div>
          {error ? (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs font-mono text-rose-700 dark:text-rose-300">
              {error}
            </div>
          ) : (
            <textarea
              readOnly
              value={output}
              rows={11}
              spellCheck={false}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 font-mono text-xs"
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 11. HEX / RGB / HSL / CMYK Converter ──────────────── */

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [37, 99, 235];
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function rgbToCmyk(r: number, g: number, b: number): [number, number, number, number] {
  if (r === 0 && g === 0 && b === 0) return [0, 0, 0, 100];
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  const c = (1 - rn - k) / (1 - k);
  const m = (1 - gn - k) / (1 - k);
  const y = (1 - bn - k) / (1 - k);
  return [Math.round(c * 100), Math.round(m * 100), Math.round(y * 100), Math.round(k * 100)];
}

function relativeLuminance(r: number, g: number, b: number): number {
  const ch = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function ColorConverterTool() {
  const [hex, setHex] = useState('#2563EB');
  const [r, g, b] = hexToRgbTuple(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  const [c, m, y, k] = rgbToCmyk(r, g, b);
  const lum = relativeLuminance(r, g, b);
  const contrastWhite = ((1.05) / (lum + 0.05)).toFixed(2);
  const contrastBlack = ((lum + 0.05) / 0.05).toFixed(2);

  const formats = [
    ['HEX', hex.toUpperCase()],
    ['RGB', `rgb(${r}, ${g}, ${b})`],
    ['HSL', `hsl(${h}, ${s}%, ${l}%)`],
    ['CMYK', `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#2563EB'}
          onChange={(e) => setHex(e.target.value.toUpperCase())}
          className="h-14 w-20 rounded-xl border border-[#E2E8F0] dark:border-slate-700 cursor-pointer"
        />
        <label className="text-xs font-medium">
          <span className="block text-[#64748B] mb-1">HEX value</span>
          <input
            type="text"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            className="w-36 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm"
          />
        </label>
        <div
          className="flex-1 min-w-[180px] h-14 rounded-xl border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center text-xs font-semibold"
          style={{ backgroundColor: `rgb(${r}, ${g}, ${b})`, color: Number(contrastWhite) >= Number(contrastBlack) ? '#fff' : '#000' }}
        >
          Live Swatch · {hex.toUpperCase()}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {formats.map(([label, val]) => (
          <div key={label} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-4 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase text-[#64748B]">{label}</p>
              <p className="font-mono text-sm font-bold text-[#111827] dark:text-white mt-0.5">{val}</p>
            </div>
            <CopyButton value={val} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
          <span>Contrast vs White</span>
          <span className="font-mono font-bold">{contrastWhite}:1 {Number(contrastWhite) >= 4.5 ? '(AA)' : '(Low)'}</span>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
          <span>Contrast vs Black</span>
          <span className="font-mono font-bold">{contrastBlack}:1 {Number(contrastBlack) >= 4.5 ? '(AA)' : '(Low)'}</span>
        </div>
      </div>
    </div>
  );
}

/* ──────────────── 12. Mock JSON Data Generator ──────────────── */

const FIRST_NAMES = ['Aarav', 'Maya', 'Noah', 'Zara', 'Liam', 'Sophia', 'Rafi', 'Emma', 'Leo', 'Nadia'];
const LAST_NAMES = ['Rahman', 'Patel', 'Chen', 'Kim', 'Rivera', 'Hassan', 'Smith', 'Miller', 'Silva', 'Lopez'];
const ROLES = ['admin', 'editor', 'viewer', 'developer', 'manager'];
const PRODUCT_NAMES = ['Cloud Desk Lamp', 'Mechanical Keypad', 'USB-C Hub', 'Monitor Stand', 'Noise Canceling Mic', 'Ergonomic Mouse'];

function generateMockJson(preset: 'users' | 'products' | 'posts', count: number): string {
  const safeCount = Math.min(100, Math.max(1, count));
  const pick = <T,>(arr: T[], i: number) => arr[(i * 7 + Math.floor(Math.random() * arr.length)) % arr.length];
  const data = Array.from({ length: safeCount }, (_, i) => {
    if (preset === 'users') {
      const first = pick(FIRST_NAMES, i);
      const last = pick(LAST_NAMES, i + 3);
      return {
        id: i + 1,
        name: `${first} ${last}`,
        email: `${first.toLowerCase()}.${last.toLowerCase()}${i + 1}@example.com`,
        role: pick(ROLES, i),
        active: i % 4 !== 0,
      };
    }
    if (preset === 'products') {
      return {
        id: `SKU-${1000 + i}`,
        title: pick(PRODUCT_NAMES, i),
        price: Number((19.99 + ((i * 13.75) % 180)).toFixed(2)),
        inStock: i % 5 !== 0,
        rating: Number((3.6 + ((i * 0.3) % 1.4)).toFixed(1)),
      };
    }
    return {
      id: i + 1,
      title: `Getting started guide #${i + 1}`,
      slug: `getting-started-guide-${i + 1}`,
      author: pick(FIRST_NAMES, i),
      published: i % 3 !== 0,
      views: Math.floor(120 + Math.random() * 4800),
    };
  });
  return JSON.stringify(data, null, 2);
}

function MockJsonGeneratorTool() {
  const [preset, setPreset] = useState<'users' | 'products' | 'posts'>('users');
  const [count, setCount] = useState(5);
  const [output, setOutput] = useState(() => generateMockJson('users', 5));

  const regen = (nextPreset = preset, nextCount = count) => {
    setPreset(nextPreset);
    setCount(nextCount);
    setOutput(generateMockJson(nextPreset, nextCount));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {(['users', 'products', 'posts'] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => regen(p, count)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold capitalize ${
              preset === p
                ? 'bg-[var(--brand-accent,#2563EB)] text-white'
                : 'border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {p}
          </button>
        ))}
        <label className="flex items-center gap-2 text-xs font-medium">
          Records
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => regen(preset, Number(e.target.value) || 1)}
            className="w-20 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono text-xs"
          />
        </label>
        <button
          type="button"
          onClick={() => regen()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Regenerate
        </button>
        <div className="ml-auto flex items-center gap-2">
          <CopyButton value={output} />
          <button
            type="button"
            onClick={() => downloadBlob(new Blob([output], { type: 'application/json' }), `mock-${preset}.json`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> .json
          </button>
        </div>
      </div>

      <textarea
        readOnly
        value={output}
        rows={16}
        spellCheck={false}
        className="w-full rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 p-3.5 font-mono text-xs leading-relaxed"
      />
    </div>
  );
}

/* ──────────────── Router ──────────────── */

export function DevExtraToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'json-to-typescript':
      return <JsonToTypeScriptTool />;
    case 'sql-formatter':
      return <SqlFormatterTool />;
    case 'cron-expression-builder':
      return <CronBuilderTool />;
    case 'chmod-calculator':
      return <ChmodCalculatorTool />;
    case 'http-status-lookup':
      return <HttpStatusLookupTool />;
    case 'html-entity-encoder':
      return <HtmlEntityTool />;
    case 'url-query-parser':
      return <UrlQueryParserTool />;
    case 'css-box-shadow-generator':
      return <BoxShadowTool />;
    case 'xml-formatter':
      return <XmlFormatterTool />;
    case 'yaml-json-converter':
      return <YamlJsonTool />;
    case 'hex-rgb-hsl-converter':
      return <ColorConverterTool />;
    case 'lorem-json-generator':
      return <MockJsonGeneratorTool />;
    default:
      return null;
  }
}
