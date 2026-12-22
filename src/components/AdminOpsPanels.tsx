import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Archive,
  Bug,
  CheckCircle2,
  DollarSign,
  Eye,
  Globe,
  Loader2,
  Lock,
  MonitorCheck,
  MousePointerClick,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { TOOLS_CATALOG } from '../data/tools';
import type { AdConfig, QaState, SeoConfig } from '../types';

interface AnalyticsDayPoint {
  date: string;
  sessions: number;
  pageViews: number;
  runs: number;
  impressions: number;
  clicks: number;
  ctr: number;
  estimatedRevenue: number;
}

interface AnalyticsSummary {
  sessions: number;
  pageViews: number;
  runs: number;
  impressions: number;
  clicks: number;
  ctr: number;
  estimatedRevenue: number;
  pageRpm: number;
  impressionRpm: number;
  series: AnalyticsDayPoint[];
}

interface AnalyticsReportResponse {
  from: string;
  to: string;
  prevFrom: string;
  prevTo: string;
  current: AnalyticsSummary;
  previous: AnalyticsSummary;
  topPages: Array<{ path: string; views: number }>;
  topTools: Array<{ toolId: string; runs: number; files: number; bytesIn: number; bytesOut: number }>;
  devices: Array<{ name: string; count: number }>;
  countries: Array<{ name: string; count: number }>;
  referrers: Array<{ name: string; count: number }>;
  slotBreakdown: Array<{ slotId: string; impressions: number; clicks: number; ctr: number }>;
  providerStatus: {
    ga4MeasurementConfigured: boolean;
    ga4ApiConfigured: boolean;
    adsensePublisherConfigured: boolean;
    adsenseApiConfigured: boolean;
    revenueLabel: string;
  };
}

type DatePreset = 'today' | 'yesterday' | '7d' | '30d' | 'custom';

function isoDay(offsetDays = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function pctDelta(cur: number, prev: number): { label: string; positive: boolean; neutral: boolean } {
  if (prev === 0 && cur === 0) return { label: '0%', positive: true, neutral: true };
  if (prev === 0) return { label: '+100%', positive: true, neutral: false };
  const pct = Math.round(((cur - prev) / prev) * 100);
  return {
    label: `${pct >= 0 ? '+' : ''}${pct}%`,
    positive: pct >= 0,
    neutral: pct === 0,
  };
}

export function AdminAdAnalyticsPanel({
  token,
  adDraft,
  setAdDraft,
  apiMutate,
  showToast,
}: {
  token: string;
  adDraft: AdConfig;
  setAdDraft: (next: AdConfig) => void;
  apiMutate: (url: string, method: string, body?: unknown) => Promise<Record<string, unknown> | null>;
  showToast: (msg: string) => void;
}) {
  const [preset, setPreset] = useState<DatePreset>('7d');
  const [fromDate, setFromDate] = useState<string>(() => isoDay(-6));
  const [toDate, setToDate] = useState<string>(() => isoDay(0));
  const [report, setReport] = useState<AnalyticsReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const applyPreset = (next: DatePreset) => {
    setPreset(next);
    if (next === 'today') {
      const t = isoDay(0);
      setFromDate(t);
      setToDate(t);
    } else if (next === 'yesterday') {
      const y = isoDay(-1);
      setFromDate(y);
      setToDate(y);
    } else if (next === '7d') {
      setFromDate(isoDay(-6));
      setToDate(isoDay(0));
    } else if (next === '30d') {
      setFromDate(isoDay(-29));
      setToDate(isoDay(0));
    }
  };

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ from: fromDate, to: toDate });
      const resp = await fetch(`/api/admin/analytics/report?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await resp.json()) as AnalyticsReportResponse & { error?: string };
      if (!resp.ok) throw new Error(data.error || 'Failed to load analytics report.');
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch report.');
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, token]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const chartSeries = useMemo(() => {
    if (!report) return [];
    return report.current.series.map((pt) => ({
      ...pt,
      day: pt.date.slice(5),
    }));
  }, [report]);

  const kpis = useMemo(() => {
    if (!report) return [];
    const c = report.current;
    const p = report.previous;
    return [
      {
        label: 'Estimated Revenue',
        value: `$${c.estimatedRevenue.toFixed(2)}`,
        delta: pctDelta(c.estimatedRevenue, p.estimatedRevenue),
        sub: `eCPM $${c.impressionRpm.toFixed(2)} (Estimate)`,
        icon: DollarSign,
      },
      {
        label: 'Ad Impressions',
        value: c.impressions.toLocaleString(),
        delta: pctDelta(c.impressions, p.impressions),
        sub: 'Viewport-verified',
        icon: Eye,
      },
      {
        label: 'Ad Clicks & CTR',
        value: `${c.clicks.toLocaleString()} (${c.ctr.toFixed(2)}%)`,
        delta: pctDelta(c.clicks, p.clicks),
        sub: `Prev CTR ${p.ctr.toFixed(2)}%`,
        icon: MousePointerClick,
      },
      {
        label: 'Page RPM',
        value: `$${c.pageRpm.toFixed(2)}`,
        delta: pctDelta(c.pageRpm, p.pageRpm),
        sub: `${c.pageViews.toLocaleString()} views`,
        icon: TrendingUp,
      },
      {
        label: 'Sessions',
        value: c.sessions.toLocaleString(),
        delta: pctDelta(c.sessions, p.sessions),
        sub: `${c.runs.toLocaleString()} tool runs`,
        icon: Users,
      },
    ];
  }, [report]);

  return (
    <div className="space-y-6">
      {/* Header & Provider Transparency */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
              Advertising &amp; Traffic Analytics
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Real-time on-site viewport impressions, ad clicks, CTR, and traffic reports compared against the previous period.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['today', 'yesterday', '7d', '30d', 'custom'] as DatePreset[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  preset === key
                    ? 'border-[var(--brand-accent,#2563EB)] bg-[var(--brand-accent,#2563EB)] text-white'
                    : 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 text-[#475569] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {key === 'today'
                  ? 'Today'
                  : key === 'yesterday'
                    ? 'Yesterday'
                    : key === '7d'
                      ? 'Last 7d'
                      : key === '30d'
                        ? 'Last 30d'
                        : 'Custom'}
              </button>
            ))}
            <button
              type="button"
              onClick={fetchReport}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Refresh
            </button>
          </div>
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-end gap-3 pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-xs">
            <label>
              <span className="block font-medium mb-1 text-[#64748B]">From</span>
              <input
                type="date"
                value={fromDate}
                max={toDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
              />
            </label>
            <label>
              <span className="block font-medium mb-1 text-[#64748B]">To</span>
              <input
                type="date"
                value={toDate}
                min={fromDate}
                max={isoDay(0)}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5"
              />
            </label>
          </div>
        )}

        {/* Quick eCPM & Consent Controls + Provider Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2">
              <span className="font-medium text-[#475569] dark:text-slate-300">Estimated eCPM ($)</span>
              <input
                type="number"
                step="0.1"
                min={0}
                max={200}
                value={adDraft.estimatedEcpm ?? 2.5}
                onChange={(e) =>
                  setAdDraft({
                    ...adDraft,
                    estimatedEcpm: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono"
              />
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={adDraft.consentModeEnabled !== false}
                onChange={(e) => setAdDraft({ ...adDraft, consentModeEnabled: e.target.checked })}
                className="accent-blue-600"
              />
              <span>Google Consent Mode v2 Banner</span>
            </label>
            <button
              type="button"
              onClick={async () => {
                const res = await apiMutate('/api/admin/ad-config', 'PUT', adDraft);
                if (res) {
                  showToast('Ad estimation & Consent settings saved');
                  fetchReport();
                }
              }}
              className="rounded-lg bg-[var(--brand-accent,#2563EB)] px-3 py-1.5 font-semibold text-white hover:opacity-95"
            >
              Save Settings
            </button>
          </div>

          {report && (
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium border ${
                  report.providerStatus.ga4MeasurementConfigured
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
                }`}
              >
                GA4 Tag: {report.providerStatus.ga4MeasurementConfigured ? 'Active' : 'Not set'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium border ${
                  report.providerStatus.ga4ApiConfigured
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                GA4 Data API: {report.providerStatus.ga4ApiConfigured ? 'Connected' : 'Env not configured'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium border ${
                  report.providerStatus.adsenseApiConfigured
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                AdSense API: {report.providerStatus.adsenseApiConfigured ? 'Connected' : 'Estimated locally'}
              </span>
            </div>
          )}
        </div>

        {report && (
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
            Period: <span className="font-mono">{report.from}</span> to <span className="font-mono">{report.to}</span>{' '}
            (compared vs <span className="font-mono">{report.prevFrom}</span> to{' '}
            <span className="font-mono">{report.prevTo}</span>) · {report.providerStatus.revenueLabel}
          </p>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* KPI Summary Cards */}
      {report && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {kpis.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-slate-400">
                  <span className="font-medium">{card.label}</span>
                  <Icon className="w-4 h-4 text-[var(--brand-accent,#2563EB)]" />
                </div>
                <p className="font-display text-xl font-bold text-[#111827] dark:text-white tabular-nums">
                  {card.value}
                </p>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#64748B] dark:text-slate-400 truncate">{card.sub}</span>
                  <span
                    className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${
                      card.delta.neutral
                        ? 'text-slate-500'
                        : card.delta.positive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {!card.delta.neutral &&
                      (card.delta.positive ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      ))}
                    {card.delta.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Charts */}
      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white mb-4">
              Estimated Revenue &amp; Ad Impressions Trend
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="impressions"
                    name="Impressions"
                    stroke="#2563EB"
                    fill="#2563EB"
                    fillOpacity={0.18}
                  />
                  <Area
                    type="monotone"
                    dataKey="estimatedRevenue"
                    name="Est. Revenue ($)"
                    stroke="#10B981"
                    fill="#10B981"
                    fillOpacity={0.18}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white mb-4">
              Daily Page Views, Sessions &amp; Clicks
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="pageViews" name="Page Views" fill="#6366F1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="sessions" name="Sessions" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="clicks" name="Ad Clicks" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Breakdowns & Top Tables */}
      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Performing Pages */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                Top-Performing Pages
              </h3>
            </div>
            {report.topPages.length === 0 ? (
              <p className="p-6 text-xs text-[#64748B] text-center">No page view telemetry recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2">Path</th>
                    <th className="px-4 py-2 text-right">Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {report.topPages.map((row) => (
                    <tr key={row.path}>
                      <td className="px-4 py-2 font-mono truncate max-w-[260px]">{row.path}</td>
                      <td className="px-4 py-2 text-right font-semibold">{row.views.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Ad Slot Performance */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                Ad Placement Breakdown
              </h3>
            </div>
            {report.slotBreakdown.length === 0 ? (
              <p className="p-6 text-xs text-[#64748B] text-center">No active ad impressions measured yet.</p>
            ) : (
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2">Placement</th>
                    <th className="px-4 py-2 text-right">Impressions</th>
                    <th className="px-4 py-2 text-right">Clicks</th>
                    <th className="px-4 py-2 text-right">CTR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {report.slotBreakdown.map((row) => (
                    <tr key={row.slotId}>
                      <td className="px-4 py-2 font-mono">{row.slotId}</td>
                      <td className="px-4 py-2 text-right">{row.impressions.toLocaleString()}</td>
                      <td className="px-4 py-2 text-right">{row.clicks.toLocaleString()}</td>
                      <td className="px-4 py-2 text-right font-semibold">{row.ctr.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Top Tools */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                Top Tools by Runs
              </h3>
            </div>
            {report.topTools.length === 0 ? (
              <p className="p-6 text-xs text-[#64748B] text-center">No tool runs recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2">Tool</th>
                    <th className="px-4 py-2 text-right">Runs</th>
                    <th className="px-4 py-2 text-right">Files</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {report.topTools.map((t) => {
                    const toolName = TOOLS_CATALOG.find((x) => x.id === t.toolId)?.name || t.toolId;
                    return (
                      <tr key={t.toolId}>
                        <td className="px-4 py-2 font-medium">{toolName}</td>
                        <td className="px-4 py-2 text-right font-semibold">{t.runs.toLocaleString()}</td>
                        <td className="px-4 py-2 text-right">{t.files.toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Devices, Countries & Traffic Sources */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
              Audience Segments
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="font-semibold text-[#64748B] mb-1.5 uppercase tracking-wide text-[10px]">Devices</p>
                {report.devices.length === 0 ? (
                  <p className="text-[#94A3B8]">None yet</p>
                ) : (
                  <ul className="space-y-1">
                    {report.devices.map((d) => (
                      <li key={d.name} className="flex justify-between capitalize">
                        <span>{d.name}</span>
                        <span className="font-mono font-semibold">{d.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="font-semibold text-[#64748B] mb-1.5 uppercase tracking-wide text-[10px]">Countries</p>
                {report.countries.length === 0 ? (
                  <p className="text-[#94A3B8]">None yet</p>
                ) : (
                  <ul className="space-y-1">
                    {report.countries.slice(0, 6).map((c) => (
                      <li key={c.name} className="flex justify-between">
                        <span>{c.name}</span>
                        <span className="font-mono font-semibold">{c.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="font-semibold text-[#64748B] mb-1.5 uppercase tracking-wide text-[10px]">Traffic Sources</p>
                {report.referrers.length === 0 ? (
                  <p className="text-[#94A3B8]">None yet</p>
                ) : (
                  <ul className="space-y-1">
                    {report.referrers.slice(0, 6).map((r) => (
                      <li key={r.name} className="flex justify-between gap-2">
                        <span className="truncate">{r.name}</span>
                        <span className="font-mono font-semibold">{r.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const SEVERITY_BADGE: Record<string, string> = {
  critical: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900',
  high: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-900',
  medium: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900',
  low: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function AdminBugFinderPanel({
  token,
  setSeoDraft,
  setAdDraft,
  refreshConfig,
  showToast,
}: {
  token: string;
  setSeoDraft: (next: SeoConfig) => void;
  setAdDraft: (next: AdConfig) => void;
  refreshConfig: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  const [qaState, setQaState] = useState<QaState | null>(null);
  const [busy, setBusy] = useState(false);
  const [auditBusy, setAuditBusy] = useState(false);
  const [browserSummary, setBrowserSummary] = useState<string>('');

  const fetchState = useCallback(async () => {
    try {
      const resp = await fetch('/api/admin/qa/state', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        setQaState((await resp.json()) as QaState);
      }
    } catch {
      // ignore transient error
    }
  }, [token]);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const runDeepScan = async () => {
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/qa/scan', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await resp.json()) as { state?: QaState; error?: string };
      if (!resp.ok) throw new Error(json.error || 'QA scan failed');
      if (json.state) setQaState(json.state);
      showToast('Deep QA & SEO integrity scan complete');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setBusy(false);
    }
  };

  const runBrowserDomAudit = async () => {
    setAuditBusy(true);
    try {
      const findings: Array<{ level: 'warn' | 'error'; message: string; path: string }> = [];
      const docOverflow = document.documentElement.scrollWidth > window.innerWidth + 2;
      if (docOverflow) {
        findings.push({
          level: 'warn',
          message: `Horizontal viewport overflow detected (${document.documentElement.scrollWidth}px > ${window.innerWidth}px)`,
          path: window.location.pathname,
        });
      }
      const imgsNoAlt = Array.from(document.querySelectorAll('img')).filter((img) => !img.hasAttribute('alt'));
      if (imgsNoAlt.length > 0) {
        findings.push({
          level: 'warn',
          message: `${imgsNoAlt.length} <img> element(s) missing alt attribute on ${window.location.pathname}`,
          path: window.location.pathname,
        });
      }
      const emptyHeadings = Array.from(document.querySelectorAll('h1, h2, h3')).filter(
        (h) => !h.textContent?.trim()
      );
      if (emptyHeadings.length > 0) {
        findings.push({
          level: 'warn',
          message: `${emptyHeadings.length} empty heading element(s) found on ${window.location.pathname}`,
          path: window.location.pathname,
        });
      }

      // Probe key public endpoints from browser
      const probeUrls = ['/api/health', '/robots.txt', '/sitemap.xml', '/llms.txt', '/ai-index.json'];
      let brokenCount = 0;
      for (const u of probeUrls) {
        try {
          const r = await fetch(u);
          if (!r.ok) {
            brokenCount += 1;
            findings.push({
              level: 'error',
              message: `Public endpoint ${u} returned HTTP ${r.status}`,
              path: u,
            });
          }
        } catch {
          brokenCount += 1;
          findings.push({
            level: 'error',
            message: `Public endpoint ${u} failed network fetch`,
            path: u,
          });
        }
      }

      const resp = await fetch('/api/admin/qa/client-audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ findings }),
      });
      const json = (await resp.json()) as { state?: QaState };
      if (json.state) setQaState(json.state);

      setBrowserSummary(
        findings.length === 0
          ? `Browser audit passed: 0 layout overflows, 0 missing alts, ${probeUrls.length}/${probeUrls.length} endpoints reachable.`
          : `Browser audit logged ${findings.length} finding(s) (${brokenCount} broken endpoints).`
      );
      showToast('Browser DOM & endpoint audit finished');
    } finally {
      setAuditBusy(false);
    }
  };

  const handleApplyFix = async (actionId: string, issueId: string) => {
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/qa/apply-fix', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ actionId, issueId }),
      });
      const json = (await resp.json()) as {
        state?: QaState;
        seoConfig?: SeoConfig;
        adConfig?: AdConfig;
        error?: string;
      };
      if (!resp.ok) throw new Error(json.error || 'Safe fix failed');
      if (json.state) setQaState(json.state);
      if (json.seoConfig) setSeoDraft(json.seoConfig);
      if (json.adConfig) setAdDraft(json.adConfig);
      await refreshConfig();
      showToast('Safe fix applied (backup snapshot saved)');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to apply fix');
    } finally {
      setBusy(false);
    }
  };

  const handleRollback = async (fixId: string) => {
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/qa/rollback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fixId }),
      });
      const json = (await resp.json()) as {
        state?: QaState;
        seoConfig?: SeoConfig;
        adConfig?: AdConfig;
        error?: string;
      };
      if (!resp.ok) throw new Error(json.error || 'Rollback failed');
      if (json.state) setQaState(json.state);
      if (json.seoConfig) setSeoDraft(json.seoConfig);
      if (json.adConfig) setAdDraft(json.adConfig);
      await refreshConfig();
      showToast('Configuration rolled back to pre-fix snapshot');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Rollback failed');
    } finally {
      setBusy(false);
    }
  };

  const handleBackup = async () => {
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/backup/create', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await resp.json()) as { lastBackupAt?: string };
      if (resp.ok && json.lastBackupAt) {
        await fetchState();
        showToast('Config & store backup created');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleClearLogs = async () => {
    const resp = await fetch('/api/admin/qa/clear-logs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = (await resp.json()) as { state?: QaState };
    if (json.state) setQaState(json.state);
    showToast('Runtime error logs cleared');
  };

  const report = qaState?.lastScan || null;

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white flex items-center gap-2">
              <Bug className="w-5 h-5 text-[var(--brand-accent,#2563EB)]" />
              Automated Bug Finder &amp; Quality Monitor
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Scans technical SEO, AI indexability, security headers, bundle footprint, and runtime errors. Non-destructive fixes save automatic rollback snapshots.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={runDeepScan}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Run Deep QA Scan
            </button>
            <button
              type="button"
              disabled={auditBusy}
              onClick={runBrowserDomAudit}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              {auditBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MonitorCheck className="w-3.5 h-3.5" />}
              Browser DOM &amp; Endpoint Audit
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <Archive className="w-3.5 h-3.5" /> Backup Store
            </button>
          </div>
        </div>

        {browserSummary && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
            {browserSummary}
          </div>
        )}
      </div>

      {/* Health Summary Cards */}
      {report ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center gap-4">
            <div
              className={`h-16 w-16 shrink-0 rounded-2xl border flex flex-col items-center justify-center ${
                report.score >= 85
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : report.score >= 65
                    ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              <span className="font-mono text-2xl font-bold tabular-nums">{report.score}</span>
              <span className="text-[10px]">/100</span>
            </div>
            <div className="text-xs space-y-1">
              <p className="font-semibold text-sm text-[#111827] dark:text-white">System Health Score</p>
              <p className="text-[#64748B] dark:text-slate-400">
                {report.summary.passedChecks}/{report.summary.totalChecks} checks passed
              </p>
              <p className="text-[#64748B] dark:text-slate-400">
                Crit: {report.summary.critical} · High: {report.summary.high} · Med: {report.summary.medium} · Low: {report.summary.low}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-xs space-y-2">
            <p className="font-semibold text-sm text-[#111827] dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Security &amp; Compliance Posture
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <span>Admin Auth: {report.securityPosture.adminPasscodeCustom ? 'Configured' : 'Unconfigured'}</span>
              <span>Headers: {report.securityPosture.helmetHeadersActive ? 'Active' : 'Missing'}</span>
              <span>Robots Admin: {report.securityPosture.robotsBlocksAdmin ? 'Blocked' : 'Exposed'}</span>
              <span>Rate Limit: {report.securityPosture.rateLimitingActive ? 'Active' : 'Off'}</span>
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">
              Last backup: {qaState?.lastBackupAt ? new Date(qaState.lastBackupAt).toLocaleString() : 'Never'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-xs space-y-2">
            <p className="font-semibold text-sm text-[#111827] dark:text-white flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-blue-600" /> Bundle &amp; Runtime Metrics
            </p>
            <p className="text-[#475569] dark:text-slate-300">
              Assets: {report.bundleStats.jsFiles} JS / {report.bundleStats.cssFiles} CSS ({report.bundleStats.totalBundleKb} KB total)
            </p>
            <p className="text-[#64748B] dark:text-slate-400 truncate">
              Largest: {report.bundleStats.largestAssetName || 'Dev mode (unbundled)'}{' '}
              {report.bundleStats.largestAssetKb > 0 ? `(${report.bundleStats.largestAssetKb} KB)` : ''}
            </p>
            <p className="text-[11px] text-[#64748B]">
              Last scanned: {new Date(report.scannedAt).toLocaleString()} ({report.durationMs}ms)
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-[#64748B]">
          Click &ldquo;Run Deep QA Scan&rdquo; to inspect SEO tags, routes, security posture, and bundle health.
        </div>
      )}

      {/* Detected Issues */}
      {report && (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
              Detected Issues ({report.issues.length})
            </h3>
          </div>
          {report.issues.length === 0 ? (
            <div className="p-6 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4" /> Zero automated issues detected across SEO, links, security, and telemetry.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {report.issues.map((issue) => (
                <div key={issue.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 font-semibold uppercase text-[10px] ${
                          SEVERITY_BADGE[issue.severity] || SEVERITY_BADGE.low
                        }`}
                      >
                        {issue.severity}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">{issue.category}</span>
                      <span className="font-semibold text-[#111827] dark:text-white">{issue.title}</span>
                    </div>
                    <p className="text-[#475569] dark:text-slate-300 leading-relaxed">{issue.detail}</p>
                    {issue.manualReason && (
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 flex items-center gap-1">
                        <Lock className="w-3 h-3 shrink-0" /> {issue.manualReason}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0">
                    {issue.autoFixable && issue.fixActionId ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApplyFix(issue.fixActionId!, issue.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Wrench className="w-3.5 h-3.5" /> {issue.fixLabel || 'Apply Safe Fix'}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1.5 text-[11px] text-[#64748B]">
                        <AlertTriangle className="w-3 h-3" /> Manual Review
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Route Health Probes & Fix History */}
      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                SSR Route SEO Probes ({report.routeProbes.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">Route</th>
                    <th className="px-3 py-2 text-center">Status</th>
                    <th className="px-3 py-2 text-center">Title / Desc / H1</th>
                    <th className="px-3 py-2 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {report.routeProbes.map((p) => (
                    <tr key={p.path}>
                      <td className="px-3 py-2 font-mono truncate max-w-[180px]">{p.path}</td>
                      <td className="px-3 py-2 text-center font-semibold text-emerald-600">{p.status}</td>
                      <td className="px-3 py-2 text-center">
                        {p.hasTitle ? '✓' : '✗'} / {p.hasDescription ? '✓' : '✗'} / {p.hasH1 ? '✓' : '✗'}
                      </td>
                      <td className="px-3 py-2 text-right">{p.latencyMs}ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                Safe Fix History &amp; Rollback
              </h3>
            </div>
            {!qaState?.fixHistory?.length ? (
              <p className="p-6 text-xs text-[#64748B] text-center">No automated fixes applied yet.</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {qaState.fixHistory.slice(0, 10).map((fx) => (
                  <div key={fx.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-[#111827] dark:text-white truncate">{fx.description}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {new Date(fx.appliedAt).toLocaleString()}
                        {fx.rolledBackAt ? ` · Rolled back ${new Date(fx.rolledBackAt).toLocaleString()}` : ''}
                      </p>
                    </div>
                    {!fx.rolledBackAt && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRollback(fx.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1 font-medium hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" /> Rollback
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Runtime Error Logs */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
            Runtime Error &amp; Audit Logs ({qaState?.errorLogs?.length || 0})
          </h3>
          {(qaState?.errorLogs?.length || 0) > 0 && (
            <button
              type="button"
              onClick={handleClearLogs}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Logs
            </button>
          )}
        </div>
        {!qaState?.errorLogs?.length ? (
          <p className="p-6 text-xs text-[#64748B] text-center">No client, server, or monitor errors logged.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 max-h-80 overflow-y-auto">
            {qaState.errorLogs.map((entry) => (
              <div key={entry.id} className="p-3.5 text-xs space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                      entry.level === 'error'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {entry.source} · {entry.level}
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B]">{entry.path}</span>
                  <span className="text-[11px] text-[#94A3B8] ml-auto">
                    {new Date(entry.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="text-[#111827] dark:text-slate-200">{entry.message}</p>
                {entry.stack && (
                  <pre className="text-[10px] text-[#64748B] overflow-x-auto bg-[#F8FAFC] dark:bg-slate-950 p-2 rounded">
                    {entry.stack}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
